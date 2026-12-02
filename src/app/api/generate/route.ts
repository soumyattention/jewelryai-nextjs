import { createHash, randomUUID } from 'crypto';
import { promises as fs } from 'fs';
import path from 'path';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { hashConfig } from '@/lib/ringbuilder/config/hash';
import { RingConfigSchema } from '@/lib/ringbuilder/config/schema';
import { thumbnailFolderFor, FORM_STEP_IDS } from '@/lib/ringbuilder/config/form-schema';
import {
  assetKey,
  selectedOptionFor,
  validateConfigAgainstForm,
  validateCustomAnswers,
} from '@/lib/ringbuilder/config/resolve';
import {
  buildPrompt,
  buildPromptWithReferences,
  getImageGenProvider,
  referenceThumbnailPaths,
} from '@/lib/ringbuilder/imagegen';
import { leadSchemaFor } from '@/lib/ringbuilder/lead';
import { logEvent } from '@/lib/ringbuilder/events';
import { loadLiveFormBySlug } from '@/lib/ringbuilder/form-store';
import { createServiceClient } from '@/lib/supabase/service';
import { bumpUsage, checkIpLimit, clientIpFrom, consumeIpLimit, getUsage, hashIp } from '@/lib/ringbuilder/quota';
import { storeRenderImage } from '@/lib/ringbuilder/storage';
import { notifyNewLead } from '@/lib/ringbuilder/delivery/notify';

export const runtime = 'nodejs';
export const maxDuration = 60;

const GENERATION_TIMEOUT_MS = 60_000;

const BodySchema = z.object({
  slug: z.string().max(64).nullable().optional(),
  config: RingConfigSchema,
  lead: z.record(z.string(), z.unknown()),
  customAnswers: z.record(z.string(), z.string()).default({}),
  sessionId: z.string().min(6).max(64),
});

export async function POST(request: Request) {
  try {
    return await generate(request);
  } catch (error) {
    console.error('[ringbuilder] generate route failed', error);
    return NextResponse.json(
      { error: 'Something went wrong on our side — your design is saved, try again.' },
      { status: 500 }
    );
  }
}

async function generate(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Malformed request.' }, { status: 400 });
  }

  const parsed = BodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Some of those details did not look right. Please check and try again.' },
      { status: 400 }
    );
  }

  const { slug, config, sessionId, customAnswers } = parsed.data;
  const supabase = createServiceClient();

  // 1. Resolve the tenant.
  const form = slug ? await loadLiveFormBySlug(slug) : null;
  if (slug && !form) {
    return NextResponse.json({ error: 'This design form is no longer available.' }, { status: 404 });
  }

  // 2. Contact rules are the jeweler's, and the server is where they count.
  const contactRules = form?.resolved.contactFields ?? { requireWhatsapp: true, requireEmail: true };
  const leadParsed = leadSchemaFor(contactRules).safeParse(parsed.data.lead);
  if (!leadParsed.success) {
    return NextResponse.json(
      { error: 'Please check your contact details and try again.' },
      { status: 400 }
    );
  }
  const lead = leadParsed.data;

  // 3. Reject anything this jeweler switched off. The wizard prevents it; this
  //    is the check that matters, because the request can be crafted by hand.
  if (form) {
    const violations = validateConfigAgainstForm(config, form.formConfig);
    if (violations.length > 0) {
      return NextResponse.json({ error: violations[0] }, { status: 422 });
    }
  }

  const answers = form
    ? validateCustomAnswers(customAnswers, form.formConfig)
    : { errors: [], cleaned: {} };
  if (answers.errors.length > 0) {
    return NextResponse.json({ error: answers.errors[0] }, { status: 422 });
  }

  // 4. Namespaced cache key: a jeweler with their own thumbnails gets their own
  //    renders, and never poisons the shared ones.
  const configHash = hashConfig(config);
  const assetMap = form ? await assetsForConfig(form.jewelerId, config) : {};
  const usesCustomAssets = Object.keys(assetMap).length > 0;
  const assetNamespace = usesCustomAssets && form ? `jeweler:${form.jewelerId}` : 'default';
  const cacheKey = createHash('sha256').update(`${configHash}:${assetNamespace}`).digest('hex');

  const ipHash = hashIp(clientIpFrom(request.headers));
  const ipLimit = await checkIpLimit(ipHash);

  const insertLead = async (renderId: string | null) => {
    const { data } = await supabase
      .from('leads')
      .insert({
        jeweler_id: form?.jewelerId ?? null,
        form_config_version: form?.version ?? null,
        customer_name: lead.name,
        customer_email: lead.email,
        customer_whatsapp: lead.whatsapp,
        customer_country_code: lead.countryCode,
        consent: lead.consent,
        config_json: config as never,
        custom_answers: answers.cleaned as never,
        config_hash: configHash,
        render_id: renderId,
      })
      .select('id')
      .single();
    return data?.id ?? null;
  };

  // 5. Cache hit — the lead is still recorded, because the lead is the product.
  const { data: cached } = await supabase
    .from('renders')
    .select('id, image_url, share_id')
    .eq('cache_key', cacheKey)
    .maybeSingle();

  if (cached) {
    const leadId = await insertLead(cached.id);
    if (form) await bumpUsage(form.jewelerId, { cacheHits: 1 });
    await logEvent({
      type: 'generation_served_from_cache',
      sessionId,
      jewelerId: form?.jewelerId ?? null,
      meta: { cacheKey },
    });
    void notifyNewLead(leadId).catch(() => undefined);

    return NextResponse.json({
      imageUrl: cached.image_url,
      shareId: cached.share_id,
      rendered: true,
      cached: true,
    });
  }

  // 6. A fresh render costs money, so both fair-use ceilings apply here only.
  if (!ipLimit.allowed) {
    const minutes = Math.max(1, Math.ceil((ipLimit.resetAt.getTime() - Date.now()) / 60_000));
    return NextResponse.json(
      {
        error: `You have reached the limit of free renders for now. Please try again in about ${minutes} minute${
          minutes === 1 ? '' : 's'
        }.`,
      },
      { status: 429 }
    );
  }

  // 7. Out of monthly renders: the design still reaches the jeweler, which is
  //    the part that actually matters to both of them.
  if (form) {
    const usage = await getUsage(form.jewelerId);
    if (usage.exhausted) {
      const leadId = await insertLead(null);
      await logEvent({
        type: 'generation_skipped_quota',
        sessionId,
        jewelerId: form.jewelerId,
        meta: { period: usage.period },
      });
      void notifyNewLead(leadId).catch(() => undefined);

      return NextResponse.json({ imageUrl: null, shareId: null, rendered: false, cached: false });
    }
  }

  const leadId = await insertLead(null);

  const provider = getImageGenProvider();
  const referenceImages = provider.supportsReferenceImages
    ? await readReferenceImages(config, assetMap)
    : [];
  const prompt = referenceImages.length > 0 ? buildPromptWithReferences(config) : buildPrompt(config);

  let generated;
  try {
    generated = await withTimeout(
      provider.generate({ prompt, referenceImages, size: '1024' }),
      GENERATION_TIMEOUT_MS
    );
  } catch (error) {
    console.error('[ringbuilder] generation failed', error);
    // The rate-limit slot is deliberately not consumed: the failure was ours.
    void notifyNewLead(leadId).catch(() => undefined);
    return NextResponse.json(
      { error: 'Something went wrong on our side — your design is saved, try again.' },
      { status: 502 }
    );
  }

  let imageUrl: string;
  try {
    imageUrl = await storeRenderImage({ cacheKey, buffer: generated.imageBuffer });
  } catch (error) {
    console.error('[ringbuilder] render storage failed', error);
    void notifyNewLead(leadId).catch(() => undefined);
    return NextResponse.json(
      { error: 'Something went wrong on our side — your design is saved, try again.' },
      { status: 502 }
    );
  }

  // Two visitors can race on the same config; the unique cache_key decides and
  // the loser reuses the winner's render.
  const shareId = randomUUID().replace(/-/g, '').slice(0, 12);
  let { data: render } = await supabase
    .from('renders')
    .insert({
      cache_key: cacheKey,
      asset_namespace: assetNamespace,
      config_hash: configHash,
      config_json: config as never,
      image_url: imageUrl,
      provider: provider.name,
      model: generated.model,
      cost_usd: generated.estCostUsd,
      share_id: shareId,
    })
    .select('id, image_url, share_id')
    .maybeSingle();

  if (!render) {
    // The winner of the race already stored this exact ring. Reuse their row
    // rather than upserting, which would mint a new share_id and quietly break
    // every link already shared for it.
    const { data: existing } = await supabase
      .from('renders')
      .select('id, image_url, share_id')
      .eq('cache_key', cacheKey)
      .maybeSingle();
    render = existing;
  }

  if (leadId && render) {
    await supabase.from('leads').update({ render_id: render.id }).eq('id', leadId);
  }

  await consumeIpLimit(ipHash);
  if (form) await bumpUsage(form.jewelerId, { renders: 1 });
  await logEvent({
    type: 'generation_requested',
    sessionId,
    jewelerId: form?.jewelerId ?? null,
    meta: { cacheKey, provider: provider.name, model: generated.model },
  });
  void notifyNewLead(leadId).catch(() => undefined);

  return NextResponse.json({
    imageUrl: render?.image_url ?? imageUrl,
    shareId: render?.share_id ?? shareId,
    rendered: true,
    cached: false,
  });
}

/** The jeweler's own thumbnails for the options this customer actually picked. */
async function assetsForConfig(
  jewelerId: string,
  config: z.infer<typeof RingConfigSchema>
): Promise<Record<string, string>> {
  const supabase = createServiceClient();
  const { data } = await supabase
    .from('option_assets')
    .select('step_id, option_id, image_url')
    .eq('jeweler_id', jewelerId);

  if (!data || data.length === 0) return {};

  const byKey = new Map(data.map((row) => [assetKey(row.step_id, row.option_id), row.image_url]));
  const selected: Record<string, string> = {};

  for (const stepId of FORM_STEP_IDS) {
    const optionId = selectedOptionFor(config, stepId);
    if (!optionId) continue;
    const url = byKey.get(assetKey(stepId, optionId));
    if (url) selected[assetKey(stepId, optionId)] = url;
  }

  return selected;
}

/**
 * Geometry references: the jeweler's own images where they exist, the platform
 * thumbnails otherwise. Anything missing is simply skipped — the text prompt
 * carries the geometry on its own.
 */
async function readReferenceImages(
  config: z.infer<typeof RingConfigSchema>,
  assetMap: Record<string, string>
): Promise<Buffer[]> {
  const buffers: Buffer[] = [];
  const steps = [
    { formStep: 'stone_shape' as const, optionId: config.stone.shape },
    { formStep: 'setting' as const, optionId: config.setting.style },
    { formStep: 'shank' as const, optionId: config.shank.style },
  ];
  const defaults = referenceThumbnailPaths(config);

  for (const [index, entry] of steps.entries()) {
    const custom = assetMap[assetKey(entry.formStep, entry.optionId)];

    if (custom) {
      try {
        const response = await fetch(custom, { signal: AbortSignal.timeout(8000) });
        if (response.ok) {
          buffers.push(Buffer.from(await response.arrayBuffer()));
          continue;
        }
      } catch {
        // Fall through to the platform default.
      }
    }

    void thumbnailFolderFor(entry.formStep);
    try {
      buffers.push(await fs.readFile(path.join(process.cwd(), 'public', defaults[index]!)));
    } catch {
      // Thumbnail not generated yet.
    }
  }

  return buffers;
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`Image generation timed out after ${ms}ms`)), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      }
    );
  });
}

'use server';

import { revalidatePath } from 'next/cache';
import { FormConfigSchema, validateFormConfig, type FormConfig } from '@/lib/ringbuilder/config/form-schema';
import { createClient } from '@/lib/supabase/server';

export type PublishResult = { ok: true; version: number } | { ok: false; error: string };

/**
 * Publishing never mutates a live config. It writes a new version and flips
 * is_live, so a lead captured last month still resolves against the form it was
 * actually captured with.
 */
export async function publishFormConfig(input: unknown): Promise<PublishResult> {
  const parsed = FormConfigSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'That form could not be saved.' };
  }

  const issues = validateFormConfig(parsed.data as FormConfig);
  if (issues.length > 0) {
    return { ok: false, error: issues[0]!.message };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Your session expired. Sign in and try again.' };

  const { data: jeweler } = await supabase
    .from('jewelers')
    .select('id')
    .eq('user_id', user.id)
    .maybeSingle();
  if (!jeweler) return { ok: false, error: 'No business found on this account.' };

  const { data: latest } = await supabase
    .from('form_configs')
    .select('version')
    .eq('jeweler_id', jeweler.id)
    .order('version', { ascending: false })
    .limit(1)
    .maybeSingle();

  const version = (latest?.version ?? 0) + 1;

  const { error: insertError } = await supabase.from('form_configs').insert({
    jeweler_id: jeweler.id,
    version,
    is_live: true,
    config: parsed.data as never,
  });

  if (insertError) {
    console.error('[builder] publish failed', insertError);
    return { ok: false, error: 'We could not publish that. Please try again.' };
  }

  // Older versions stay in the table, they just stop being live.
  await supabase
    .from('form_configs')
    .update({ is_live: false })
    .eq('jeweler_id', jeweler.id)
    .neq('version', version);

  // Branding lives on the jeweler row too, so the header can render it without
  // parsing the form config.
  await supabase
    .from('jewelers')
    .update({
      accent_color: parsed.data.branding.accentColor,
      logo_url: parsed.data.branding.logoUrl ?? null,
      welcome_headline: parsed.data.branding.headline,
      welcome_subtext: parsed.data.branding.subtext ?? null,
    })
    .eq('id', jeweler.id);

  revalidatePath('/app/builder');
  revalidatePath('/app');

  return { ok: true, version };
}

/** Removes one jeweler thumbnail override, falling back to the platform image. */
export async function removeOptionAsset(stepId: string, optionId: string): Promise<{ ok: boolean }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false };

  // RLS scopes the delete; a crafted step/option id can only ever hit own rows.
  await supabase.from('option_assets').delete().eq('step_id', stepId).eq('option_id', optionId);

  revalidatePath('/app/builder');
  return { ok: true };
}

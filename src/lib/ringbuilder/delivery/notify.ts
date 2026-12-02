import 'server-only';

import { Resend } from 'resend';
import { renderNewLeadEmail } from '@/emails/NewLeadEmail';
import { RingConfigSchema } from '../config/schema';
import { FormConfigSchema } from '../config/form-schema';
import { APP_NAME, APP_URL, shareUrl } from '../constants';
import { logEvent } from '../events';
import { configOneLine, configSummary } from '../summary';
import { createServiceClient } from '@/lib/supabase/service';
import { waLink } from './whatsapp';

/**
 * Lead delivery. Called with `void` from the generate route: a customer must
 * never wait on an email, and must never see one fail.
 */

function resend(): Resend | null {
  const key = process.env.RESEND_API_KEY;
  return key ? new Resend(key) : null;
}

function fromAddress(): string {
  return process.env.RESEND_FROM || 'leads@mail.jewelryai.app';
}

export async function notifyNewLead(leadId: string | null): Promise<void> {
  if (!leadId) return;

  const supabase = createServiceClient();

  const { data: lead } = await supabase
    .from('leads')
    .select('*, jewelers(id, business_name, contact_email, notify_mode, slug)')
    .eq('id', leadId)
    .maybeSingle();

  if (!lead) return;

  const jeweler = (lead as unknown as { jewelers: {
    id: string;
    business_name: string;
    contact_email: string;
    notify_mode: string;
    slug: string;
  } | null }).jewelers;

  // House mode has no one to notify.
  if (!jeweler) return;

  if (jeweler.notify_mode === 'off') {
    await supabase.from('leads').update({ notified_at: new Date().toISOString() }).eq('id', leadId);
    return;
  }

  // A daily digest picks this up later; notified_at stays null until it does.
  if (jeweler.notify_mode === 'daily') return;

  const sent = await sendLeadEmail({
    leadId,
    businessName: jeweler.business_name,
    to: jeweler.contact_email,
  });

  if (sent) {
    await supabase.from('leads').update({ notified_at: new Date().toISOString() }).eq('id', leadId);
  }
}

/** Builds and sends one lead email. Returns false on any failure. */
export async function sendLeadEmail(params: {
  leadId: string;
  businessName: string;
  to: string;
}): Promise<boolean> {
  const client = resend();
  if (!client) {
    console.warn('[ringbuilder] RESEND_API_KEY is not set — lead email skipped');
    return false;
  }

  const supabase = createServiceClient();
  const { data: lead } = await supabase.from('leads').select('*').eq('id', params.leadId).maybeSingle();
  if (!lead) return false;

  const parsed = RingConfigSchema.safeParse(lead.config_json);
  if (!parsed.success) return false;

  const render = lead.render_id
    ? (await supabase.from('renders').select('image_url, share_id').eq('id', lead.render_id).maybeSingle()).data
    : null;

  const customerNumber = `${lead.customer_country_code}${lead.customer_whatsapp}`;
  const share = render?.share_id ? shareUrl(render.share_id) : null;

  const { html, text } = renderNewLeadEmail({
    appName: APP_NAME,
    businessName: params.businessName,
    customerName: lead.customer_name,
    customerEmail: lead.customer_email,
    customerWhatsapp: customerNumber,
    summaryRows: configSummary(parsed.data),
    customAnswers: await customAnswerRows(lead.custom_answers, lead.form_config_version, lead.jeweler_id),
    imageUrl: render?.image_url ?? null,
    shareUrl: share,
    dashboardUrl: `${APP_URL}/app/leads/${lead.id}`,
    whatsappUrl: waLink(
      customerNumber,
      `Hello ${lead.customer_name}, thank you for designing a ring with ${params.businessName}. ${
        share ? `Here is your design: ${share}` : ''
      }`
    ),
  });

  const summary = configSummary(parsed.data);
  const carat = summary.find((row) => row.label === 'Carat')?.value ?? '';
  const shape = summary.find((row) => row.label === 'Shape')?.value ?? '';
  const metal = summary.find((row) => row.label === 'Metal')?.value ?? '';

  try {
    const { error } = await client.emails.send({
      from: `${params.businessName} leads <${fromAddress()}>`,
      to: params.to,
      replyTo: lead.customer_email || undefined,
      subject: `New ring design from ${lead.customer_name} — ${carat} ${shape}, ${metal}`.replace(/\s+/g, ' '),
      html,
      text,
    });

    if (error) throw new Error(error.message);
    return true;
  } catch (error) {
    console.error('[ringbuilder] lead email failed', error);
    await logEvent({
      type: 'email_failed',
      sessionId: `lead_${params.leadId}`,
      jewelerId: lead.jeweler_id,
      meta: { leadId: params.leadId, reason: String(error) },
    });
    return false;
  }
}

/**
 * Turns stored answer ids back into the jeweler's own question labels, read from
 * the exact form version the customer answered — which is why leads store that
 * version rather than pointing at whatever is live today.
 */
async function customAnswerRows(
  answers: unknown,
  version: number | null,
  jewelerId: string | null
): Promise<{ label: string; value: string }[]> {
  if (!answers || typeof answers !== 'object') return [];

  const entries = Object.entries(answers as Record<string, string>);
  if (entries.length === 0) return [];

  const labels = new Map<string, string>();

  if (jewelerId && version != null) {
    const { data } = await createServiceClient()
      .from('form_configs')
      .select('config')
      .eq('jeweler_id', jewelerId)
      .eq('version', version)
      .maybeSingle();

    const parsed = data ? FormConfigSchema.safeParse(data.config) : null;
    if (parsed?.success) {
      for (const question of parsed.data.customQuestions) {
        labels.set(question.id, question.label);
      }
    }
  }

  return entries.map(([id, value]) => ({
    label: labels.get(id) ?? prettyQuestionId(id),
    value: String(value),
  }));
}

function prettyQuestionId(id: string): string {
  const cleaned = id.replace(/[-_]+/g, ' ').trim();
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
}

/** Used by the digest cron; kept here so both paths share one sender. */
export async function summariseLeadLine(configJson: unknown): Promise<string> {
  const parsed = RingConfigSchema.safeParse(configJson);
  return parsed.success ? configOneLine(parsed.data) : 'A ring design';
}

export { FormConfigSchema };

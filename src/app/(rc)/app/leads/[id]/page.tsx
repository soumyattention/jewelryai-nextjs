import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireJeweler } from '@/lib/ringbuilder/account';
import { shareUrl } from '@/lib/ringbuilder/constants';
import { FormConfigSchema } from '@/lib/ringbuilder/config/form-schema';
import { RingConfigSchema } from '@/lib/ringbuilder/config/schema';
import { configOneLine, configSummary } from '@/lib/ringbuilder/summary';
import { waLink } from '@/lib/ringbuilder/delivery/whatsapp';
import { createClient } from '@/lib/supabase/server';
import { SpecList } from '@/components/ringbuilder/SpecList';
import { LeadNotes } from '@/components/ringbuilder/dashboard/LeadNotes';
import { LeadStatusControl } from '@/components/ringbuilder/dashboard/LeadStatusControl';
import { CopyField } from '@/components/ringbuilder/dashboard/CopyField';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Lead' };

export default async function LeadDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireJeweler();

  const supabase = await createClient();

  // RLS means a lead belonging to another jeweler simply is not found here.
  const { data: lead } = await supabase.from('leads').select('*').eq('id', id).maybeSingle();
  if (!lead) notFound();

  const parsed = RingConfigSchema.safeParse(lead.config_json);
  const render = lead.render_id
    ? (await supabase.from('renders').select('image_url, share_id').eq('id', lead.render_id).maybeSingle()).data
    : null;

  const answers = await answerRows(lead.custom_answers, lead.form_config_version, supabase);
  const number = `${lead.customer_country_code}${lead.customer_whatsapp}`;

  return (
    <main className="mx-auto w-full max-w-5xl px-5 py-8 sm:px-8">
      <Link href="/app/leads" className="rb-caps mb-6 inline-block text-rb-taupe hover:text-rb-charcoal">
        ← All leads
      </Link>

      <div className="mb-8">
        <p className="rb-caps mb-2 text-rb-gold">
          {new Date(lead.created_at).toLocaleDateString(undefined, {
            day: 'numeric',
            month: 'long',
            year: 'numeric',
          })}
        </p>
        <h1 className="rb-display text-3xl text-rb-charcoal sm:text-4xl">{lead.customer_name}</h1>
        {parsed.success && <p className="mt-2 text-sm text-rb-taupe">{configOneLine(parsed.data)}</p>}
      </div>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="space-y-6">
          {render?.image_url ? (
            // eslint-disable-next-line @next/next/no-img-element -- remote CDN object
            <img
              src={render.image_url}
              alt={`${lead.customer_name}'s ring design`}
              width={1024}
              height={1024}
              className="w-full border border-rb-line bg-white"
            />
          ) : (
            <div className="border border-dashed border-rb-line bg-white px-5 py-10 text-center">
              <p className="text-sm text-rb-taupe">
                No render for this design. The details below are exactly what the customer chose.
              </p>
            </div>
          )}

          {parsed.success && <SpecList rows={configSummary(parsed.data)} />}

          {answers.length > 0 && (
            <div className="border border-rb-line bg-white p-4">
              <h2 className="rb-caps mb-3 text-rb-taupe">Your questions</h2>
              <dl className="space-y-2">
                {answers.map((answer) => (
                  <div key={answer.label}>
                    <dt className="text-xs text-rb-taupe">{answer.label}</dt>
                    <dd className="text-sm text-rb-charcoal">{answer.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}

          <LeadNotes leadId={lead.id} initialNotes={lead.notes ?? ''} />
        </div>

        <div className="space-y-6">
          <div className="border border-rb-line bg-white p-4">
            <h2 className="rb-caps mb-3 text-rb-taupe">Contact</h2>
            <p className="mb-3 text-sm text-rb-charcoal">
              {lead.customer_email && (
                <>
                  <a href={`mailto:${lead.customer_email}`} className="text-rb-gold underline underline-offset-4">
                    {lead.customer_email}
                  </a>
                  <br />
                </>
              )}
              {number}
            </p>
            <a
              href={waLink(number, `Hello ${lead.customer_name}, about the ring you designed`)}
              target="_blank"
              rel="noopener noreferrer"
              className="block w-full bg-rb-gold px-5 py-3 text-center text-sm font-medium text-white transition-colors hover:bg-[#a9884f]"
            >
              Message on WhatsApp
            </a>
            <p className="mt-3 text-xs text-rb-taupe">
              Marketing consent: {lead.consent ? 'given' : 'not given'}
            </p>
          </div>

          <div className="border border-rb-line bg-white p-4">
            <h2 className="rb-caps mb-3 text-rb-taupe">Status</h2>
            <LeadStatusControl leadId={lead.id} initialStatus={lead.status} />
          </div>

          {render?.share_id && <CopyField label="Share link" value={shareUrl(render.share_id)} />}

          <div className="border border-rb-line bg-white p-4">
            <h2 className="rb-caps mb-3 text-rb-taupe">Timeline</h2>
            <ul className="space-y-1 text-xs text-rb-taupe">
              <li>Designed {new Date(lead.created_at).toLocaleString()}</li>
              <li>Updated {new Date(lead.updated_at).toLocaleString()}</li>
              <li>
                {lead.notified_at
                  ? `Emailed to you ${new Date(lead.notified_at).toLocaleString()}`
                  : 'Not yet emailed'}
              </li>
              {lead.form_config_version != null && <li>Form version {lead.form_config_version}</li>}
            </ul>
          </div>
        </div>
      </div>
    </main>
  );
}

/** Question ids become the labels the jeweler actually wrote, at that version. */
async function answerRows(
  answers: unknown,
  version: number | null,
  supabase: Awaited<ReturnType<typeof createClient>>
): Promise<{ label: string; value: string }[]> {
  if (!answers || typeof answers !== 'object') return [];
  const entries = Object.entries(answers as Record<string, string>);
  if (entries.length === 0) return [];

  const labels = new Map<string, string>();
  if (version != null) {
    const { data } = await supabase.from('form_configs').select('config').eq('version', version).maybeSingle();
    const parsed = data ? FormConfigSchema.safeParse(data.config) : null;
    if (parsed?.success) {
      for (const question of parsed.data.customQuestions) labels.set(question.id, question.label);
    }
  }

  return entries.map(([id, value]) => ({ label: labels.get(id) ?? id, value: String(value) }));
}

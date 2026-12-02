import Link from 'next/link';
import { requireJeweler } from '@/lib/ringbuilder/account';
import { publicFormUrl } from '@/lib/ringbuilder/constants';
import { RingConfigSchema } from '@/lib/ringbuilder/config/schema';
import { getUsage } from '@/lib/ringbuilder/quota';
import { configOneLine } from '@/lib/ringbuilder/summary';
import { createClient } from '@/lib/supabase/server';
import { CopyField } from '@/components/ringbuilder/dashboard/CopyField';
import { QuotaNotice, UsageMeter } from '@/components/ringbuilder/dashboard/UsageMeter';
import { DiamondMark } from '@/components/ringbuilder/ShapeGlyph';

export const dynamic = 'force-dynamic';

const FUNNEL_STEPS = [
  { id: 'stone_shape', label: 'Shape' },
  { id: 'stone_type', label: 'Stone' },
  { id: 'carat', label: 'Carat' },
  { id: 'setting', label: 'Setting' },
  { id: 'halo', label: 'Halo' },
  { id: 'shank', label: 'Band' },
  { id: 'metal_finish', label: 'Metal' },
  { id: 'contact', label: 'Contact' },
];

export default async function OverviewPage() {
  const jeweler = await requireJeweler();
  const supabase = await createClient();
  const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();

  // Every one of these reads is RLS-scoped to this jeweler.
  const [{ count: leadsTotal }, { count: leadsWeek }, { count: newLeads }, recent, events, usage] =
    await Promise.all([
      supabase.from('leads').select('id', { count: 'exact', head: true }),
      supabase.from('leads').select('id', { count: 'exact', head: true }).gte('created_at', weekAgo),
      supabase.from('leads').select('id', { count: 'exact', head: true }).eq('status', 'new'),
      supabase
        .from('leads')
        .select('id, customer_name, customer_email, status, created_at, config_json, render_id')
        .order('created_at', { ascending: false })
        .limit(5),
      supabase.from('events').select('type, step').in('type', ['step_viewed', 'step_completed']),
      getUsage(jeweler.id),
    ]);

  const funnel = countFunnel(events.data ?? []);
  const recentLeads = recent.data ?? [];

  return (
    <main className="mx-auto w-full max-w-6xl px-5 py-8 sm:px-8">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="rb-caps mb-2 text-rb-gold">Overview</p>
          <h1 className="rb-display text-3xl text-rb-charcoal sm:text-4xl">
            {(leadsWeek ?? 0) > 0 ? `${leadsWeek} new this week` : 'Your studio'}
          </h1>
        </div>
      </div>

      {usage.exhausted && <QuotaNotice usage={usage} />}

      <section className="mb-10 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Leads this week" value={String(leadsWeek ?? 0)} />
        <Stat label="Leads total" value={String(leadsTotal ?? 0)} />
        <Stat label="Waiting on you" value={String(newLeads ?? 0)} />
        <div className="border border-rb-line bg-white px-4 py-4">
          <UsageMeter usage={usage} />
        </div>
      </section>

      <section className="mb-10 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div>
          <div className="mb-3 flex items-baseline justify-between gap-4">
            <h2 className="rb-caps text-rb-taupe">Recent leads</h2>
            <Link href="/app/leads" className="rb-caps text-rb-gold underline underline-offset-4">
              See all
            </Link>
          </div>

          {recentLeads.length === 0 ? (
            <div className="space-y-4 border border-dashed border-rb-line bg-white px-5 py-8">
              <p className="text-sm text-rb-charcoal">No designs yet. Your link is ready when you are.</p>
              <CopyField label="Your design link" value={publicFormUrl(jeweler.slug)} />
              <p className="text-xs text-rb-taupe">
                Put it in your Instagram bio, your WhatsApp Business profile, or on your website.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-rb-line border border-rb-line bg-white">
              {recentLeads.map((lead) => {
                const parsed = RingConfigSchema.safeParse(lead.config_json);
                return (
                  <li key={lead.id}>
                    <Link href={`/app/leads/${lead.id}`} className="block px-4 py-3 hover:bg-[#FBFAF6]">
                      <div className="flex items-baseline justify-between gap-3">
                        <span className="text-sm font-medium text-rb-charcoal">{lead.customer_name}</span>
                        <span className="rb-caps shrink-0 text-rb-taupe">
                          {new Date(lead.created_at).toLocaleDateString()}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-rb-taupe">
                        {parsed.success ? configOneLine(parsed.data) : lead.customer_email}
                      </p>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div>
          <h2 className="rb-caps mb-3 text-rb-taupe">Where people stop</h2>
          <div className="border border-rb-line bg-white p-4">
            {funnel.total === 0 ? (
              <p className="text-sm text-rb-taupe">
                Nothing to show yet. This fills in as customers move through your form.
              </p>
            ) : (
              <ul className="space-y-2.5">
                {FUNNEL_STEPS.map((step) => {
                  const viewed = funnel.viewed[step.id] ?? 0;
                  const share = funnel.max > 0 ? viewed / funnel.max : 0;
                  return (
                    <li key={step.id} className="flex items-center gap-3">
                      <DiamondMark filled className="h-2 w-2 shrink-0 text-rb-gold" />
                      <span className="rb-caps w-16 shrink-0 text-rb-taupe">{step.label}</span>
                      <span className="h-1.5 flex-1 bg-[#F1EEE7]">
                        <span
                          className="block h-full bg-rb-gold"
                          style={{ width: `${Math.round(share * 100)}%` }}
                        />
                      </span>
                      <span className="w-8 shrink-0 text-right text-xs tabular-nums text-rb-taupe">{viewed}</span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="border border-rb-line bg-white px-4 py-4">
      <p className="rb-caps mb-1 text-rb-taupe">{label}</p>
      <p className="rb-display text-3xl text-rb-charcoal">{value}</p>
    </div>
  );
}

function countFunnel(rows: { type: string; step: string | null }[]) {
  const viewed: Record<string, number> = {};

  for (const row of rows) {
    if (row.type !== 'step_viewed' || !row.step) continue;
    viewed[row.step] = (viewed[row.step] ?? 0) + 1;
  }

  const counts = Object.values(viewed);
  return { viewed, max: counts.length ? Math.max(...counts) : 0, total: counts.reduce((a, b) => a + b, 0) };
}

import { requireJeweler } from '@/lib/ringbuilder/account';
import { publicFormUrl } from '@/lib/ringbuilder/constants';
import { RingConfigSchema } from '@/lib/ringbuilder/config/schema';
import { isLeadStatus, LEAD_STATUSES } from '@/lib/ringbuilder/leads';
import { configOneLine } from '@/lib/ringbuilder/summary';
import { createClient } from '@/lib/supabase/server';
import { CopyField } from '@/components/ringbuilder/dashboard/CopyField';
import { LeadsTable, type LeadRowView } from '@/components/ringbuilder/dashboard/LeadsTable';
import { LeadFilters } from '@/components/ringbuilder/dashboard/LeadFilters';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Leads' };

export default async function LeadsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const jeweler = await requireJeweler();
  const query = await searchParams;

  const status = single(query.status);
  const search = single(query.q)?.trim() ?? '';
  const from = single(query.from);
  const to = single(query.to);

  const supabase = await createClient();

  // RLS scopes this to the signed-in jeweler; the filters are for the human.
  let builder = supabase
    .from('leads')
    .select('id, customer_name, customer_email, customer_whatsapp, customer_country_code, status, notes, created_at, config_json, render_id')
    .order('created_at', { ascending: false })
    .limit(300);

  if (status && isLeadStatus(status)) builder = builder.eq('status', status);
  if (from) builder = builder.gte('created_at', new Date(from).toISOString());
  if (to) builder = builder.lte('created_at', new Date(`${to}T23:59:59`).toISOString());
  if (search) {
    const escaped = search.replace(/[,()]/g, ' ');
    builder = builder.or(
      `customer_name.ilike.%${escaped}%,customer_email.ilike.%${escaped}%,notes.ilike.%${escaped}%`
    );
  }

  const { data } = await builder;
  const leads = data ?? [];

  const renderIds = leads.map((lead) => lead.render_id).filter(Boolean) as string[];
  const { data: renders } = renderIds.length
    ? await supabase.from('renders').select('id, image_url').in('id', renderIds)
    : { data: [] };
  const imageById = new Map((renders ?? []).map((render) => [render.id, render.image_url]));

  const rows: LeadRowView[] = leads.map((lead) => {
    const parsed = RingConfigSchema.safeParse(lead.config_json);
    return {
      id: lead.id,
      name: lead.customer_name,
      email: lead.customer_email,
      whatsapp: `${lead.customer_country_code}${lead.customer_whatsapp}`,
      status: lead.status,
      createdAt: lead.created_at,
      summary: parsed.success ? configOneLine(parsed.data) : 'Design could not be read',
      imageUrl: lead.render_id ? imageById.get(lead.render_id) ?? null : null,
    };
  });

  const filtering = Boolean(status || search || from || to);

  return (
    <main className="mx-auto w-full max-w-6xl px-5 py-8 sm:px-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="rb-caps mb-2 text-rb-gold">Leads</p>
          <h1 className="rb-display text-3xl text-rb-charcoal sm:text-4xl">
            {rows.length} {rows.length === 1 ? 'design' : 'designs'}
          </h1>
        </div>
        <a
          href="/api/leads/export"
          className="rb-caps border border-rb-line bg-white px-4 py-2.5 text-rb-charcoal transition-colors hover:border-rb-gold"
        >
          Export CSV
        </a>
      </div>

      <LeadFilters statuses={LEAD_STATUSES} current={{ status, q: search, from, to }} />

      {rows.length === 0 ? (
        <div className="mt-6 space-y-4 border border-dashed border-rb-line bg-white px-5 py-10">
          {filtering ? (
            <p className="text-sm text-rb-charcoal">No leads match those filters.</p>
          ) : (
            <>
              <p className="text-sm text-rb-charcoal">
                No designs yet. Every lead starts with someone opening your link.
              </p>
              <CopyField label="Your design link" value={publicFormUrl(jeweler.slug)} />
              <p className="text-xs text-rb-taupe">
                Add it to your Instagram bio — that is where most first leads come from.
              </p>
            </>
          )}
        </div>
      ) : (
        <div className="mt-6">
          <LeadsTable rows={rows} />
        </div>
      )}
    </main>
  );
}

function single(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

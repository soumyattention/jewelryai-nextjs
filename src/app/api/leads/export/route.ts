import { NextResponse } from 'next/server';
import { RingConfigSchema } from '@/lib/ringbuilder/config/schema';
import { STATUS_LABEL } from '@/lib/ringbuilder/leads';
import { configOneLine } from '@/lib/ringbuilder/summary';
import { createClient } from '@/lib/supabase/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** CSV of the signed-in jeweler's leads. RLS decides which rows those are. */
export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Not signed in.' }, { status: 401 });

  const { data: leads } = await supabase
    .from('leads')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(5000);

  const header = [
    'created_at',
    'name',
    'email',
    'country_code',
    'whatsapp',
    'consent',
    'status',
    'design',
    'custom_answers',
    'notes',
  ];

  const rows = (leads ?? []).map((lead) => {
    const parsed = RingConfigSchema.safeParse(lead.config_json);
    return [
      lead.created_at,
      lead.customer_name,
      lead.customer_email,
      lead.customer_country_code,
      lead.customer_whatsapp,
      lead.consent ? 'yes' : 'no',
      STATUS_LABEL[lead.status] ?? lead.status,
      parsed.success ? configOneLine(parsed.data) : '',
      JSON.stringify(lead.custom_answers ?? {}),
      lead.notes ?? '',
    ];
  });

  const csv = [header, ...rows].map((row) => row.map(escapeCsv).join(',')).join('\r\n');
  const filename = `leads-${new Date().toISOString().slice(0, 10)}.csv`;

  // A BOM keeps Excel from mangling non-ASCII names.
  return new NextResponse(`﻿${csv}`, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Cache-Control': 'no-store',
    },
  });
}

/** Quotes every field and neutralises spreadsheet formula injection. */
function escapeCsv(value: string): string {
  const guarded = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${guarded.replace(/"/g, '""')}"`;
}

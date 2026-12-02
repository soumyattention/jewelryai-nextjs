import { NextResponse } from 'next/server';
import { sendLeadEmail } from '@/lib/ringbuilder/delivery/notify';
import { createServiceClient } from '@/lib/supabase/service';

export const runtime = 'nodejs';
export const maxDuration = 60;
export const dynamic = 'force-dynamic';

/**
 * Daily digest for jewelers on notify_mode = 'daily'.
 *
 * Runs as the service role across every tenant, which is exactly why it is
 * guarded by CRON_SECRET and never reachable from a browser. Vercel Cron sends
 * the secret as a bearer token.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  const authorization = request.headers.get('authorization');

  if (!secret || authorization !== `Bearer ${secret}`) {
    return NextResponse.json({ error: 'Not authorised.' }, { status: 401 });
  }

  const supabase = createServiceClient();

  const { data: jewelers } = await supabase
    .from('jewelers')
    .select('id, business_name, contact_email')
    .eq('notify_mode', 'daily')
    .eq('active', true);

  let sent = 0;
  let failed = 0;

  for (const jeweler of jewelers ?? []) {
    const { data: pending } = await supabase
      .from('leads')
      .select('id')
      .eq('jeweler_id', jeweler.id)
      .is('notified_at', null)
      .order('created_at', { ascending: true })
      .limit(50);

    if (!pending || pending.length === 0) continue;

    // One email per lead rather than a single rolled-up message: each carries
    // its own render and its own WhatsApp button, which is the whole point.
    for (const lead of pending) {
      const ok = await sendLeadEmail({
        leadId: lead.id,
        businessName: jeweler.business_name,
        to: jeweler.contact_email,
      });

      if (ok) {
        await supabase.from('leads').update({ notified_at: new Date().toISOString() }).eq('id', lead.id);
        sent += 1;
      } else {
        failed += 1;
      }
    }
  }

  return NextResponse.json({ ok: true, sent, failed });
}

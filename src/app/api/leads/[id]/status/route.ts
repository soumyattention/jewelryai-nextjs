import { NextResponse } from 'next/server';
import { z } from 'zod';
import { isLeadStatus, LEAD_STATUSES } from '@/lib/ringbuilder/leads';
import { createClient } from '@/lib/supabase/server';

export const runtime = 'nodejs';

const BodySchema = z.object({
  status: z.string().refine(isLeadStatus, 'Unknown status'),
});

/**
 * The update runs as the signed-in user, so RLS is the authorisation check:
 * a lead belonging to another jeweler matches zero rows and nothing happens.
 */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const parsed = BodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: 'Unknown status.' }, { status: 400 });
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Not signed in.' }, { status: 401 });

  const { data, error } = await supabase
    .from('leads')
    .update({ status: parsed.data.status as (typeof LEAD_STATUSES)[number]['id'] })
    .eq('id', id)
    .select('id, status')
    .maybeSingle();

  if (error) {
    console.error('[leads] status update failed', error);
    return NextResponse.json({ error: 'Could not save.' }, { status: 500 });
  }
  if (!data) return NextResponse.json({ error: 'Not found.' }, { status: 404 });

  return NextResponse.json({ ok: true, status: data.status });
}

import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';

export const runtime = 'nodejs';

const BodySchema = z.object({ notes: z.string().max(4000) });

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const parsed = BodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: 'Note is too long.' }, { status: 400 });
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Not signed in.' }, { status: 401 });

  // RLS scopes the update to this jeweler's own leads.
  const { data, error } = await supabase
    .from('leads')
    .update({ notes: parsed.data.notes })
    .eq('id', id)
    .select('id')
    .maybeSingle();

  if (error) {
    console.error('[leads] notes update failed', error);
    return NextResponse.json({ error: 'Could not save.' }, { status: 500 });
  }
  if (!data) return NextResponse.json({ error: 'Not found.' }, { status: 404 });

  return NextResponse.json({ ok: true });
}

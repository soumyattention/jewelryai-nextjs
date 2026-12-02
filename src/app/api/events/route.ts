import { NextResponse } from 'next/server';
import { EventInputSchema, logEvent } from '@/lib/ringbuilder/events';
import { createServiceClient } from '@/lib/supabase/service';

export const runtime = 'nodejs';

/** Fire-and-forget from the client: always answers 204, never blocks a flow. */
export async function POST(request: Request) {
  try {
    const parsed = EventInputSchema.safeParse(await request.json());
    if (parsed.success) {
      let jewelerId: string | null = null;

      if (parsed.data.slug) {
        const { data } = await createServiceClient()
          .from('jewelers')
          .select('id')
          .eq('slug', parsed.data.slug)
          .maybeSingle();
        jewelerId = data?.id ?? null;
      }

      await logEvent({
        type: parsed.data.type,
        step: parsed.data.step,
        sessionId: parsed.data.sessionId,
        jewelerId,
        meta: parsed.data.meta,
      });
    }
  } catch (error) {
    console.error('[ringbuilder] event route failed', error);
  }

  return new NextResponse(null, { status: 204 });
}

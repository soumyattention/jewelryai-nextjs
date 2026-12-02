import { z } from 'zod';
import { createServiceClient } from '@/lib/supabase/service';

export const EVENT_TYPES = [
  'step_viewed',
  'step_completed',
  'generation_requested',
  'generation_served_from_cache',
  'generation_skipped_quota',
  'share_opened',
  'whatsapp_clicked',
  'email_failed',
] as const;

export const EventInputSchema = z.object({
  type: z.enum(EVENT_TYPES),
  step: z.string().max(40).optional(),
  sessionId: z.string().min(6).max(64),
  slug: z.string().max(64).nullish(),
  meta: z.record(z.string(), z.unknown()).optional(),
});

export type EventInput = z.infer<typeof EventInputSchema>;

/**
 * Analytics must never be able to break a customer's flow, so every failure is
 * swallowed after being logged. Writes use the service role because the people
 * generating these events are anonymous visitors.
 */
export async function logEvent(input: {
  type: (typeof EVENT_TYPES)[number];
  step?: string | null;
  sessionId: string;
  jewelerId?: string | null;
  meta?: Record<string, unknown> | null;
}): Promise<void> {
  try {
    const supabase = createServiceClient();
    await supabase.from('events').insert({
      type: input.type,
      step: input.step ?? null,
      session_id: input.sessionId,
      jeweler_id: input.jewelerId ?? null,
      meta: (input.meta ?? null) as never,
    });
  } catch (error) {
    console.error('[ringbuilder] event log failed', error);
  }
}

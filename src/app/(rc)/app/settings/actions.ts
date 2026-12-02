'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { isValidSlug, slugify } from '@/lib/ringbuilder/slug';
import { createClient } from '@/lib/supabase/server';
import { createServiceClient } from '@/lib/supabase/service';

const SettingsSchema = z.object({
  businessName: z.string().trim().min(2, 'Please enter your business name').max(80),
  slug: z.string().trim().min(2).max(40),
  contactEmail: z.string().trim().toLowerCase().email('Please enter a valid email address').max(160),
  countryCode: z
    .string()
    .trim()
    .regex(/^\+\d{1,4}$/)
    .default('+91'),
  whatsapp: z.string().trim().max(20).optional(),
  notifyMode: z.enum(['instant', 'daily', 'off']),
});

export type SettingsResult = { ok: true; slug: string } | { ok: false; error: string };

export async function saveSettings(input: unknown): Promise<SettingsResult> {
  const parsed = SettingsSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Please check those details.' };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Your session expired. Sign in and try again.' };

  const { data: jeweler } = await supabase
    .from('jewelers')
    .select('id, slug')
    .eq('user_id', user.id)
    .maybeSingle();
  if (!jeweler) return { ok: false, error: 'No business on this account.' };

  const slug = slugify(parsed.data.slug);
  if (!isValidSlug(slug)) return { ok: false, error: 'That link name is not available.' };

  // Changing a slug breaks every link already shared, so warn rather than block
  // — but never let one silently collide with someone else's.
  if (slug !== jeweler.slug) {
    const { data: taken } = await createServiceClient()
      .from('jewelers')
      .select('id')
      .eq('slug', slug)
      .maybeSingle();
    if (taken) return { ok: false, error: 'That link is already taken.' };
  }

  const digits = (parsed.data.whatsapp ?? '').replace(/[^\d]/g, '');

  const { error } = await supabase
    .from('jewelers')
    .update({
      business_name: parsed.data.businessName,
      slug,
      contact_email: parsed.data.contactEmail,
      country_code: parsed.data.countryCode,
      whatsapp: digits ? `${parsed.data.countryCode}${digits}` : null,
      notify_mode: parsed.data.notifyMode,
    })
    .eq('id', jeweler.id);

  if (error) {
    console.error('[settings] save failed', error);
    return { ok: false, error: 'We could not save that. Please try again.' };
  }

  revalidatePath('/app/settings');
  revalidatePath('/app');
  return { ok: true, slug };
}

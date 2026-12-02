'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { defaultFormConfig } from '@/lib/ringbuilder/config/form-schema';
import { isValidSlug, slugify, uniqueSlug } from '@/lib/ringbuilder/slug';
import { createClient } from '@/lib/supabase/server';
import { createServiceClient } from '@/lib/supabase/service';

/**
 * Onboarding writes the account row. It runs as the signed-in user so RLS
 * applies to the insert; only the slug-uniqueness check uses the service role,
 * because a taken slug may belong to someone else and RLS would hide it.
 */

const OnboardingSchema = z.object({
  businessName: z.string().trim().min(2, 'Please enter your business name').max(80),
  slug: z.string().trim().min(2).max(40),
  contactEmail: z.string().trim().toLowerCase().email('Please enter a valid email address').max(160),
  whatsapp: z
    .string()
    .trim()
    .transform((value) => value.replace(/[^\d]/g, ''))
    .pipe(z.string().max(15))
    .optional(),
  countryCode: z
    .string()
    .trim()
    .regex(/^\+\d{1,4}$/)
    .default('+91'),
});

export type OnboardingResult =
  | { ok: true; slug: string }
  | { ok: false; error: string; field?: string };

async function slugTaken(slug: string): Promise<boolean> {
  const { data } = await createServiceClient().from('jewelers').select('id').eq('slug', slug).maybeSingle();
  return Boolean(data);
}

/** Live availability check for the inline slug editor. */
export async function checkSlugAvailability(
  raw: string
): Promise<{ slug: string; available: boolean; reason?: string }> {
  const slug = slugify(raw);

  if (!isValidSlug(slug)) {
    return { slug, available: false, reason: 'That link name is not available.' };
  }

  return { slug, available: !(await slugTaken(slug)) };
}

export async function suggestSlug(businessName: string): Promise<string> {
  return uniqueSlug(businessName, slugTaken);
}

export async function completeOnboarding(input: unknown): Promise<OnboardingResult> {
  const parsed = OnboardingSchema.safeParse(input);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return { ok: false, error: issue?.message ?? 'Please check those details.', field: String(issue?.path[0] ?? '') };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { ok: false, error: 'Your session expired. Please sign in again.' };

  const slug = slugify(parsed.data.slug);
  if (!isValidSlug(slug)) {
    return { ok: false, error: 'That link name is not available.', field: 'slug' };
  }
  if (await slugTaken(slug)) {
    return { ok: false, error: 'That link is already taken. Try another.', field: 'slug' };
  }

  const { data: jeweler, error } = await supabase
    .from('jewelers')
    .insert({
      user_id: user.id,
      slug,
      business_name: parsed.data.businessName,
      contact_email: parsed.data.contactEmail,
      whatsapp: parsed.data.whatsapp ? `${parsed.data.countryCode}${parsed.data.whatsapp}` : null,
      country_code: parsed.data.countryCode,
      onboarded: true,
      active: true,
      accent_color: '#B99860',
      logo_url: null,
      welcome_headline: null,
      welcome_subtext: null,
      notify_mode: 'instant',
    })
    .select('id, slug')
    .single();

  if (error || !jeweler) {
    // The unique(user_id) constraint means a second attempt lands here.
    if (error?.code === '23505') {
      return { ok: false, error: 'This account already has a business. Refresh to continue.' };
    }
    console.error('[onboarding] jeweler insert failed', error);
    return { ok: false, error: 'We could not create your account. Please try again.' };
  }

  // Seed the default form so the link works before they customize anything.
  const { error: formError } = await supabase.from('form_configs').insert({
    jeweler_id: jeweler.id,
    version: 1,
    is_live: true,
    config: defaultFormConfig({ headline: 'Design your ring' }) as never,
  });

  if (formError) {
    console.error('[onboarding] default form seed failed', formError);
  }

  revalidatePath('/app');
  return { ok: true, slug: jeweler.slug };
}

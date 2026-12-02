/**
 * Creates a demo jeweler with a complete default form, so a fresh Supabase
 * project has something to look at.
 *
 *   npx tsx scripts/seed-demo.ts
 *
 * Needs NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY. Creates the
 * auth user too (demo@jewelryai.app), because a jeweler row without one would
 * violate the foreign key.
 */
import { createClient } from '@supabase/supabase-js';
import { config as loadEnv } from 'dotenv';
import { defaultFormConfig } from '../src/lib/ringbuilder/config/form-schema';

loadEnv({ path: '.env.local' });
loadEnv();

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !serviceKey) {
  console.error('Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY first.');
  process.exit(1);
}

const supabase = createClient(url, serviceKey, { auth: { persistSession: false } });

const DEMO_EMAIL = 'demo@jewelryai.app';

async function main() {
  const { data: existing } = await supabase.from('jewelers').select('id, slug').eq('slug', 'demo').maybeSingle();

  if (existing) {
    console.log('Demo jeweler already exists:', existing.slug);
    return;
  }

  const { data: created, error: userError } = await supabase.auth.admin.createUser({
    email: DEMO_EMAIL,
    email_confirm: true,
  });

  let userId = created?.user?.id;

  if (userError || !userId) {
    // Already created on a previous run — find it rather than failing.
    const { data: list } = await supabase.auth.admin.listUsers();
    userId = list?.users.find((user) => user.email === DEMO_EMAIL)?.id;
  }

  if (!userId) {
    console.error('Could not create or find the demo auth user:', userError?.message);
    process.exit(1);
  }

  const { data: jeweler, error } = await supabase
    .from('jewelers')
    .insert({
      user_id: userId,
      slug: 'demo',
      business_name: 'Demo Jewellers',
      contact_email: DEMO_EMAIL,
      whatsapp: '+971500000000',
      country_code: '+971',
      onboarded: true,
      active: true,
      notify_mode: 'off',
    })
    .select('id, slug')
    .single();

  if (error || !jeweler) {
    console.error('Could not create the demo jeweler:', error?.message);
    process.exit(1);
  }

  const { error: formError } = await supabase.from('form_configs').insert({
    jeweler_id: jeweler.id,
    version: 1,
    is_live: true,
    config: defaultFormConfig({
      headline: 'Design your ring',
      subtext: 'Every detail is yours to choose.',
    }) as never,
  });

  if (formError) {
    console.error('Could not seed the default form:', formError.message);
    process.exit(1);
  }

  console.log(`Demo jeweler ready. Open /d/${jeweler.slug}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

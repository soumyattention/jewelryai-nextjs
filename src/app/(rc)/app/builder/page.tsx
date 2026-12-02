import { requireJeweler } from '@/lib/ringbuilder/account';
import { FormConfigSchema, defaultFormConfig } from '@/lib/ringbuilder/config/form-schema';
import { assetKey } from '@/lib/ringbuilder/config/resolve';
import { createClient } from '@/lib/supabase/server';
import { FormBuilder } from '@/components/ringbuilder/builder/FormBuilder';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Your form' };

export default async function BuilderPage() {
  const jeweler = await requireJeweler();
  const supabase = await createClient();

  const [{ data: live }, { data: assetRows }] = await Promise.all([
    supabase
      .from('form_configs')
      .select('version, config')
      .eq('is_live', true)
      .order('version', { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase.from('option_assets').select('step_id, option_id, image_url'),
  ]);

  const parsed = live ? FormConfigSchema.safeParse(live.config) : null;
  const config = parsed?.success ? parsed.data : defaultFormConfig();

  const assets: Record<string, string> = {};
  for (const row of assetRows ?? []) {
    assets[assetKey(row.step_id, row.option_id)] = row.image_url;
  }

  return (
    <FormBuilder
      initialConfig={config}
      initialAssets={assets}
      slug={jeweler.slug}
      businessName={jeweler.business_name}
      version={live?.version ?? 1}
    />
  );
}

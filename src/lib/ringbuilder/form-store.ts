import 'server-only';

import { createServiceClient } from '@/lib/supabase/service';
import { FormConfigSchema, defaultFormConfig, type FormConfig } from './config/form-schema';
import { assetKey, resolveForm, type AssetMap, type ResolvedForm } from './config/resolve';

/**
 * Reading a jeweler's live form for an anonymous visitor.
 *
 * These reads deliberately use the service role: the visitor has no session, so
 * RLS would return nothing. The queries are narrow and the returned shape
 * contains only what a public configurator is allowed to show.
 */

export interface LiveForm {
  jewelerId: string;
  version: number;
  formConfig: FormConfig;
  resolved: ResolvedForm;
  notifyMode: string;
  contactEmail: string;
  active: boolean;
}

export async function loadLiveFormBySlug(slug: string): Promise<LiveForm | null> {
  const supabase = createServiceClient();

  const { data: jeweler } = await supabase
    .from('jewelers')
    .select('id, slug, business_name, whatsapp, logo_url, accent_color, active, notify_mode, contact_email')
    .eq('slug', slug)
    .eq('active', true)
    .maybeSingle();

  if (!jeweler) return null;

  const [{ data: row }, { data: assetRows }] = await Promise.all([
    supabase
      .from('form_configs')
      .select('version, config')
      .eq('jeweler_id', jeweler.id)
      .eq('is_live', true)
      .order('version', { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase.from('option_assets').select('step_id, option_id, image_url').eq('jeweler_id', jeweler.id),
  ]);

  // A jeweler with no saved form still gets the full default one, so their link
  // can never be broken by a missing row.
  const parsed = row ? FormConfigSchema.safeParse(row.config) : null;
  const formConfig = parsed?.success ? parsed.data : defaultFormConfig();

  const assets: AssetMap = {};
  for (const asset of assetRows ?? []) {
    assets[assetKey(asset.step_id, asset.option_id)] = asset.image_url;
  }

  return {
    jewelerId: jeweler.id,
    version: row?.version ?? 1,
    formConfig,
    notifyMode: jeweler.notify_mode,
    contactEmail: jeweler.contact_email,
    active: jeweler.active,
    resolved: resolveForm({
      formConfig,
      assets,
      version: row?.version ?? 1,
      jeweler: {
        slug: jeweler.slug,
        businessName: jeweler.business_name,
        whatsapp: jeweler.whatsapp,
        logoUrl: formConfig.branding.logoUrl ?? jeweler.logo_url,
      },
    }),
  };
}

/** House mode: the platform's own demo form, with every option available. */
export function houseForm(): ResolvedForm {
  return resolveForm({ formConfig: defaultFormConfig(), version: 0 });
}

export function assetsFromRows(rows: { step_id: string; option_id: string; image_url: string }[]): AssetMap {
  const assets: AssetMap = {};
  for (const row of rows) {
    assets[assetKey(row.step_id, row.option_id)] = row.image_url;
  }
  return assets;
}

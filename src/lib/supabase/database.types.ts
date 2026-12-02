/**
 * Generated from the JewelryAI Supabase project, then trimmed to the parts the
 * app actually uses. Regenerate after any migration with:
 *
 *   npx supabase gen types typescript --project-id <ref> --schema public
 */

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type LeadStatus = 'new' | 'contacted' | 'quoted' | 'deposit' | 'closed_won' | 'closed_lost';
export type NotifyMode = 'instant' | 'daily' | 'off';

export type JewelerRow = {
  id: string;
  user_id: string;
  slug: string;
  business_name: string;
  contact_email: string;
  whatsapp: string | null;
  country_code: string | null;
  logo_url: string | null;
  accent_color: string | null;
  welcome_headline: string | null;
  welcome_subtext: string | null;
  notify_mode: NotifyMode;
  onboarded: boolean;
  active: boolean;
  created_at: string;
}

export type FormConfigRow = {
  id: string;
  jeweler_id: string;
  version: number;
  config: Json;
  is_live: boolean;
  created_at: string;
}

export type OptionAssetRow = {
  id: string;
  jeweler_id: string;
  step_id: string;
  option_id: string;
  image_url: string;
  created_at: string;
}

export type LeadRow = {
  id: string;
  jeweler_id: string | null;
  form_config_version: number | null;
  customer_name: string;
  customer_email: string;
  customer_whatsapp: string;
  customer_country_code: string;
  consent: boolean;
  config_json: Json;
  custom_answers: Json;
  config_hash: string;
  render_id: string | null;
  status: LeadStatus;
  notes: string | null;
  notified_at: string | null;
  created_at: string;
  updated_at: string;
}

export type RenderRow = {
  id: string;
  cache_key: string;
  asset_namespace: string;
  config_hash: string;
  config_json: Json;
  image_url: string;
  provider: string;
  model: string;
  cost_usd: number | null;
  share_id: string;
  created_at: string;
}

export type UsageCounterRow = {
  id: string;
  jeweler_id: string | null;
  period: string;
  renders_generated: number;
  cache_hits: number;
}

export type EventRow = {
  id: string;
  jeweler_id: string | null;
  type: string;
  step: string | null;
  session_id: string;
  meta: Json | null;
  created_at: string;
}

export type RateLimitRow = {
  ip_hash: string;
  count: number;
  window_end: string;
}

// Row types are aliases, not interfaces, on purpose: supabase-js constrains a
// schema to Record<string, unknown>, and an interface has no implicit index
// signature — declaring these as interfaces silently resolves every query to
// `never` with no error at the declaration site.
type TableDef<Row> = {
  Row: Row;
  Insert: Partial<Row>;
  Update: Partial<Row>;
  Relationships: [];
};

export type Database = {
  __InternalSupabase: { PostgrestVersion: '14.15' };
  public: {
    Tables: {
      jewelers: TableDef<JewelerRow>;
      form_configs: TableDef<FormConfigRow>;
      option_assets: TableDef<OptionAssetRow>;
      leads: TableDef<LeadRow>;
      renders: TableDef<RenderRow>;
      usage_counters: TableDef<UsageCounterRow>;
      events: TableDef<EventRow>;
      rate_limits: TableDef<RateLimitRow>;
    };
    Views: { [_ in never]: never };
    Functions: {
      bump_usage: {
        Args: { p_jeweler_id: string; p_period: string; p_renders?: number; p_cache_hits?: number };
        Returns: undefined;
      };
      current_jeweler_id: { Args: Record<string, never>; Returns: string };
    };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
}

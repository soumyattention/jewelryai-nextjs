-- JewelryAI platform schema.
--
-- `jewelers` is the account row: one per signed-up business, owned by one
-- auth.users row. Every other tenant table hangs off it, and every one of them
-- is isolated by RLS (0002_rls.sql), not by application-layer filtering.

create extension if not exists pgcrypto;

-- Tenant root, one per signed-up jeweler
create table if not exists public.jewelers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  slug text unique not null,                    -- public link: /d/{slug}
  business_name text not null,
  contact_email text not null,                  -- where leads are sent
  whatsapp text,                                -- jeweler's own number, intl format
  country_code text default '+91',
  logo_url text,
  accent_color text default '#B99860',
  welcome_headline text,
  welcome_subtext text,
  notify_mode text not null default 'instant',  -- 'instant' | 'daily' | 'off'
  onboarded boolean not null default false,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  unique(user_id),                              -- one jeweler per account for now
  constraint jewelers_notify_mode_check check (notify_mode in ('instant', 'daily', 'off')),
  constraint jewelers_slug_check check (slug ~ '^[a-z0-9](?:[a-z0-9-]{1,38}[a-z0-9])$')
);

-- The jeweler's customized configurator, versioned. A live config is never
-- mutated: publishing writes a new row and flips is_live, so a lead captured
-- last month can still be read against the form it was captured with.
create table if not exists public.form_configs (
  id uuid primary key default gen_random_uuid(),
  jeweler_id uuid not null references public.jewelers(id) on delete cascade,
  version int not null default 1,
  config jsonb not null,
  is_live boolean not null default true,
  created_at timestamptz not null default now(),
  unique(jeweler_id, version)
);
create index if not exists form_configs_jeweler_live_idx on public.form_configs (jeweler_id, is_live);

-- Jeweler-uploaded option thumbnails, overriding platform defaults
create table if not exists public.option_assets (
  id uuid primary key default gen_random_uuid(),
  jeweler_id uuid not null references public.jewelers(id) on delete cascade,
  step_id text not null,
  option_id text not null,
  image_url text not null,
  created_at timestamptz not null default now(),
  unique(jeweler_id, step_id, option_id)
);

-- Customer submissions
create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  jeweler_id uuid references public.jewelers(id) on delete cascade,  -- null = house mode
  form_config_version int,
  customer_name text not null,
  customer_email text not null,
  customer_whatsapp text not null,
  customer_country_code text not null,
  consent boolean not null default false,
  config_json jsonb not null,
  custom_answers jsonb not null default '{}',
  config_hash text not null,
  render_id uuid,
  status text not null default 'new',
  notes text,
  notified_at timestamptz,                      -- null until the jeweler has been told
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint leads_status_check check (
    status in ('new', 'contacted', 'quoted', 'deposit', 'closed_won', 'closed_lost')
  )
);
create index if not exists leads_jeweler_created_idx on public.leads (jeweler_id, created_at desc);
create index if not exists leads_jeweler_status_idx on public.leads (jeweler_id, status);
create index if not exists leads_customer_email_idx on public.leads (customer_email);
create index if not exists leads_pending_digest_idx on public.leads (jeweler_id, notified_at) where notified_at is null;

-- Render cache. Namespaced so custom thumbnails don't poison the shared cache.
create table if not exists public.renders (
  id uuid primary key default gen_random_uuid(),
  cache_key text unique not null,               -- sha256(config_hash + ':' + asset_namespace)
  asset_namespace text not null,                -- 'default' or 'jeweler:{id}'
  config_hash text not null,
  config_json jsonb not null,
  image_url text not null,
  provider text not null,
  model text not null,
  cost_usd numeric(10,5),
  share_id text unique not null,
  created_at timestamptz not null default now()
);
create index if not exists renders_created_idx on public.renders (created_at desc);

-- Per-jeweler monthly render usage (abuse protection only)
create table if not exists public.usage_counters (
  id uuid primary key default gen_random_uuid(),
  jeweler_id uuid references public.jewelers(id) on delete cascade,
  period text not null,                         -- 'YYYY-MM'
  renders_generated int not null default 0,
  cache_hits int not null default 0,
  unique(jeweler_id, period)
);

-- Anonymous funnel analytics
create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  jeweler_id uuid references public.jewelers(id) on delete set null,
  type text not null,
  step text,
  session_id text not null,
  meta jsonb,
  created_at timestamptz not null default now()
);
create index if not exists events_jeweler_type_created_idx on public.events (jeweler_id, type, created_at desc);

-- IP-level rate limiting for the public form
create table if not exists public.rate_limits (
  ip_hash text primary key,
  count int not null default 0,
  window_end timestamptz not null
);

-- Keep leads.updated_at honest; the lead detail page shows it as a timeline.
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists leads_touch_updated_at on public.leads;
create trigger leads_touch_updated_at
  before update on public.leads
  for each row execute function public.touch_updated_at();

-- Atomic counter bump, so two concurrent generations cannot lose a count.
create or replace function public.bump_usage(
  p_jeweler_id uuid,
  p_period text,
  p_renders int default 0,
  p_cache_hits int default 0
)
returns void
language sql
security definer
set search_path = public
as $$
  insert into public.usage_counters (jeweler_id, period, renders_generated, cache_hits)
  values (p_jeweler_id, p_period, p_renders, p_cache_hits)
  on conflict (jeweler_id, period) do update
    set renders_generated = public.usage_counters.renders_generated + excluded.renders_generated,
        cache_hits = public.usage_counters.cache_hits + excluded.cache_hits;
$$;

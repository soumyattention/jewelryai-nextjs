-- Row Level Security is the tenancy boundary for JewelryAI.
--
-- Application code never filters by jeweler_id for safety — it filters for
-- clarity. Even a query with no where clause returns only the caller's rows.
-- The one exception is the service role, which bypasses RLS entirely and is
-- used only in server routes the browser cannot reach.

-- Resolves the calling user's jeweler once, so child-table policies do not each
-- pay for a correlated subquery against a table that is itself RLS-protected.
-- SECURITY INVOKER is enough and strictly safer: the inner select on jewelers is
-- itself RLS-protected, so this can only ever resolve the caller's own jeweler.
-- `authenticated` must keep EXECUTE — RLS policy expressions are evaluated with
-- the querying role's privileges.
create or replace function public.current_jeweler_id()
returns uuid
language sql
stable
security invoker
set search_path = public
as $$
  select id from public.jewelers where user_id = (select auth.uid()) limit 1;
$$;

revoke execute on function public.current_jeweler_id() from public;
revoke execute on function public.current_jeweler_id() from anon;
grant execute on function public.current_jeweler_id() to authenticated;

alter table public.jewelers       enable row level security;
alter table public.form_configs   enable row level security;
alter table public.option_assets  enable row level security;
alter table public.leads          enable row level security;
alter table public.renders        enable row level security;
alter table public.usage_counters enable row level security;
alter table public.events         enable row level security;
alter table public.rate_limits    enable row level security;

-- ---------------------------------------------------------------- jewelers --
drop policy if exists jewelers_select_own on public.jewelers;
create policy jewelers_select_own on public.jewelers
  for select to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists jewelers_insert_own on public.jewelers;
create policy jewelers_insert_own on public.jewelers
  for insert to authenticated
  with check (user_id = (select auth.uid()));

drop policy if exists jewelers_update_own on public.jewelers;
create policy jewelers_update_own on public.jewelers
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- ------------------------------------------------------------ form_configs --
drop policy if exists form_configs_own on public.form_configs;
create policy form_configs_own on public.form_configs
  for all to authenticated
  using (jeweler_id = (select public.current_jeweler_id()))
  with check (jeweler_id = (select public.current_jeweler_id()));

-- ----------------------------------------------------------- option_assets --
drop policy if exists option_assets_own on public.option_assets;
create policy option_assets_own on public.option_assets
  for all to authenticated
  using (jeweler_id = (select public.current_jeweler_id()))
  with check (jeweler_id = (select public.current_jeweler_id()));

-- ------------------------------------------------------------------- leads --
-- Leads are written by the public form through the service role; the jeweler
-- reads and updates their own (status, notes) and may delete them.
drop policy if exists leads_own on public.leads;
create policy leads_own on public.leads
  for all to authenticated
  using (jeweler_id = (select public.current_jeweler_id()))
  with check (jeweler_id = (select public.current_jeweler_id()));

-- ----------------------------------------------------------------- renders --
-- Share pages are public, so any render is readable by anyone holding its id.
-- Writes are service-role only: there is no insert/update/delete policy.
drop policy if exists renders_public_read on public.renders;
create policy renders_public_read on public.renders
  for select to anon, authenticated
  using (true);

-- ---------------------------------------------------------- usage_counters --
drop policy if exists usage_counters_own_read on public.usage_counters;
create policy usage_counters_own_read on public.usage_counters
  for select to authenticated
  using (jeweler_id = (select public.current_jeweler_id()));

-- ------------------------------------------------------------------ events --
drop policy if exists events_own_read on public.events;
create policy events_own_read on public.events
  for select to authenticated
  using (jeweler_id = (select public.current_jeweler_id()));

-- ------------------------------------------------------------- rate_limits --
-- No policy at all: RLS is on, so anon and authenticated see nothing. Only the
-- service role touches this table.

-- bump_usage is security definer, so it must not be callable by end users.
revoke execute on function public.bump_usage(uuid, text, int, int) from public;
revoke execute on function public.bump_usage(uuid, text, int, int) from anon;
revoke execute on function public.bump_usage(uuid, text, int, int) from authenticated;

comment on table public.rate_limits is
  'IP rate limiting for the public configurator. RLS is on with no policy by design: only the service role touches this table.';

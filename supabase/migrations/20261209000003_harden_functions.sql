-- ════════════════════════════════════════════════════════════════════════
--  Security hardening (Supabase advisor 0028/0029)
--  SECURITY DEFINER helpers should not be callable via /rest/v1/rpc.
--  Moving them to a non-exposed `private` schema keeps every RLS policy and
--  trigger working (they reference functions by OID, not by name).
--  public.increment_song_view stays public on purpose: anonymous visitors
--  bump view counts through it.
-- ════════════════════════════════════════════════════════════════════════

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to anon, authenticated, service_role;

-- Role checks used inside RLS policies: must stay executable by API roles.
do $$ begin
  if exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname = 'app_role') then
    alter function public.app_role() set schema private;
  end if;
  if exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname = 'is_editor') then
    alter function public.is_editor() set schema private;
  end if;
  if exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname = 'is_super_admin') then
    alter function public.is_super_admin() set schema private;
  end if;
  -- Trigger functions: never called directly.
  if exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname = 'handle_new_user') then
    alter function public.handle_new_user() set schema private;
  end if;
  if exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname = 'log_revision') then
    alter function public.log_revision() set schema private;
  end if;
end $$;

grant execute on function private.app_role(), private.is_editor(), private.is_super_admin() to anon, authenticated;
revoke execute on function private.handle_new_user(), private.log_revision() from public, anon, authenticated;

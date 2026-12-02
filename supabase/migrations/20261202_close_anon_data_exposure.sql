-- CCE security fix (2026-12-02): close legacy open policies.
-- Before this, anyone with the public site key could read every horse row
-- (owner_pwd, cpr, contact, lease_cpr), every instructor row (pin, phone),
-- read and UPDATE any schedule row, and insert audit rows.
-- Public booking keeps working: it uses SECURITY DEFINER RPCs (cce_public_*).
-- Owner and instructor portals use cce_member_* RPCs, not direct table reads.
begin;
drop policy if exists horses_owner_portal_login_read on public.horses;
drop policy if exists "public can view available cc horses" on public.horses;
drop policy if exists instructors_portal_login_read on public.instructors;
drop policy if exists schedule_instructor_portal_read on public.schedule;
drop policy if exists schedule_instructor_portal_update on public.schedule;
drop policy if exists allow_audit_insert on public.audit_logs;
-- Staff with horse health access still need the horse list.
drop policy if exists cce_horses_select_health on public.horses;
create policy cce_horses_select_health on public.horses
  for select to authenticated using (public.cce_has_permission('horse_health.view'));
revoke all on public.horses, public.instructors, public.schedule, public.audit_logs from anon;
commit;

-- Verify (should return 0 rows):
-- select tablename, policyname from pg_policies
--  where schemaname='public' and tablename in ('horses','instructors','schedule','audit_logs')
--    and roles::text like '%anon%';

-- Restores the pre-2026-12-02 policies exactly (re-opens the exposure; use only in an emergency).
begin;
drop policy if exists cce_horses_select_health on public.horses;
grant select on public.horses, public.instructors to anon;
grant select, update on public.schedule to anon;
grant all on public.audit_logs to anon;
create policy horses_owner_portal_login_read on public.horses for select to anon, authenticated using (true);
create policy "public can view available cc horses" on public.horses for select to anon using (owner = 'CC' and status = 'Available');
create policy instructors_portal_login_read on public.instructors for select to anon, authenticated using (true);
create policy schedule_instructor_portal_read on public.schedule for select to anon, authenticated using (true);
create policy schedule_instructor_portal_update on public.schedule for update to anon, authenticated using (true) with check (true);
create policy allow_audit_insert on public.audit_logs for insert to anon, authenticated with check (true);
commit;

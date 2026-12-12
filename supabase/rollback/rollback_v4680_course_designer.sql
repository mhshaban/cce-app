-- Rollback v4.68.0 course designer role. Course plans stay as they are.
-- Move any user on the course_designer role to another role first.
begin;
drop function if exists public.cce_save_course_plan(bigint,jsonb);
delete from public.user_permissions where permission_code='show_office.course.design';
delete from public.role_permissions where permission_code='show_office.course.design'
   or role_id in (select id from public.app_roles where code='course_designer');
delete from public.app_roles r where r.code='course_designer'
  and not exists (select 1 from public.profiles p where p.role_id=r.id);
delete from public.app_permissions where code='show_office.course.design';
commit;

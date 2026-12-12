-- v4.68.0: expect role course_designer with exactly 2 permissions and the save RPC.
select r.code, string_agg(rp.permission_code, ', ' order by rp.permission_code) as permissions
from public.app_roles r join public.role_permissions rp on rp.role_id=r.id and rp.allowed
where r.code='course_designer' group by r.code;
select proname, prosecdef from pg_proc where proname='cce_save_course_plan';

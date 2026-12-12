-- v4.68.0 Show Office: "Course Designer" role.
--
-- A course designer only designs, edits and views class courses. They see
-- the Show Office > Classes list (read only) and open the course designer
-- for any class; nothing else in the app.
--
-- 1. New permission show_office.course.design (Design and edit class courses).
-- 2. New role course_designer (مصمم المسار) with: show_office.classes.view
--    + show_office.course.design. Super Admin gets everything already;
--    Manager also gets show_office.course.design.
-- 3. RPC cce_save_course_plan(class_id, plan): updates ONLY course_plan, for
--    accounts with show_office.course.design or show_office.classes.update.
--    The course designer has no direct UPDATE right on show_office_classes,
--    so they cannot change a class's name, height, fees or scoring.

begin;

insert into public.app_permissions(code,category,name_en,name_ar,description)
values ('show_office.course.design','Show Office','Design and edit class courses','تصميم وتعديل مسار الأشواط',
        'Open the course designer for a class, move/rotate fences and save the course plan. Does not allow editing the class itself.')
on conflict (code) do nothing;

insert into public.app_roles(code,name_en,name_ar,description,is_system)
select 'course_designer','Course Designer','مصمم المسار',
       'Designs, edits and views class courses in Show Office only.',false
where not exists (select 1 from public.app_roles where code='course_designer');

insert into public.role_permissions(role_id,permission_code,allowed)
select r.id,p.code,true
from public.app_roles r
cross join (values ('show_office.classes.view'),('show_office.course.design')) p(code)
where r.code='course_designer'
  and not exists (select 1 from public.role_permissions x where x.role_id=r.id and x.permission_code=p.code);

insert into public.role_permissions(role_id,permission_code,allowed)
select r.id,'show_office.course.design',true
from public.app_roles r
where r.code in ('super_admin','manager')
  and not exists (select 1 from public.role_permissions x where x.role_id=r.id and x.permission_code='show_office.course.design');

create or replace function public.cce_save_course_plan(p_class_id bigint, p_plan jsonb)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  v_row public.show_office_classes;
begin
  if not (public.cce_has_permission('show_office.course.design')
          or public.cce_has_permission('show_office.classes.update')) then
    raise exception 'Permission denied: course design permission is required' using errcode='42501';
  end if;
  if p_plan is not null and jsonb_typeof(p_plan)<>'object' then
    raise exception 'Course plan must be an object' using errcode='22023';
  end if;
  update public.show_office_classes
     set course_plan=p_plan
   where id=p_class_id
  returning * into v_row;
  if v_row.id is null then
    raise exception 'Class not found' using errcode='P0002';
  end if;
  return to_jsonb(v_row);
end;
$$;

revoke all on function public.cce_save_course_plan(bigint,jsonb) from public,anon;
grant execute on function public.cce_save_course_plan(bigint,jsonb) to authenticated;

commit;

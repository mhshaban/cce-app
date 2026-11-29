-- v4.45.0 Show Office: course plan per class + deletable unscored entries.
--
-- 1. show_office_classes.course_plan (jsonb, nullable): the course designed
--    in the app (arena size, speed, length, fence list with type, height,
--    spread, distance and position/angle on the arena, start/finish and the
--    jump-off fences). Printed on the Course Plan sheet. Saved through the
--    normal class update policy (show_office.classes.update).
--
-- 2. Fence marks (show_office_entry_fences) are draft taps from the Judge
--    Panel. They blocked deleting an entry (ON DELETE RESTRICT) even when no
--    score was ever confirmed. They now cascade with the entry. A confirmed
--    score (show_office_entry_rounds) still blocks the delete, so scored
--    entries stay protected until their score is reset.

alter table public.show_office_classes
  add column if not exists course_plan jsonb;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid='public.show_office_classes'::regclass
      and conname='show_office_classes_course_plan_check'
  ) then
    alter table public.show_office_classes
      add constraint show_office_classes_course_plan_check
      check (course_plan is null or (jsonb_typeof(course_plan)='object' and pg_column_size(course_plan)<=200000));
  end if;
end $$;

comment on column public.show_office_classes.course_plan is
  'Course designed in the app for this class (arena, speed, length, fences with type/height/spread/distance/position/angle, start/finish, jump-off). Printed on the Course Plan sheet.';

alter table public.show_office_entry_fences
  drop constraint if exists show_office_entry_fences_entry_id_fkey;
alter table public.show_office_entry_fences
  add constraint show_office_entry_fences_entry_id_fkey
  foreign key (entry_id) references public.show_office_entries(id) on delete cascade;

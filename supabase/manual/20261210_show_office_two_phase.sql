-- v4.62.0 Two Phase classes.
-- phase_one_fences = number of fences in phase 1 (fences 1..N); fences N+1..fence_count are phase 2.
-- A two-phase class reuses the jump-off round machinery for phase 2 (jump_off is forced true),
-- so ranking (phase-2 riders first, by phase-2 faults then time) needs no function change.
alter table public.show_office_classes add column if not exists phase_one_fences smallint;
alter table public.show_office_classes drop constraint if exists show_office_classes_phase_one_fences_check;
alter table public.show_office_classes add constraint show_office_classes_phase_one_fences_check
  check (phase_one_fences is null or (
    phase_one_fences > 0 and fence_count is not null and phase_one_fences < fence_count
    and jump_off and scoring_format = 'table_a'));

-- Rollback:
-- alter table public.show_office_classes drop constraint if exists show_office_classes_phase_one_fences_check;
-- alter table public.show_office_classes drop column if exists phase_one_fences;

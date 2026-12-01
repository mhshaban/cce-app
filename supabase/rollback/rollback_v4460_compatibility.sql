-- Compatibility rollback for v4.46.0 (monthly recurring expenses).
-- Unschedules the cron job and drops the function and its settings table.
-- Expense rows already created stay as they are.

begin;

do $$
begin
  if exists (select 1 from pg_extension where extname='pg_cron') then
    if exists (select 1 from cron.job where jobname='cce-monthly-recurring-expenses') then
      perform cron.unschedule('cce-monthly-recurring-expenses');
    end if;
  end if;
end $$;

drop function if exists public.cce_create_monthly_recurring_expenses();
drop table if exists public.recurring_expenses;

commit;

-- CCE StableOS v4.46.0 — Monthly recurring expenses verification
-- Expected: function_exists=true, active_items>=1, and
-- missing_this_month=0 once the job has run (or after
-- select public.cce_create_monthly_recurring_expenses();).

select
  to_regprocedure('public.cce_create_monthly_recurring_expenses()') is not null as function_exists,
  (select count(*) from public.recurring_expenses where active) as active_items,
  (select count(*) from public.recurring_expenses r where r.active and not exists (
    select 1 from public.expenses e
    where e.category=r.category and trim(e.supplier)=trim(r.supplier)
      and to_char(coalesce(e.due_date,e.date),'YYYY-MM')=to_char(timezone('Asia/Bahrain',now()),'YYYY-MM')
  )) as missing_this_month;

-- CCE StableOS v4.46.0 — Monthly pending salaries in Expenses
-- Income already gets a Pending livery row for every boarded horse at the
-- start of each month (v4.19.0 / v4.33.0). Expenses now do the same for
-- fixed monthly costs: each active row in public.recurring_expenses
-- (first use: staff salaries) becomes a Pending expense due on the 1st of
-- the month, created daily by pg_cron and idempotent per month, so staff
-- only have to mark it Paid (or part paid) when the money goes out.
-- Salary advances already recorded as their own Paid expense (notes
-- containing "advance" and the employee's name, after that employee's last
-- salary row) are taken off, so the Pending row is the balance still owed
-- and the month's total stays the real salary.
-- Safe to re-run.

begin;

do $$
begin
  if to_regclass('public.expenses') is null then
    raise exception 'Core expenses table must exist before scheduling monthly expenses';
  end if;
end $$;

do $$
begin
  create extension if not exists pg_cron with schema extensions;
exception when others then
  raise notice 'pg_cron extension unavailable in this environment — cce_create_monthly_recurring_expenses() will be created but not scheduled here.';
end $$;

-- Fixed monthly expenses to raise as Pending at the start of each month.
create table if not exists public.recurring_expenses(
  id bigserial primary key,
  category text not null,
  supplier text not null,
  amount_bd numeric(12,3) not null check (amount_bd>0),
  active boolean not null default true,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (category,supplier)
);

-- Managed by the owner through SQL for now; no client role reads or writes it.
alter table public.recurring_expenses enable row level security;
revoke all on table public.recurring_expenses from public,anon,authenticated;
revoke all on sequence public.recurring_expenses_id_seq from public,anon,authenticated;

-- Rows (staff and amounts) are entered directly in the live database,
-- not kept in the repository.

-- System-only: invoked by pg_cron, never by client roles.
create or replace function public.cce_create_monthly_recurring_expenses()
returns integer
language plpgsql
security definer
set search_path=public,pg_temp
as $$
declare
  v_month text:=to_char(timezone('Asia/Bahrain',now()),'YYYY-MM');
  v_due_date date:=(v_month||'-01')::date;
  v_created integer:=0;
  v_item record;
  v_advance numeric(12,3);
  v_amount numeric(12,3);
begin
  for v_item in
    select category,trim(supplier) as supplier,amount_bd,notes
    from public.recurring_expenses
    where active
    order by id
  loop
    -- Skip if this month's row was already raised (automatically or by hand).
    if exists (
      select 1 from public.expenses e
      where e.category=v_item.category
        and trim(e.supplier)=v_item.supplier
        and to_char(coalesce(e.due_date,e.date),'YYYY-MM')=v_month
        and coalesce(e.notes,'') not ilike '%advance%'
    ) then
      continue;
    end if;
    -- Advances paid since this person's last (non-advance) row in the category.
    select coalesce(sum(a.amount_bd),0) into v_advance
    from public.expenses a
    where a.category=v_item.category
      and a.notes ilike '%advance%'
      and (trim(a.supplier)=v_item.supplier or a.notes ilike '%'||v_item.supplier||'%')
      and a.date>coalesce((
        select max(s.date) from public.expenses s
        where s.category=v_item.category
          and coalesce(s.notes,'') not ilike '%advance%'
          and (trim(s.supplier)=v_item.supplier or s.notes ilike '%'||v_item.supplier||'%')
      ),'-infinity'::date);
    v_amount:=v_item.amount_bd-v_advance;
    if v_amount<=0 then
      continue;
    end if;
    insert into public.expenses(date,due_date,category,supplier,qty,amount_bd,paid_bd,notes,status)
    values(
      v_due_date,v_due_date,v_item.category,v_item.supplier,1,v_amount,0,
      'Automatic monthly '||lower(v_item.category)||' — '||v_item.supplier||' '||v_month
        ||case when v_advance>0 then ' ('||trim(to_char(v_item.amount_bd,'FM999990.###'))||' − '
          ||trim(to_char(v_advance,'FM999990.###'))||' advance)' else '' end,
      'Pending'
    );
    v_created:=v_created+1;
  end loop;
  return v_created;
end;
$$;

revoke all on function public.cce_create_monthly_recurring_expenses() from public,anon,authenticated;

do $$
begin
  if exists (select 1 from pg_extension where extname='pg_cron') then
    if exists (select 1 from cron.job where jobname='cce-monthly-recurring-expenses') then
      perform cron.unschedule('cce-monthly-recurring-expenses');
    end if;
    perform cron.schedule(
      'cce-monthly-recurring-expenses',
      '5 3 * * *',
      $sched$select public.cce_create_monthly_recurring_expenses();$sched$
    );
  else
    raise notice 'pg_cron not installed — cce_create_monthly_recurring_expenses() exists but is not scheduled.';
  end if;
end $$;

comment on table public.recurring_expenses is
  'Fixed monthly expenses (salaries etc.) raised as a Pending expense on the 1st of each month by cce_create_monthly_recurring_expenses().';
comment on function public.cce_create_monthly_recurring_expenses() is
  'System-only: creates this month''s Pending expense for each active recurring_expenses row, unless one already exists for that category and supplier this month. Scheduled daily via pg_cron (job cce-monthly-recurring-expenses).';

commit;

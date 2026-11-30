-- Public Hall of Fame is opt-in and reveals only first name, week, rank and weekly steps.
-- Daily step rows are deleted automatically once they are older than 12 months.

alter table public.profiles
  add column if not exists show_public_hall_of_fame boolean not null default false;

update public.profiles
set show_public_hall_of_fame = false
where show_public_hall_of_fame is distinct from false;

create or replace function public.get_public_hall_of_fame()
returns table (
  week_start date,
  rank bigint,
  first_name text,
  steps bigint
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    wr.week_start,
    wr.rank,
    split_part(coalesce(nullif(btrim(p.display_name), ''), 'Protlys member'), ' ', 1)::text,
    wr.steps
  from public.weekly_results wr
  join public.profiles p on p.id = wr.user_id
  where wr.scope = 'world'
    and p.show_public_hall_of_fame is true
    and wr.week_start = (
      select max(wr2.week_start)
      from public.weekly_results wr2
      where wr2.scope = 'world'
    )
  order by wr.rank asc
  limit 50;
$$;

revoke all on function public.get_public_hall_of_fame() from public, anon, authenticated;
grant execute on function public.get_public_hall_of_fame() to anon;

do $$
declare existing_job bigint;
begin
  for existing_job in
    select jobid from cron.job
    where jobname = 'protlys-delete-daily-steps-12-months'
  loop
    perform cron.unschedule(existing_job);
  end loop;

  perform cron.schedule(
    'protlys-delete-daily-steps-12-months',
    '20 2 * * *',
    $job$delete from public.daily_steps where step_date < (current_date - interval '12 months')::date;$job$
  );
end $$;

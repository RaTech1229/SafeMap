-- ---------- 1. REPORT UPDATES ----------
-- False means an administrator changed the report and the resident hasn't looked yet
alter table public.incident_reports
  add column update_seen boolean not null default true;

-- Same as in 05-admin-reviews.sql, but it also marks the report as having an update
create or replace function public.review_report(p_report_id bigint, p_action text, p_remarks text)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Only admins can review reports.';
  end if;

  if p_action is null or p_action not in ('verified', 'rejected', 'needs_correction', 'resolved') then
    raise exception 'That action is not allowed.';
  end if;

  if p_action in ('rejected', 'needs_correction')
     and char_length(trim(coalesce(p_remarks, ''))) < 3 then
    raise exception 'Please give a reason.';
  end if;

  update public.incident_reports
  set status = p_action, update_seen = false
  where id = p_report_id;
  if not found then
    raise exception 'Report not found.';
  end if;

  insert into public.report_reviews (report_id, admin_id, action, remarks)
  values (p_report_id, auth.uid(), p_action, trim(coalesce(p_remarks, '')));
end;
$$;

create function public.mark_my_updates_seen()
returns void language sql security definer set search_path = ''
as $$
  update public.incident_reports
  set update_seen = true
  where user_id = auth.uid() and not update_seen;
$$;

revoke execute on function public.mark_my_updates_seen() from public, anon;
grant execute on function public.mark_my_updates_seen() to authenticated;

-- ---------- 2. STILL HAPPENING ----------
alter table public.incident_reports
  add column confirm_count integer not null default 0,
  add column last_confirmed_at timestamptz;

grant select (confirm_count, last_confirmed_at) on public.incident_reports to anon;

-- One row per person per report, so nobody is counted twice.
-- Nobody can read this table from the website, so it stays private who confirmed.
create table public.report_confirmations (
  report_id bigint not null references public.incident_reports (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  confirmed_at timestamptz not null default now(),
  primary key (report_id, user_id)
);

alter table public.report_confirmations enable row level security;
revoke all on public.report_confirmations from anon, authenticated;

-- Gives back how many people have confirmed the report
create function public.confirm_report(p_report_id bigint)
returns integer language plpgsql security definer set search_path = ''
as $$
declare
  reporter uuid;
  total integer;
begin
  if auth.uid() is null then
    raise exception 'Please log in first.';
  end if;

  -- Locks the report, so two people confirming at once are both counted
  select user_id into reporter
  from public.incident_reports
  where id = p_report_id
    and status = 'verified'
    and incident_at > now() - interval '14 days'
  for update;

  if not found then
    raise exception 'This report can no longer be confirmed.';
  end if;

  if reporter = auth.uid() then
    raise exception 'You sent this report, so someone else needs to confirm it.';
  end if;

  insert into public.report_confirmations (report_id, user_id)
  values (p_report_id, auth.uid())
  on conflict (report_id, user_id) do update set confirmed_at = now();

  select count(*) into total
  from public.report_confirmations
  where report_id = p_report_id;

  update public.incident_reports
  set confirm_count = total, last_confirmed_at = now()
  where id = p_report_id;

  return total;
end;
$$;

revoke execute on function public.confirm_report(bigint) from public, anon;
grant execute on function public.confirm_report(bigint) to authenticated;

-- ---------- 3. STATISTICS ----------
-- Gives back totals only, never a single report, so everyone can see it
create function public.get_report_stats()
returns json language sql stable security definer set search_path = ''
as $$
  with confirmed as (
    select category, incident_at, (incident_at at time zone 'Asia/Manila') as local_time
    from public.incident_reports
    where status in ('verified', 'resolved')
  ),
  months as (
    select generate_series(
      date_trunc('month', now() at time zone 'Asia/Manila') - interval '5 months',
      date_trunc('month', now() at time zone 'Asia/Manila'),
      interval '1 month'
    ) as month
  )
  select json_build_object(
    'total', (select count(*) from confirmed),
    'last_30_days', (select count(*) from confirmed where incident_at > now() - interval '30 days'),
    'by_category', (
      select coalesce(json_agg(json_build_object('category', c.category, 'total', c.total) order by c.total desc, c.category), '[]')
      from (select category, count(*) as total from confirmed group by category) c
    ),
    'by_month', (
      select json_agg(json_build_object('month', to_char(m.month, 'YYYY-MM'), 'total', (
        select count(*) from confirmed where date_trunc('month', local_time) = m.month
      )) order by m.month)
      from months m
    )
  );
$$;

revoke execute on function public.get_report_stats() from public;
grant execute on function public.get_report_stats() to anon, authenticated;

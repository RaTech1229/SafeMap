create function public.check_new_report()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if new.incident_at > now() + interval '5 minutes' then
    raise exception 'The incident time cannot be in the future.';
  end if;

  if (
    select count(*) from public.incident_reports
    where user_id = new.user_id and created_at > now() - interval '1 hour'
  ) >= 5 then
    raise exception 'You can only submit 5 reports per hour. Please try again later.';
  end if;

  return new;
end;
$$;

create trigger check_report_before_insert
before insert on public.incident_reports
for each row execute function public.check_new_report();

create index incident_reports_user_idx on public.incident_reports (user_id, created_at);
create index incident_reports_status_idx on public.incident_reports (status);
create index report_reviews_report_idx on public.report_reviews (report_id);

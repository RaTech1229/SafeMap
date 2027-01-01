-- Run this while incident_reports is still empty
alter table public.incident_reports
  add column latitude double precision not null check (latitude between -90 and 90),
  add column longitude double precision not null check (longitude between -180 and 180);

grant insert (latitude, longitude) on public.incident_reports to authenticated;

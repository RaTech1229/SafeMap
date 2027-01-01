grant select (id, title, category, description, incident_at, status, latitude, longitude, created_at)
  on public.incident_reports to anon;

create policy "Everyone sees verified reports"
on public.incident_reports for select to anon, authenticated
using (status = 'verified');

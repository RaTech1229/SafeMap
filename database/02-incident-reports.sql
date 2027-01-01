create table public.incident_reports (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  title text not null check (char_length(title) between 3 and 100),
  category text not null check (category in (
    'flood', 'flash_flood', 'road_accident', 'landslide',
    'fallen_tree', 'fire', 'infrastructure_damage', 'other_emergency'
  )),
  description text not null check (char_length(description) between 3 and 500),
  incident_at timestamptz not null,
  status text not null default 'pending' check (status in (
    'pending', 'needs_correction', 'verified', 'rejected', 'resolved', 'withdrawn'
  )),
  created_at timestamptz not null default now()
);

-- True if the logged-in user is an admin
create function public.is_admin()
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.profiles where id = auth.uid() and role = 'admin'
  );
$$;
grant execute on function public.is_admin() to authenticated;

-- Permissions
alter table public.incident_reports enable row level security;
revoke all on public.incident_reports from anon, authenticated;
grant select on public.incident_reports to authenticated;
grant insert (title, category, description, incident_at)
  on public.incident_reports to authenticated;

create policy "Users see their own reports, admins see all"
on public.incident_reports for select to authenticated
using (user_id = auth.uid() or public.is_admin());

create policy "Users can submit their own reports"
on public.incident_reports for insert to authenticated
with check (user_id = auth.uid());

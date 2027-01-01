insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('report-photos', 'report-photos', false, 5242880, array['image/jpeg']);

-- The path must start with the reporter's own user ID
alter table public.incident_reports
  add column photo_path text,
  add constraint photo_belongs_to_user
    check (photo_path is null or photo_path like user_id::text || '/%');

grant insert (photo_path) on public.incident_reports to authenticated;
grant select (photo_path) on public.incident_reports to anon;

create policy "Users upload photos to their own folder"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'report-photos'
  and (storage.foldername(name))[1] = auth.uid()::text
);

create policy "Users see their own photos, admins see all"
on storage.objects for select to authenticated
using (
  bucket_id = 'report-photos'
  and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin())
);

create policy "Everyone sees photos of verified reports"
on storage.objects for select to anon, authenticated
using (
  bucket_id = 'report-photos'
  and exists (
    select 1 from public.incident_reports r
    where r.photo_path = storage.objects.name and r.status = 'verified'
  )
);

create policy "Users delete their own unused photos"
on storage.objects for delete to authenticated
using (
  bucket_id = 'report-photos'
  and (storage.foldername(name))[1] = auth.uid()::text
  and not exists (
    select 1 from public.incident_reports r
    where r.photo_path = storage.objects.name
  )
);

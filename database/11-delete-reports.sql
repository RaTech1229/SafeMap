-- Lets administrators delete a report forever. Its reviews are deleted with it.
-- Gives back the photo's path, so the website can delete the photo too.
create function public.delete_report(p_report_id bigint)
returns text language plpgsql security definer set search_path = ''
as $$
declare
  deleted_photo text;
begin
  if not public.is_admin() then
    raise exception 'Only admins can delete reports.';
  end if;

  delete from public.incident_reports
  where id = p_report_id
  returning photo_path into deleted_photo;

  if not found then
    raise exception 'Report not found.';
  end if;

  return deleted_photo;
end;
$$;

revoke execute on function public.delete_report(bigint) from public, anon;
grant execute on function public.delete_report(bigint) to authenticated;

-- A photo can only be deleted after its report is gone
create policy "Admins delete photos that no report uses"
on storage.objects for delete to authenticated
using (
  bucket_id = 'report-photos'
  and public.is_admin()
  and not exists (
    select 1 from public.incident_reports r
    where r.photo_path = storage.objects.name
  )
);

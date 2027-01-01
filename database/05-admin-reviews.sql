create table public.report_reviews (
  id bigint generated always as identity primary key,
  report_id bigint not null references public.incident_reports (id) on delete cascade,
  admin_id uuid references public.profiles (id) on delete set null,
  action text not null,
  remarks text not null default '' check (char_length(remarks) <= 500),
  reviewed_at timestamptz not null default now()
);

alter table public.report_reviews enable row level security;
revoke all on public.report_reviews from anon, authenticated;
grant select (id, report_id, action, remarks, reviewed_at)
  on public.report_reviews to authenticated;

create policy "Admins see all reviews, users see reviews of their reports"
on public.report_reviews for select to authenticated
using (
  public.is_admin()
  or exists (
    select 1 from public.incident_reports r
    where r.id = report_id and r.user_id = auth.uid()
  )
);

create function public.review_report(p_report_id bigint, p_action text, p_remarks text)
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

  update public.incident_reports set status = p_action where id = p_report_id;
  if not found then
    raise exception 'Report not found.';
  end if;

  insert into public.report_reviews (report_id, admin_id, action, remarks)
  values (p_report_id, auth.uid(), p_action, trim(coalesce(p_remarks, '')));
end;
$$;

revoke execute on function public.review_report(bigint, text, text) from public, anon;
grant execute on function public.review_report(bigint, text, text) to authenticated;

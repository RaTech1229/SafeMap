create function public.edit_my_report(
  p_report_id bigint, p_title text, p_category text, p_description text
)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  update public.incident_reports
  set title = p_title,
      category = p_category,
      description = p_description,
      status = 'pending'
  where id = p_report_id
    and user_id = auth.uid()
    and status in ('pending', 'needs_correction');

  if not found then
    raise exception 'This report can no longer be edited.';
  end if;
end;
$$;

create function public.withdraw_my_report(p_report_id bigint)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  update public.incident_reports
  set status = 'withdrawn'
  where id = p_report_id
    and user_id = auth.uid()
    and status in ('pending', 'needs_correction');

  if not found then
    raise exception 'This report can no longer be withdrawn.';
  end if;
end;
$$;

revoke execute on function public.edit_my_report(bigint, text, text, text) from public, anon;
revoke execute on function public.withdraw_my_report(bigint) from public, anon;
grant execute on function public.edit_my_report(bigint, text, text, text) to authenticated;
grant execute on function public.withdraw_my_report(bigint) to authenticated;

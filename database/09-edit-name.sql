grant update (full_name) on public.profiles to authenticated;

create policy "Users update their own name"
on public.profiles for update to authenticated
using (id = auth.uid())
with check (id = auth.uid() and char_length(trim(full_name)) between 2 and 100);

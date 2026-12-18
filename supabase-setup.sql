-- Run this in Supabase Dashboard -> SQL Editor to fix the profiles RLS recursion (error 42P17).

create or replace function public.current_user_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid() limit 1;
$$;

grant execute on function public.current_user_role() to authenticated;

drop policy if exists "Read own profile or admin reads all" on public.profiles;
create policy "Read own profile or admin reads all" on public.profiles
  for select to authenticated
  using (
    id = auth.uid()
    or (auth.jwt() ->> 'email') = 'admin@bakelab.com'
    or public.current_user_role() = 'admin'
  );

drop policy if exists "Update own profile or admin updates all" on public.profiles;
create policy "Update own profile or admin updates all" on public.profiles
  for update to authenticated
  using (
    id = auth.uid()
    or (auth.jwt() ->> 'email') = 'admin@bakelab.com'
    or public.current_user_role() = 'admin'
  );

drop policy if exists "Admin can delete profiles" on public.profiles;
create policy "Admin can delete profiles" on public.profiles
  for delete to authenticated
  using (
    (auth.jwt() ->> 'email') = 'admin@bakelab.com'
    or public.current_user_role() = 'admin'
  );

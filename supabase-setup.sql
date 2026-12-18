-- Run this in Supabase Dashboard -> SQL Editor to:
-- 1) Permanently transfer Admin access to jayavardhankonathala@gmail.com
-- 2) Remove the legacy admin@bakelab.com account & revoke any old admin roles
-- 3) Install claim_permanent_admin() + trigger & update RLS policies

-- Remove old admin@bakelab.com user and demote any other non-permanent admins
do $$
declare
  old_admin_id uuid;
  perm_admin_id uuid;
  perm_admin_name text;
begin
  select id into old_admin_id
  from auth.users
  where lower(email) = 'admin@bakelab.com'
  limit 1;

  if old_admin_id is not null then
    delete from public.profiles where id = old_admin_id;
    delete from auth.users where id = old_admin_id;
  end if;

  -- Demote any lingering admin profiles except jayavardhankonathala@gmail.com
  update public.profiles p
  set role = 'user'
  where p.role = 'admin'
    and not exists (
      select 1 from auth.users u
      where u.id = p.id
        and lower(u.email) = 'jayavardhankonathala@gmail.com'
    );

  -- Promote jayavardhankonathala@gmail.com immediately if already signed in once
  select id, coalesce(raw_user_meta_data ->> 'full_name', raw_user_meta_data ->> 'name', 'Jayavardhan (Admin)')
  into perm_admin_id, perm_admin_name
  from auth.users
  where lower(email) = 'jayavardhankonathala@gmail.com'
  limit 1;

  if perm_admin_id is not null then
    insert into public.profiles (id, full_name, phone, role)
    values (perm_admin_id, perm_admin_name, '', 'admin')
    on conflict (id) do update set role = 'admin';
  end if;
end $$;

-- Current user role helper (grants permanent admin immediately for jayavardhankonathala@gmail.com)
create or replace function public.current_user_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select case
    when lower(coalesce(auth.jwt() ->> 'email', '')) = 'jayavardhankonathala@gmail.com' then 'admin'
    when lower(coalesce(auth.jwt() ->> 'email', '')) = 'admin@bakelab.com' then 'user'
    else coalesce((select role from public.profiles where id = auth.uid() limit 1), 'user')
  end;
$$;

grant execute on function public.current_user_role() to authenticated;

-- Idempotent RPC called on Google sign-in by jayavardhankonathala@gmail.com
create or replace function public.claim_permanent_admin()
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  caller_email text := lower(coalesce(auth.jwt() ->> 'email', ''));
  caller_id uuid := auth.uid();
  caller_name text;
begin
  if caller_id is null or caller_email <> 'jayavardhankonathala@gmail.com' then
    return;
  end if;

  -- Remove legacy admin@bakelab.com if still present
  delete from public.profiles
  where id in (select id from auth.users where lower(email) = 'admin@bakelab.com');
  delete from auth.users where lower(email) = 'admin@bakelab.com';

  -- Demote any other admin rows so only jayavardhankonathala@gmail.com stays admin
  update public.profiles
  set role = 'user'
  where role = 'admin' and id <> caller_id;

  select coalesce(raw_user_meta_data ->> 'full_name', raw_user_meta_data ->> 'name', 'Jayavardhan (Admin)')
  into caller_name
  from auth.users
  where id = caller_id;

  insert into public.profiles (id, full_name, phone, role)
  values (caller_id, coalesce(caller_name, 'Jayavardhan (Admin)'), '', 'admin')
  on conflict (id) do update set role = 'admin';
end;
$$;

grant execute on function public.claim_permanent_admin() to authenticated;

-- Auto-claim Admin on first Google sign-up for jayavardhankonathala@gmail.com
create or replace function public.handle_permanent_admin()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if lower(coalesce(new.email, '')) = 'jayavardhankonathala@gmail.com' then
    update public.profiles set role = 'user' where role = 'admin' and id <> new.id;
    insert into public.profiles (id, full_name, phone, role)
    values (
      new.id,
      coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', 'Jayavardhan (Admin)'),
      '',
      'admin'
    )
    on conflict (id) do update set role = 'admin';
  end if;
  return new;
end;
$$;

drop trigger if exists on_auth_user_permanent_admin on auth.users;
create trigger on_auth_user_permanent_admin
  after insert on auth.users
  for each row execute function public.handle_permanent_admin();

-- Updated non-recursive RLS policies on public.profiles
drop policy if exists "Read own profile or admin reads all" on public.profiles;
create policy "Read own profile or admin reads all" on public.profiles
  for select to authenticated
  using (
    id = auth.uid()
    or lower(coalesce(auth.jwt() ->> 'email', '')) = 'jayavardhankonathala@gmail.com'
    or public.current_user_role() = 'admin'
  );

drop policy if exists "Update own profile or admin updates all" on public.profiles;
create policy "Update own profile or admin updates all" on public.profiles
  for update to authenticated
  using (
    id = auth.uid()
    or lower(coalesce(auth.jwt() ->> 'email', '')) = 'jayavardhankonathala@gmail.com'
    or public.current_user_role() = 'admin'
  );

drop policy if exists "Admin can delete profiles" on public.profiles;
create policy "Admin can delete profiles" on public.profiles
  for delete to authenticated
  using (
    lower(coalesce(auth.jwt() ->> 'email', '')) = 'jayavardhankonathala@gmail.com'
    or public.current_user_role() = 'admin'
  );

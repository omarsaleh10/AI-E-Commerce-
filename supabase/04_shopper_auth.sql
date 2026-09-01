-- Shopper accounts: profiles + per-user carts.
-- Run after 01_schema.sql. Catalogue RLS is unchanged (public read).
--
-- Authorization uses auth.uid() only. Provider metadata is copied onto
-- profiles for display; it is never consulted by policies.

-- 1. Profile row, one per Auth user. Display fields only.
create table if not exists public.profiles (
  user_id      uuid primary key references auth.users (id) on delete cascade,
  email        text,
  display_name text,
  avatar_url   text,
  created_at   timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
  on public.profiles
  for select
  to authenticated
  using ( (select auth.uid()) = user_id );

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles
  for update
  to authenticated
  using ( (select auth.uid()) = user_id )
  with check ( (select auth.uid()) = user_id );

grant select on public.profiles to authenticated;
grant insert on public.profiles to authenticated;
grant update (display_name, avatar_url) on public.profiles to authenticated;

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles
  for insert
  to authenticated
  with check ( (select auth.uid()) = user_id );

-- 2. Seed a profile when Auth creates a user. SECURITY DEFINER is required
--    because the insert runs during signup, before the JWT exists. EXECUTE
--    is revoked from PUBLIC so this is not a callable API.
create or replace function public.handle_new_shopper()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (user_id, email, display_name, avatar_url)
  values (
    new.id,
    new.email,
    nullif(
      coalesce(
        new.raw_user_meta_data ->> 'full_name',
        new.raw_user_meta_data ->> 'name',
        new.raw_user_meta_data ->> 'user_name',
        new.raw_user_meta_data ->> 'preferred_username',
        pg_catalog.split_part(coalesce(new.email, ''), '@', 1)
      ),
      ''
    ),
    coalesce(
      new.raw_user_meta_data ->> 'avatar_url',
      new.raw_user_meta_data ->> 'picture'
    )
  )
  on conflict (user_id) do nothing;

  return new;
end;
$$;

revoke all on function public.handle_new_shopper() from public, anon, authenticated;

drop trigger if exists on_auth_user_created_shopper on auth.users;
create trigger on_auth_user_created_shopper
  after insert on auth.users
  for each row
  execute function public.handle_new_shopper();

-- 3. Signed-in cart. Guest carts stay in the browser (localStorage).
create table if not exists public.cart_items (
  id         bigint generated always as identity primary key,
  user_id    uuid not null references auth.users (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete cascade,
  quantity   int not null check (quantity between 1 and 99),
  unique (user_id, product_id)
);

create index if not exists cart_items_user_id_idx on public.cart_items (user_id);

alter table public.cart_items enable row level security;

drop policy if exists "cart_items_select_own" on public.cart_items;
create policy "cart_items_select_own"
  on public.cart_items
  for select
  to authenticated
  using ( (select auth.uid()) = user_id );

drop policy if exists "cart_items_insert_own" on public.cart_items;
create policy "cart_items_insert_own"
  on public.cart_items
  for insert
  to authenticated
  with check ( (select auth.uid()) = user_id );

drop policy if exists "cart_items_update_own" on public.cart_items;
create policy "cart_items_update_own"
  on public.cart_items
  for update
  to authenticated
  using ( (select auth.uid()) = user_id )
  with check ( (select auth.uid()) = user_id );

drop policy if exists "cart_items_delete_own" on public.cart_items;
create policy "cart_items_delete_own"
  on public.cart_items
  for delete
  to authenticated
  using ( (select auth.uid()) = user_id );

grant select, insert, update, delete on public.cart_items to authenticated;
grant usage, select on sequence public.cart_items_id_seq to authenticated;

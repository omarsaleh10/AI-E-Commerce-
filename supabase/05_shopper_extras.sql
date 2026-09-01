-- Wishlist, saved searches, and a size on signed-in cart lines.
-- Run after 04_shopper_auth.sql. Authorization is auth.uid() only.

-- 1. Cart lines are unique per product + size (XS vs M are separate rows).
alter table public.cart_items
  add column if not exists size text not null default 'One size';

alter table public.cart_items
  drop constraint if exists cart_items_user_id_product_id_key;

alter table public.cart_items
  drop constraint if exists cart_items_size_check;

alter table public.cart_items
  add constraint cart_items_size_check check (char_length(size) between 1 and 24);

create unique index if not exists cart_items_user_id_product_id_size_key
  on public.cart_items (user_id, product_id, size);

-- 2. Wishlist. Guest lists stay in the browser (localStorage).
create table if not exists public.wishlist_items (
  id         bigint generated always as identity primary key,
  user_id    uuid not null references auth.users (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, product_id)
);

create index if not exists wishlist_items_user_id_idx on public.wishlist_items (user_id);

alter table public.wishlist_items enable row level security;

drop policy if exists "wishlist_items_select_own" on public.wishlist_items;
create policy "wishlist_items_select_own"
  on public.wishlist_items
  for select
  to authenticated
  using ( (select auth.uid()) = user_id );

drop policy if exists "wishlist_items_insert_own" on public.wishlist_items;
create policy "wishlist_items_insert_own"
  on public.wishlist_items
  for insert
  to authenticated
  with check ( (select auth.uid()) = user_id );

drop policy if exists "wishlist_items_delete_own" on public.wishlist_items;
create policy "wishlist_items_delete_own"
  on public.wishlist_items
  for delete
  to authenticated
  using ( (select auth.uid()) = user_id );

grant select, insert, delete on public.wishlist_items to authenticated;
grant usage, select on sequence public.wishlist_items_id_seq to authenticated;

-- 3. Recent shop + assistant queries. Unique per user/query; newest wins.
create table if not exists public.saved_searches (
  id         bigint generated always as identity primary key,
  user_id    uuid not null references auth.users (id) on delete cascade,
  query      text not null check (char_length(query) between 2 and 160),
  source     text not null check (source in ('shop', 'assistant')),
  created_at timestamptz not null default now(),
  unique (user_id, query)
);

create index if not exists saved_searches_user_created_idx
  on public.saved_searches (user_id, created_at desc);

alter table public.saved_searches enable row level security;

drop policy if exists "saved_searches_select_own" on public.saved_searches;
create policy "saved_searches_select_own"
  on public.saved_searches
  for select
  to authenticated
  using ( (select auth.uid()) = user_id );

drop policy if exists "saved_searches_insert_own" on public.saved_searches;
create policy "saved_searches_insert_own"
  on public.saved_searches
  for insert
  to authenticated
  with check ( (select auth.uid()) = user_id );

drop policy if exists "saved_searches_update_own" on public.saved_searches;
create policy "saved_searches_update_own"
  on public.saved_searches
  for update
  to authenticated
  using ( (select auth.uid()) = user_id )
  with check ( (select auth.uid()) = user_id );

drop policy if exists "saved_searches_delete_own" on public.saved_searches;
create policy "saved_searches_delete_own"
  on public.saved_searches
  for delete
  to authenticated
  using ( (select auth.uid()) = user_id );

grant select, insert, update, delete on public.saved_searches to authenticated;
grant usage, select on sequence public.saved_searches_id_seq to authenticated;

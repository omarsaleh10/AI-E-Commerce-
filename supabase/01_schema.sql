-- Phase 2 - catalogue schema.
-- Run once in the Supabase dashboard: SQL Editor -> New query -> Run.

-- 1. pgvector powers the semantic similarity search over product descriptions.
create extension if not exists vector;

-- 2. Catalogue table.
--    `embedding` is vector(384) because all-MiniLM-L6-v2 emits 384 dimensions.
--    Swapping the embedding model means changing this width and re-seeding.
create table if not exists public.products (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  description text not null,
  price       numeric(10, 2) not null check (price >= 0),
  category    text not null check (
                category in (
                  'jackets', 'tops', 'pants', 'dresses',
                  'footwear', 'accessories', 'gear'
                )
              ),
  color       text not null,
  image_url   text not null,
  embedding   vector(384),
  created_at  timestamptz not null default now()
);

-- 3. Indexes.
--    The seed stores L2-normalised vectors, so cosine is the correct operator
--    class. HNSW needs no training step, unlike ivfflat's `lists` tuning.
create index if not exists products_embedding_idx
  on public.products using hnsw (embedding vector_cosine_ops);

create index if not exists products_category_idx on public.products (category);
create index if not exists products_price_idx on public.products (price);

-- 4. Row level security: the catalogue is world-readable, and writes are
--    reserved for the service role (which bypasses RLS entirely), so no
--    insert/update policy is granted to anon.
alter table public.products enable row level security;

drop policy if exists "Products are publicly readable" on public.products;
create policy "Products are publicly readable"
  on public.products
  for select
  to anon, authenticated
  using (true);

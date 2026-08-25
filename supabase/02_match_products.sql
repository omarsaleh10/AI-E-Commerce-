-- Phase 3 - semantic similarity search.
-- Run after 01_schema.sql: SQL Editor -> New query -> Run.

-- Attribute filters are applied inside the function rather than afterwards so
-- that `match_count` returns the best N rows *that satisfy the constraints*,
-- instead of filtering an already-truncated result set down to nothing.
create or replace function public.match_products(
  query_embedding      vector(384),
  match_count          int     default 8,
  similarity_threshold float   default 0.15,
  filter_category      text    default null,
  filter_color         text    default null,
  min_price            numeric default null,
  max_price            numeric default null
)
returns table (
  id          uuid,
  name        text,
  description text,
  price       numeric,
  category    text,
  color       text,
  image_url   text,
  similarity  float
)
language sql
stable
security invoker
set search_path = public
as $$
  select
    p.id,
    p.name,
    p.description,
    p.price,
    p.category,
    p.color,
    p.image_url,
    -- Vectors are L2-normalised by the embedder, so cosine distance maps
    -- linearly onto a 0..1 similarity score.
    1 - (p.embedding <=> query_embedding) as similarity
  from public.products p
  where p.embedding is not null
    and (filter_category is null or p.category = filter_category)
    and (filter_color is null or lower(p.color) = lower(filter_color))
    and (min_price is null or p.price >= min_price)
    and (max_price is null or p.price <= max_price)
    and 1 - (p.embedding <=> query_embedding) >= similarity_threshold
  -- Ordering by the raw operator (not the derived score) is what lets the
  -- HNSW index serve this query.
  order by p.embedding <=> query_embedding
  limit match_count;
$$;

grant execute on function public.match_products(
  vector(384), int, float, text, text, numeric, numeric
) to anon, authenticated;

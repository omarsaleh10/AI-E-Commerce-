-- Hybrid catalogue search: keyword (tsvector) fused with MiniLM vectors (RRF).
-- Run after 02_match_products.sql. Existing apps: SQL Editor -> Run, then npm run seed
-- so stored embeddings pick up the richer tag text.

alter table public.products
  add column if not exists tags text[] not null default '{}';

-- to_tsvector(text, text) is STABLE; generated columns need IMMUTABLE.
-- Pin the config as regconfig and wrap tag formatting so Postgres accepts it.
create or replace function public.products_search_document(
  name text,
  description text,
  category text,
  color text,
  tags text[]
) returns tsvector
language sql
immutable
parallel safe
set search_path = public
as $$
  select to_tsvector(
    'english'::regconfig,
    coalesce(name, '') || ' ' ||
    coalesce(description, '') || ' ' ||
    coalesce(category, '') || ' ' ||
    coalesce(color, '') || ' ' ||
    coalesce(tags::text, '')
  );
$$;

revoke all on function public.products_search_document(text, text, text, text, text[])
  from public;

alter table public.products
  add column if not exists search_vector tsvector
    generated always as (
      public.products_search_document(name, description, category, color, tags)
    ) stored;

create index if not exists products_search_vector_idx
  on public.products using gin (search_vector);

create index if not exists products_tags_idx
  on public.products using gin (tags);

-- New argument list. Drop the cosine-only signature first.
drop function if exists public.match_products(
  vector,
  integer,
  double precision,
  text,
  text,
  numeric,
  numeric
);

create or replace function public.match_products(
  query_embedding      vector(384),
  match_count          int     default 8,
  similarity_threshold float   default 0.15,
  filter_category      text    default null,
  filter_color         text    default null,
  min_price            numeric default null,
  max_price            numeric default null,
  query_text           text    default ''
)
returns table (
  id          uuid,
  name        text,
  description text,
  price       numeric,
  category    text,
  color       text,
  image_url   text,
  tags        text[],
  similarity  float
)
language sql
stable
security invoker
set search_path = public
as $$
  with filtered as (
    select p.*
    from public.products p
    where p.embedding is not null
      and (filter_category is null or p.category = filter_category)
      and (filter_color is null or lower(p.color) = lower(filter_color))
      and (min_price is null or p.price >= min_price)
      and (max_price is null or p.price <= max_price)
  ),
  full_text as (
    select
      f.id,
      row_number() over (
        order by ts_rank_cd(
          f.search_vector,
          websearch_to_tsquery('english', query_text)
        ) desc
      ) as rank_ix
    from filtered f
    where length(trim(coalesce(query_text, ''))) >= 2
      and f.search_vector @@ websearch_to_tsquery('english', query_text)
    order by rank_ix
    limit least(match_count, 30) * 2
  ),
  semantic as (
    select
      f.id,
      row_number() over (order by f.embedding <=> query_embedding) as rank_ix
    from filtered f
    where 1 - (f.embedding <=> query_embedding) >= similarity_threshold
    order by rank_ix
    limit least(match_count, 30) * 2
  )
  select
    p.id,
    p.name,
    p.description,
    p.price,
    p.category,
    p.color,
    p.image_url,
    p.tags,
    1 - (p.embedding <=> query_embedding) as similarity
  from full_text
  full outer join semantic on full_text.id = semantic.id
  join public.products p on p.id = coalesce(full_text.id, semantic.id)
  order by
    coalesce(1.0 / (50 + full_text.rank_ix), 0.0) * 1.1
    + coalesce(1.0 / (50 + semantic.rank_ix), 0.0)
    desc
  limit least(match_count, 30);
$$;

grant execute on function public.match_products(
  vector(384), int, float, text, text, numeric, numeric, text
) to anon, authenticated;

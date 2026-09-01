-- Neighbours from a product's stored embedding — no query-time model.
-- Run after 02_match_products.sql.

create or replace function public.match_related_products(
  source_id uuid,
  match_count int default 4,
  similarity_threshold float default 0.15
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
    1 - (p.embedding <=> s.embedding) as similarity
  from public.products p
  inner join public.products s on s.id = source_id
  where p.id <> source_id
    and p.embedding is not null
    and s.embedding is not null
    and 1 - (p.embedding <=> s.embedding) >= similarity_threshold
  order by p.embedding <=> s.embedding
  limit match_count;
$$;

grant execute on function public.match_related_products(uuid, int, float)
  to anon, authenticated;

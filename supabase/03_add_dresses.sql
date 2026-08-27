-- Widen the category check so existing projects can stock dresses.
-- Run once in the Supabase dashboard: SQL Editor -> New query -> Run.
-- Fresh installs already have this list in 01_schema.sql.

alter table public.products drop constraint if exists products_category_check;

alter table public.products
  add constraint products_category_check
  check (
    category in (
      'jackets', 'tops', 'pants', 'dresses',
      'footwear', 'accessories', 'gear'
    )
  );

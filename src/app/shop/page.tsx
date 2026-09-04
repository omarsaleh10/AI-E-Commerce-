import { type Metadata } from "next";
import Link from "next/link";
import { type SearchParams } from "nuqs/server";

import { ProductGrid } from "@/components/product-grid";
import { RecordShopSearch } from "@/components/search/record-shop-search";
import { SetupNotice } from "@/components/setup-notice";
import { ActiveFilterChips, FilterRail } from "@/components/shop/filter-rail";
import { FilterSheet } from "@/components/shop/filter-sheet";
import { SortSelect } from "@/components/shop/sort-select";
import { CATALOGUE } from "@/lib/catalogue";
import { isSupabaseConfigured } from "@/lib/env";
import { loadShopParams, toProductFilters } from "@/lib/filter-params";
import { hasActiveFilters, sortProducts } from "@/lib/filter-products";
import { CATEGORY_LINKS } from "@/lib/nav";
import { fetchProducts, searchProducts } from "@/lib/products";
import { type Product } from "@/lib/types";

const MIGRATION_STEPS = [
  "In the Supabase dashboard, open SQL Editor and run supabase/01_schema.sql.",
  "Run supabase/02_match_products.sql the same way.",
  "If the table already existed, also run supabase/03_add_dresses.sql.",
  "Run supabase/07_hybrid_search.sql for tagged hybrid search.",
  "Add SUPABASE_SECRET_KEY to .env.local, then run: npm run seed",
] as const;

const SEED_COLORS = CATALOGUE.map((product) => product.color);

/**
 * The seed colours are always offered; colours introduced by `/admin` join them
 * as soon as a product wearing one is on the page, so a new colour is filterable
 * without a redeploy.
 */
function facetColors(products: readonly Product[]): string[] {
  // Set order keeps the seed colours where they have always been and appends
  // any newcomers.
  return [
    ...new Set([...SEED_COLORS, ...products.map((product) => product.color)]),
  ];
}

function titleFor(category: string | null): string {
  if (category === null) return "All";
  return CATEGORY_LINKS.find((link) => link.category === category)?.label ?? "All";
}

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}): Promise<Metadata> {
  const { category, q } = await loadShopParams(searchParams);
  const query = q?.trim() ?? "";
  if (query.length >= 2) {
    return { title: `Results for “${query}”` };
  }
  return { title: titleFor(category) };
}

export default async function ShopPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await loadShopParams(searchParams);
  const filters = toProductFilters(params);
  const query = params.q?.trim() ?? "";
  const hasQuery = query.length >= 2;

  let products: Product[] = [];
  let queryError: string | null = null;

  try {
    products = sortProducts(
      hasQuery
        ? await searchProducts({ query, filters, limit: 20 })
        : await fetchProducts(filters),
      params.sort,
    );
  } catch (error) {
    // A configured-but-unmigrated database is a setup state, not a crash.
    queryError = error instanceof Error ? error.message : String(error);
  }

  const colors = facetColors(products);

  const needsSeed =
    queryError === null &&
    products.length === 0 &&
    !hasQuery &&
    !hasActiveFilters(filters) &&
    isSupabaseConfigured();

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <nav aria-label="Breadcrumb" className="mb-6 text-xs text-muted-foreground">
        <ol className="flex items-center gap-1.5">
          <li>
            <Link href="/" className="transition-colors hover:text-foreground">
              Home
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li className="text-foreground">
            {hasQuery ? `Search` : titleFor(params.category)}
          </li>
        </ol>
      </nav>

      <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1.5">
          <h1 className="font-display text-3xl font-semibold sm:text-4xl">
            {hasQuery ? `Results for “${query}”` : titleFor(params.category)}
          </h1>
          <p className="text-sm text-muted-foreground">
            {products.length === 1
              ? "1 piece"
              : `${String(products.length)} pieces`}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <FilterSheet colors={colors} />
          <SortSelect />
        </div>
      </header>

      <div className="flex gap-10">
        <aside className="hidden w-52 shrink-0 lg:block">
          <div className="sticky top-32">
            <FilterRail colors={colors} />
          </div>
        </aside>

        <div className="min-w-0 flex-1 space-y-5">
          <ActiveFilterChips />

          {hasQuery && <RecordShopSearch query={query} />}

          {queryError !== null ? (
            <SetupNotice
              title="Supabase is connected, but the catalogue table is not ready"
              steps={MIGRATION_STEPS}
              detail={queryError}
            />
          ) : needsSeed ? (
            <SetupNotice
              title="The products table is empty"
              steps={["Add SUPABASE_SECRET_KEY to .env.local", "Run: npm run seed"]}
            />
          ) : (
            <ProductGrid
              products={products}
              priorityCount={4}
              emptyTitle={
                hasQuery ? `No matches for “${query}”` : undefined
              }
              emptyDescription={
                hasQuery
                  ? "Try a looser description, or clear the search and browse by category."
                  : undefined
              }
            />
          )}
        </div>
      </div>
    </div>
  );
}

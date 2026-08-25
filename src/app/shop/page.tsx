import { type Metadata } from "next";
import Link from "next/link";
import { type SearchParams } from "nuqs/server";

import { ProductGrid } from "@/components/product-grid";
import { SetupNotice } from "@/components/setup-notice";
import { ActiveFilterChips, FilterRail } from "@/components/shop/filter-rail";
import { FilterSheet } from "@/components/shop/filter-sheet";
import { SortSelect } from "@/components/shop/sort-select";
import { CATALOGUE } from "@/lib/catalogue";
import { isSupabaseConfigured } from "@/lib/env";
import { loadShopParams, toProductFilters } from "@/lib/filter-params";
import { hasActiveFilters, sortProducts } from "@/lib/filter-products";
import { CATEGORY_LINKS } from "@/lib/nav";
import { fetchProducts } from "@/lib/products";
import { type Product } from "@/lib/types";

const MIGRATION_STEPS = [
  "In the Supabase dashboard, open SQL Editor and run supabase/01_schema.sql.",
  "Run supabase/02_match_products.sql the same way.",
  "Add SUPABASE_SECRET_KEY to .env.local, then run: npm run seed",
] as const;

/** Facets come from the seed source, which is also what the database holds. */
const FACET_COLORS = [...new Set(CATALOGUE.map((product) => product.color))];

function titleFor(category: string | null): string {
  if (category === null) return "All gear";
  return CATEGORY_LINKS.find((link) => link.category === category)?.label ?? "All gear";
}

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}): Promise<Metadata> {
  const { category } = await loadShopParams(searchParams);
  return { title: titleFor(category) };
}

export default async function ShopPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await loadShopParams(searchParams);
  const filters = toProductFilters(params);

  let products: Product[] = [];
  let queryError: string | null = null;

  try {
    products = sortProducts(await fetchProducts(filters), params.sort);
  } catch (error) {
    // A configured-but-unmigrated database is a setup state, not a crash.
    queryError = error instanceof Error ? error.message : String(error);
  }

  const needsSeed =
    queryError === null &&
    products.length === 0 &&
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
          <li className="text-foreground">{titleFor(params.category)}</li>
        </ol>
      </nav>

      <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1.5">
          <h1 className="font-display text-3xl font-semibold sm:text-4xl">
            {titleFor(params.category)}
          </h1>
          <p className="text-sm text-muted-foreground">
            {products.length === 1
              ? "1 piece"
              : `${String(products.length)} pieces`}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <FilterSheet colors={FACET_COLORS} />
          <SortSelect />
        </div>
      </header>

      <div className="flex gap-10">
        <aside className="hidden w-52 shrink-0 lg:block">
          <div className="sticky top-32">
            <FilterRail colors={FACET_COLORS} />
          </div>
        </aside>

        <div className="min-w-0 flex-1 space-y-5">
          <ActiveFilterChips />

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
            <ProductGrid products={products} priorityCount={4} />
          )}
        </div>
      </div>
    </div>
  );
}

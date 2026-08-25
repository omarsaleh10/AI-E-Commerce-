import type { Product, ProductFilters, SortOption } from "@/lib/types";

/**
 * Applies filters client- or server-side against an in-memory catalogue.
 * Phase 6 reuses this so the grid reacts to `update_filters` tool calls
 * without a round trip.
 */
export function filterProducts<T extends Product>(
  products: readonly T[],
  filters: ProductFilters,
): T[] {
  const rank = filters.ids
    ? new Map(filters.ids.map((id, index) => [id, index] as const))
    : null;

  const matched = products.filter((product) => {
    if (rank && !rank.has(product.id)) return false;
    if (filters.category !== null && product.category !== filters.category) {
      return false;
    }
    if (
      filters.color !== null &&
      product.color.toLowerCase() !== filters.color.toLowerCase()
    ) {
      return false;
    }
    if (filters.minPrice !== null && product.price < filters.minPrice) {
      return false;
    }
    if (filters.maxPrice !== null && product.price > filters.maxPrice) {
      return false;
    }
    return true;
  });

  if (!rank) return matched;

  // Keep the relevance order the vector search returned.
  return matched.sort((a, b) => (rank.get(a.id) ?? 0) - (rank.get(b.id) ?? 0));
}

/**
 * "featured" keeps the incoming order, which is the catalogue order for a plain
 * listing and the relevance order when the vector search produced the list.
 */
export function sortProducts<T extends Product>(
  products: readonly T[],
  sort: SortOption,
): T[] {
  const sorted = [...products];

  switch (sort) {
    case "price-asc":
      return sorted.sort((a, b) => a.price - b.price);
    case "price-desc":
      return sorted.sort((a, b) => b.price - a.price);
    case "name":
      return sorted.sort((a, b) => a.name.localeCompare(b.name));
    case "featured":
      return sorted;
  }
}

export function hasActiveFilters(filters: ProductFilters): boolean {
  return (
    filters.category !== null ||
    filters.color !== null ||
    filters.minPrice !== null ||
    filters.maxPrice !== null ||
    filters.ids !== null
  );
}

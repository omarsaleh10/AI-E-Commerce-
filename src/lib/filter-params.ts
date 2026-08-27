import {
  createLoader,
  createSerializer,
  parseAsFloat,
  parseAsString,
  parseAsStringLiteral,
} from "nuqs/server";

import { CATEGORIES, SORT_OPTIONS, type ProductFilters } from "@/lib/types";

/**
 * The filter contract lives in the URL so that a state the assistant produced
 * is shareable, bookmarkable, and survives a reload.
 *
 * Parsers are imported from `nuqs/server` because this module is consumed by
 * both the Server Component that reads `searchParams` and the client
 * components that write them.
 */
export const filterParsers = {
  category: parseAsStringLiteral(CATEGORIES),
  color: parseAsString,
  minPrice: parseAsFloat,
  maxPrice: parseAsFloat,
};

/** Semantic query. Kept out of `ProductFilters` because it is a search, not a facet. */
export const searchParsers = {
  q: parseAsString,
};

/** Sort is presentation, not filtering, so it stays out of `ProductFilters`. */
export const sortParsers = {
  sort: parseAsStringLiteral(SORT_OPTIONS).withDefault("featured"),
};

export const shopParsers = { ...filterParsers, ...sortParsers, ...searchParsers };

export const loadFilterParams = createLoader(filterParsers);
export const loadShopParams = createLoader(shopParsers);

/** Builds `/shop?...` URLs from the same parsers that read them back. */
export const serializeFilters = createSerializer(filterParsers);
export const serializeShop = createSerializer(shopParsers);
/** Navbar search: a fresh `/shop?q=…` without leftover facets or sort. */
export const serializeSearch = createSerializer(searchParsers);

/** `ids` is never URL-synced: it would bloat the address bar with UUIDs. */
export function toProductFilters(params: {
  category: (typeof CATEGORIES)[number] | null;
  color: string | null;
  minPrice: number | null;
  maxPrice: number | null;
}): ProductFilters {
  return {
    category: params.category,
    color: params.color,
    minPrice: params.minPrice,
    maxPrice: params.maxPrice,
    ids: null,
  };
}

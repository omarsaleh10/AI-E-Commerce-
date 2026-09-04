import { z } from "zod";

/**
 * Shapes mirror the Postgres columns (snake_case) so rows returned by Supabase
 * and by the `match_products` RPC validate without an intermediate mapping
 * layer that would have to be kept in sync by hand.
 */

export const CATEGORIES = [
  "jackets",
  "tops",
  "pants",
  "dresses",
  "footwear",
  "accessories",
  "gear",
] as const;

export const categorySchema = z.enum(CATEGORIES);
export type Category = z.infer<typeof categorySchema>;

/** Product art is served from /public, so root-relative paths are valid too. */
const imageSrcSchema = z
  .string()
  .min(1)
  .refine(
    (value) => value.startsWith("/") || z.url().safeParse(value).success,
    "must be an absolute URL or a root-relative path",
  );

export const productSchema = z.object({
  id: z.uuid(),
  name: z.string().min(1),
  description: z.string().min(1),
  price: z.number().nonnegative(),
  category: categorySchema,
  color: z.string().min(1),
  image_url: imageSrcSchema,
  tags: z.array(z.string().min(1).max(32)).max(24).default([]),
});
export type Product = z.infer<typeof productSchema>;

/** A product plus its cosine similarity, as returned by `match_products`. */
export const scoredProductSchema = productSchema.extend({
  similarity: z.number(),
});
export type ScoredProduct = z.infer<typeof scoredProductSchema>;

/**
 * The single filter contract shared by the grid, the URL search params, and the
 * `update_filters` tool the model calls.
 */
export const SORT_OPTIONS = [
  "featured",
  "price-asc",
  "price-desc",
  "name",
] as const;

export type SortOption = (typeof SORT_OPTIONS)[number];

export const productFiltersSchema = z.object({
  category: categorySchema.nullable().default(null),
  color: z.string().min(1).nullable().default(null),
  minPrice: z.number().nonnegative().nullable().default(null),
  maxPrice: z.number().nonnegative().nullable().default(null),
  /** Ids from a semantic search, which take precedence over attribute filters. */
  ids: z.array(z.uuid()).nullable().default(null),
});
export type ProductFilters = z.infer<typeof productFiltersSchema>;

export const EMPTY_FILTERS: ProductFilters = {
  category: null,
  color: null,
  minPrice: null,
  maxPrice: null,
  ids: null,
};

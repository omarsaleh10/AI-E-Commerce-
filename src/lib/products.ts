import "server-only";

import { CATALOGUE, toEmbeddingText } from "@/lib/catalogue";
import { embed, embedAll } from "@/lib/embeddings";
import { isSupabaseConfigured } from "@/lib/env";
import { filterProducts } from "@/lib/filter-products";
import { findBySlug } from "@/lib/slug";
import { matchProducts, selectProducts } from "@/lib/supabase";
import {
  EMPTY_FILTERS,
  type Product,
  type ProductFilters,
  type ScoredProduct,
} from "@/lib/types";

/**
 * Single entry point for product data.
 *
 * When Supabase is not configured the app degrades to the bundled catalogue and
 * in-process vector search, so the storefront and the assistant both stay fully
 * functional with nothing but a Groq key. Once credentials exist, every call
 * transparently goes to Postgres instead.
 */

const SIMILARITY_THRESHOLD = 0.15;

export async function fetchProducts(
  filters: ProductFilters = EMPTY_FILTERS,
): Promise<Product[]> {
  if (!isSupabaseConfigured()) {
    return filterProducts(CATALOGUE, filters);
  }

  return selectProducts(filters);
}

/** Slugs are derived from names rather than stored, so resolve with a scan. */
export async function findProductBySlug(slug: string): Promise<Product | null> {
  const products = await fetchProducts();
  return findBySlug(products, slug) ?? null;
}

let catalogueVectors: Promise<number[][]> | undefined;

/** Embedded once per process, then reused for every local search. */
function getCatalogueVectors(): Promise<number[][]> {
  catalogueVectors ??= embedAll(CATALOGUE.map(toEmbeddingText));
  return catalogueVectors;
}

/** Both vectors are L2-normalised, so the dot product *is* cosine similarity. */
function cosineSimilarity(a: readonly number[], b: readonly number[]): number {
  let total = 0;

  for (const [index, value] of a.entries()) {
    total += value * (b[index] ?? 0);
  }

  return total;
}

export async function searchProducts({
  query,
  filters = EMPTY_FILTERS,
  limit = 6,
}: {
  query: string;
  filters?: ProductFilters;
  limit?: number;
}): Promise<ScoredProduct[]> {
  if (isSupabaseConfigured()) {
    return matchProducts({ query, filters, limit });
  }

  const [queryVector, vectors] = await Promise.all([
    embed(query),
    getCatalogueVectors(),
  ]);

  const scored: ScoredProduct[] = CATALOGUE.map((product, index) => ({
    ...product,
    similarity: cosineSimilarity(queryVector, vectors[index] ?? []),
  }));

  // `ids` is a *result* of searching, never an input to it.
  return filterProducts(scored, { ...filters, ids: null })
    .filter((product) => product.similarity >= SIMILARITY_THRESHOLD)
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, limit);
}

/**
 * "You might also like" is the same vector search, seeded with the product's own
 * descriptive text rather than a shopper's question, so neighbours are found by
 * meaning instead of by shared category.
 */
export async function relatedProducts(
  product: Product,
  limit = 4,
): Promise<ScoredProduct[]> {
  const matches = await searchProducts({
    query: toEmbeddingText(product),
    limit: limit + 1,
  });

  return matches.filter((match) => match.id !== product.id).slice(0, limit);
}

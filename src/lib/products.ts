import "server-only";

import { CATALOGUE, toEmbeddingText } from "@/lib/catalogue";
import { canAttemptQueryEmbed, embedAll, tryEmbedAll } from "@/lib/embeddings";
import { isSupabaseConfigured } from "@/lib/env";
import { filterProducts } from "@/lib/filter-products";
import { inferSpecificFilters } from "@/lib/intent";
import { rankByLexicalMatch } from "@/lib/lexical-search";
import { candidateLimit, rerankProducts } from "@/lib/rerank";
import { findBySlug } from "@/lib/slug";
import {
  matchProducts,
  matchRelatedProducts,
  selectProducts,
} from "@/lib/supabase";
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
 *
 * On Vercel, query embeddings cannot use Transformers.js (native ONNX hangs).
 * Search then tries Hugging Face (`HF_TOKEN`) and falls back to keyword matching
 * so the navbar and assistant always return. Related products never embed: they
 * compare stored vectors in Postgres.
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

function asScored(
  products: readonly Product[],
  similarity: number,
): ScoredProduct[] {
  return products.map((product) => ({ ...product, similarity }));
}

async function searchLocalMany({
  queries,
  filters,
  limit,
}: {
  queries: readonly string[];
  filters: ProductFilters;
  limit: number;
}): Promise<ScoredProduct[][]> {
  const lexical = (): ScoredProduct[][] =>
    queries.map((query) => {
      const inferred = inferSpecificFilters(query, filters);
      return rerankProducts({
        products: rankByLexicalMatch(
          filterProducts(CATALOGUE, { ...inferred, ids: null }),
          query,
          candidateLimit(limit),
        ),
        query,
        filters: inferred,
        limit,
      });
    });

  if (!canAttemptQueryEmbed()) return lexical();

  const queryVectors = await tryEmbedAll(queries);
  if (!queryVectors) return lexical();

  let vectors: number[][];
  try {
    vectors = await getCatalogueVectors();
  } catch {
    return lexical();
  }

  return queryVectors.map((queryVector, index) => {
    const query = queries[index] ?? "";
    const inferred = inferSpecificFilters(query, filters);
    const scored: ScoredProduct[] = CATALOGUE.map((product, vectorIndex) => ({
      ...product,
      similarity: cosineSimilarity(queryVector, vectors[vectorIndex] ?? []),
    }));

    const candidates = filterProducts(scored, { ...inferred, ids: null })
      .filter((product) => product.similarity >= SIMILARITY_THRESHOLD)
      .sort((a, b) => b.similarity - a.similarity)
      .slice(0, candidateLimit(limit));

    return rerankProducts({
      products: candidates,
      query,
      filters: inferred,
      limit,
    });
  });
}

/**
 * Runs several searches as one unit, returning one result list per query.
 *
 * Every query embedding goes out in a single request: the hosted embedder
 * serialises concurrent calls, which turned a four-garment outfit into about a
 * minute of waiting when each search embedded on its own.
 */
export async function searchProductsMany({
  queries,
  filters = EMPTY_FILTERS,
  limit = 6,
}: {
  queries: readonly string[];
  filters?: ProductFilters;
  limit?: number;
}): Promise<ScoredProduct[][]> {
  if (queries.length === 0) return [];

  if (!isSupabaseConfigured()) {
    return searchLocalMany({ queries, filters, limit });
  }

  const queryVectors = canAttemptQueryEmbed()
    ? await tryEmbedAll(queries)
    : null;

  if (queryVectors) {
    try {
      return await Promise.all(
        queryVectors.map((embedding, index) => {
          const query = queries[index] ?? "";
          const inferred = inferSpecificFilters(query, filters);
          return matchProducts({
            embedding,
            queryText: query,
            filters: inferred,
            limit: candidateLimit(limit),
          }).then((candidates) =>
            rerankProducts({
              products: candidates,
              query,
              filters: inferred,
              limit,
            }),
          );
        }),
      );
    } catch {
      // RPC or vector mismatch: still answer with keywords.
    }
  }

  const catalogue = await selectProducts({ ...filters, ids: null });
  return queries.map((query) => {
    const inferred = inferSpecificFilters(query, filters);
    return rerankProducts({
      products: rankByLexicalMatch(
        filterProducts(catalogue, { ...inferred, ids: null }),
        query,
        candidateLimit(limit),
      ),
      query,
      filters: inferred,
      limit,
    });
  });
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
  const [results] = await searchProductsMany({
    queries: [query],
    filters,
    limit,
  });

  return results ?? [];
}

/**
 * "You might also like" compares stored product vectors in Postgres. That is a
 * single SQL round-trip and does not load an embedding model.
 */
export async function relatedProducts(
  product: Product,
  limit = 4,
): Promise<ScoredProduct[]> {
  if (isSupabaseConfigured()) {
    try {
      const neighbours = await matchRelatedProducts(product.id, limit);
      if (neighbours.length > 0) return neighbours;
    } catch {
      // Function missing or embeddings null: same-category fallback below.
    }

    const siblings = await selectProducts({
      ...EMPTY_FILTERS,
      category: product.category,
    });
    const fromCategory = siblings
      .filter((item) => item.id !== product.id)
      .slice(0, limit);
    if (fromCategory.length > 0) return asScored(fromCategory, 0.5);

    const rest = (await selectProducts(EMPTY_FILTERS))
      .filter((item) => item.id !== product.id)
      .slice(0, limit);
    return asScored(rest, 0.4);
  }

  const [matches] = await searchLocalMany({
    queries: [toEmbeddingText(product)],
    filters: EMPTY_FILTERS,
    limit: limit + 1,
  });

  const neighbours = (matches ?? [])
    .filter((match) => match.id !== product.id)
    .slice(0, limit);
  if (neighbours.length > 0) return neighbours;

  return asScored(
    CATALOGUE.filter(
      (item) => item.id !== product.id && item.category === product.category,
    ).slice(0, limit),
    0.5,
  );
}

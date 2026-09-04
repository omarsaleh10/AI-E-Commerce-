import "server-only";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";

import { getSupabaseEnv } from "@/lib/env";
import {
  productSchema,
  scoredProductSchema,
  type Product,
  type ProductFilters,
  type ScoredProduct,
} from "@/lib/types";

const PRODUCT_COLUMNS = "id, name, description, price, category, color, image_url, tags";

let client: SupabaseClient | undefined;

/** Publishable key only: reads go through the public policy from `01_schema.sql`. */
function getClient(): SupabaseClient {
  if (!client) {
    const env = getSupabaseEnv();
    client = createClient(env.url, env.key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }

  return client;
}

/** Plain attribute query, used by the grid. */
export async function selectProducts(
  filters: ProductFilters,
): Promise<Product[]> {
  let query = getClient().from("products").select(PRODUCT_COLUMNS);

  if (filters.category !== null) query = query.eq("category", filters.category);
  if (filters.color !== null) query = query.ilike("color", filters.color);
  if (filters.minPrice !== null) query = query.gte("price", filters.minPrice);
  if (filters.maxPrice !== null) query = query.lte("price", filters.maxPrice);
  if (filters.ids !== null) query = query.in("id", filters.ids);

  const { data, error } = await query.order("name");

  if (error) {
    throw new Error(
      `Product query failed: ${error.message}. Did you run supabase/01_schema.sql and npm run seed?`,
    );
  }

  return z.array(productSchema).parse(data);
}

/** Vector similarity search via the `match_products` RPC. */
export async function matchProducts({
  embedding,
  queryText = "",
  filters,
  limit,
}: {
  embedding: number[];
  queryText?: string;
  filters: ProductFilters;
  limit: number;
}): Promise<ScoredProduct[]> {
  const { data, error } = await getClient().rpc("match_products", {
    query_embedding: embedding,
    query_text: queryText,
    match_count: limit,
    filter_category: filters.category,
    filter_color: filters.color,
    min_price: filters.minPrice,
    max_price: filters.maxPrice,
  });

  if (error) {
    throw new Error(
      `match_products failed: ${error.message}. Did you run supabase/07_hybrid_search.sql?`,
    );
  }

  return z.array(scoredProductSchema).parse(data);
}

/**
 * Neighbours from a product's stored embedding. No query-time model.
 * Requires supabase/06_match_related_products.sql.
 */
export async function matchRelatedProducts(
  sourceId: string,
  limit: number,
): Promise<ScoredProduct[]> {
  const { data, error } = await getClient().rpc("match_related_products", {
    source_id: sourceId,
    match_count: limit,
    similarity_threshold: 0.15,
  });

  if (error) {
    throw new Error(
      `match_related_products failed: ${error.message}. Did you run supabase/06_match_related_products.sql?`,
    );
  }

  return z.array(scoredProductSchema).parse(data);
}

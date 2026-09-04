import "server-only";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";

import { toEmbeddingText } from "@/lib/catalogue";
import { tryEmbed } from "@/lib/embeddings";
import { getAdminEnv } from "@/lib/env";
import { type ProductInput } from "@/lib/product-form";
import { productSchema, type Product } from "@/lib/types";

/**
 * Catalogue writes for `/admin`.
 *
 * Kept apart from `src/lib/supabase.ts` because that module reads with the
 * publishable key, while every function here holds the secret key that bypasses
 * row level security. Nothing in this file is reachable without passing through
 * `requireAdmin()` first.
 */

const COLUMNS = "id, name, description, price, category, color, image_url, tags";

let client: SupabaseClient | undefined;

function getWriteClient(): SupabaseClient {
  if (!client) {
    const env = getAdminEnv();
    client = createClient(env.url, env.secretKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }

  return client;
}

function fail(action: string, message: string): never {
  throw new Error(`Could not ${action}: ${message}`);
}

/** Newest first, so a product you just added is the one at the top. */
export async function listProductsForAdmin(): Promise<Product[]> {
  const { data, error } = await getWriteClient()
    .from("products")
    .select(COLUMNS)
    .order("created_at", { ascending: false });

  if (error) fail("load the catalogue", error.message);

  return z.array(productSchema).parse(data);
}

/**
 * The embedding is written in the same statement as the row when one is
 * available. On Vercel without `HF_TOKEN`, the vector is omitted so the save
 * still succeeds; the product remains visible in the grid.
 */
async function toRow(input: ProductInput, tags: readonly string[] = []) {
  return {
    ...input,
    tags: [...tags],
    embedding: await tryEmbed(toEmbeddingText({ ...input, tags })),
  };
}

export async function insertProduct(input: ProductInput): Promise<Product> {
  const { data, error } = await getWriteClient()
    .from("products")
    .insert(await toRow(input))
    .select(COLUMNS)
    .single();

  if (error) fail("add the product", error.message);

  return productSchema.parse(data);
}

/** Re-embeds on every edit: the description is the vector's only source. */
export async function updateProduct(
  id: string,
  input: ProductInput,
): Promise<Product> {
  const { data: current, error: readError } = await getWriteClient()
    .from("products")
    .select("tags")
    .eq("id", id)
    .single();

  if (readError) fail("save the product", readError.message);

  const tags = Array.isArray(current?.tags)
    ? current.tags.filter((tag): tag is string => typeof tag === "string")
    : [];

  const { data, error } = await getWriteClient()
    .from("products")
    .update(await toRow(input, tags))
    .eq("id", id)
    .select(COLUMNS)
    .single();

  if (error) fail("save the product", error.message);

  return productSchema.parse(data);
}

export async function deleteProduct(id: string): Promise<void> {
  const { error } = await getWriteClient()
    .from("products")
    .delete()
    .eq("id", id);

  if (error) fail("delete the product", error.message);
}

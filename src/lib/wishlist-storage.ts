import { z } from "zod";

import { createBrowserSupabase } from "@/lib/supabase/browser";
import { productSchema, type Product } from "@/lib/types";

export const STORAGE_KEY = "trailmark.wishlist.v1";

const storedSchema = z.array(productSchema);

const remoteRowSchema = z.object({
  product: productSchema.nullable(),
});

export function readGuestWishlist(): Product[] {
  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (raw === null) return [];

  try {
    const parsed = storedSchema.safeParse(JSON.parse(raw));
    if (parsed.success) return parsed.data;
  } catch {
    window.localStorage.removeItem(STORAGE_KEY);
  }

  return [];
}

export function writeGuestWishlist(products: Product[]): void {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(products));
}

export function clearGuestWishlist(): void {
  window.localStorage.removeItem(STORAGE_KEY);
}

const PRODUCT_COLUMNS = "id, name, description, price, category, color, image_url";

export async function fetchSignedInWishlist(): Promise<Product[] | null> {
  const supabase = createBrowserSupabase();
  if (supabase === null) return null;

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user === null) return null;

  const { data, error } = await supabase
    .from("wishlist_items")
    .select(`product:products(${PRODUCT_COLUMNS})`)
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);

  const products: Product[] = [];
  for (const row of data ?? []) {
    const parsed = remoteRowSchema.safeParse(row);
    if (!parsed.success || parsed.data.product === null) continue;
    products.push(parsed.data.product);
  }

  return products;
}

export async function mergeGuestWishlist(
  guest: Product[],
): Promise<Product[]> {
  const supabase = createBrowserSupabase();
  if (supabase === null) return guest;

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user === null) return guest;

  if (guest.length > 0) {
    const remote = (await fetchSignedInWishlist()) ?? [];
    const byId = new Map(remote.map((product) => [product.id, product]));

    for (const product of guest) {
      if (byId.has(product.id)) continue;

      const { error } = await supabase.from("wishlist_items").upsert(
        { user_id: user.id, product_id: product.id },
        { onConflict: "user_id,product_id" },
      );
      if (error) throw new Error(error.message);
    }

    clearGuestWishlist();
  }

  return (await fetchSignedInWishlist()) ?? [];
}

export async function persistSignedInWishlist(products: Product[]): Promise<void> {
  const supabase = createBrowserSupabase();
  if (supabase === null) return;

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user === null) return;

  const { data: existing, error: readError } = await supabase
    .from("wishlist_items")
    .select("product_id");

  if (readError) throw new Error(readError.message);

  const existingIds = z
    .array(z.object({ product_id: z.uuid() }))
    .parse(existing ?? []);
  const keep = new Set(products.map((product) => product.id));

  for (const row of existingIds) {
    if (keep.has(row.product_id)) continue;

    const { error } = await supabase
      .from("wishlist_items")
      .delete()
      .eq("product_id", row.product_id);

    if (error) throw new Error(error.message);
  }

  for (const product of products) {
    const { error } = await supabase.from("wishlist_items").upsert(
      { user_id: user.id, product_id: product.id },
      { onConflict: "user_id,product_id" },
    );

    if (error) throw new Error(error.message);
  }
}

import { z } from "zod";

import { createBrowserSupabase } from "@/lib/supabase/browser";
import { cartLineKey, defaultSizeFor, ONE_SIZE } from "@/lib/sizes";
import { productSchema, type Product } from "@/lib/types";

export const STORAGE_KEY = "trailmark.cart.v2";
const LEGACY_KEY = "trailmark.cart.v1";

export const cartLineSchema = z.object({
  product: productSchema,
  quantity: z.number().int().min(1).max(99),
  size: z.string().min(1).max(24),
});

export type CartLine = z.infer<typeof cartLineSchema>;

const storedCartSchema = z.array(cartLineSchema);

const legacyCartSchema = z.array(
  z.object({
    product: productSchema,
    quantity: z.number().int().min(1).max(99),
  }),
);

const remoteRowSchema = z.object({
  quantity: z.number().int().min(1).max(99),
  size: z.string().min(1).max(24).default(ONE_SIZE),
  product: productSchema.nullable(),
});

function withSize(line: { product: Product; quantity: number; size?: string }): CartLine {
  return {
    product: line.product,
    quantity: line.quantity,
    size: line.size ?? defaultSizeFor(line.product.category),
  };
}

export function readGuestCart(): CartLine[] {
  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (raw !== null) {
    try {
      const parsed = storedCartSchema.safeParse(JSON.parse(raw));
      if (parsed.success) return parsed.data;
    } catch {
      window.localStorage.removeItem(STORAGE_KEY);
    }
    return [];
  }

  const legacy = window.localStorage.getItem(LEGACY_KEY);
  if (legacy === null) return [];

  try {
    const parsed = legacyCartSchema.safeParse(JSON.parse(legacy));
    if (parsed.success) {
      const migrated = parsed.data.map((line) => withSize(line));
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(migrated));
      window.localStorage.removeItem(LEGACY_KEY);
      return migrated;
    }
  } catch {
    window.localStorage.removeItem(LEGACY_KEY);
  }

  return [];
}

export function writeGuestCart(lines: CartLine[]): void {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
}

export function clearGuestCart(): void {
  window.localStorage.removeItem(STORAGE_KEY);
  window.localStorage.removeItem(LEGACY_KEY);
}

const PRODUCT_COLUMNS = "id, name, description, price, category, color, image_url";

export async function fetchSignedInCart(): Promise<CartLine[] | null> {
  const supabase = createBrowserSupabase();
  if (supabase === null) return null;

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user === null) return null;

  const { data, error } = await supabase
    .from("cart_items")
    .select(`quantity, size, product:products(${PRODUCT_COLUMNS})`);

  if (error) {
    throw new Error(error.message);
  }

  const lines: CartLine[] = [];

  for (const row of data ?? []) {
    const parsed = remoteRowSchema.safeParse(row);
    if (!parsed.success || parsed.data.product === null) continue;
    lines.push({
      product: parsed.data.product,
      quantity: parsed.data.quantity,
      size: parsed.data.size,
    });
  }

  return lines;
}

/** Merge guest lines into Postgres, then return the signed-in cart. */
export async function mergeGuestIntoSignedIn(
  guest: CartLine[],
): Promise<CartLine[]> {
  const supabase = createBrowserSupabase();
  if (supabase === null) return guest;

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user === null) return guest;

  if (guest.length > 0) {
    const remote = (await fetchSignedInCart()) ?? [];
    const quantities = new Map<string, CartLine>();

    for (const line of remote) {
      quantities.set(cartLineKey(line.product.id, line.size), line);
    }

    for (const line of guest) {
      const key = cartLineKey(line.product.id, line.size);
      const existing = quantities.get(key);
      const quantity = Math.min(99, (existing?.quantity ?? 0) + line.quantity);
      quantities.set(key, { ...line, quantity });
    }

    for (const line of quantities.values()) {
      const { error } = await supabase.from("cart_items").upsert(
        {
          user_id: user.id,
          product_id: line.product.id,
          quantity: line.quantity,
          size: line.size,
        },
        { onConflict: "user_id,product_id,size" },
      );

      if (error) throw new Error(error.message);
    }

    clearGuestCart();
  }

  return (await fetchSignedInCart()) ?? [];
}

export async function persistSignedInCart(lines: CartLine[]): Promise<void> {
  const supabase = createBrowserSupabase();
  if (supabase === null) return;

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user === null) return;

  const { data: existing, error: readError } = await supabase
    .from("cart_items")
    .select("product_id, size");

  if (readError) throw new Error(readError.message);

  const existingRows = z
    .array(z.object({ product_id: z.uuid(), size: z.string().min(1) }))
    .parse(existing ?? []);
  const keep = new Set(lines.map((line) => cartLineKey(line.product.id, line.size)));

  for (const row of existingRows) {
    if (keep.has(cartLineKey(row.product_id, row.size))) continue;

    const { error } = await supabase
      .from("cart_items")
      .delete()
      .eq("product_id", row.product_id)
      .eq("size", row.size);

    if (error) throw new Error(error.message);
  }

  for (const line of lines) {
    const { error } = await supabase.from("cart_items").upsert(
      {
        user_id: user.id,
        product_id: line.product.id,
        quantity: line.quantity,
        size: line.size,
      },
      { onConflict: "user_id,product_id,size" },
    );

    if (error) throw new Error(error.message);
  }
}

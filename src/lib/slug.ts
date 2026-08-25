import { type Product } from "@/lib/types";

/**
 * Product URLs read as /shop/alpine-shell-jacket rather than exposing a uuid.
 *
 * The slug is derived from the name instead of stored, which keeps the database
 * schema unchanged; lookups scan the (20-row) catalogue, so there is no index to
 * maintain. A real catalogue would persist this as a unique column.
 */
export function toSlug(name: string): string {
  return name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\da-z]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function findBySlug<T extends Product>(
  products: readonly T[],
  slug: string,
): T | undefined {
  return products.find((product) => toSlug(product.name) === slug);
}

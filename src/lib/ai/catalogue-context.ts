import "server-only";

import { unstable_cache } from "next/cache";

import { fetchProducts } from "@/lib/products";
import { CATEGORIES, type Product } from "@/lib/types";

/**
 * A compact inventory listing handed to the assistant as system context.
 *
 * Without it the model has to search before it can answer "do you have X",
 * and it cannot assemble an outfit across categories in one thought. The
 * catalogue is small enough that the whole thing costs a few hundred tokens,
 * which is far cheaper than the extra tool round-trips it removes.
 */

function render(products: readonly Product[]): string {
  if (products.length === 0) {
    return "The catalogue is currently empty. Say so plainly rather than inventing stock.";
  }

  // Names only. Colour and price come back from `search_products`, and
  // duplicating them here just inflates every request.
  const sections = CATEGORIES.map((category) => {
    const inCategory = products.filter(
      (product) => product.category === category,
    );
    if (inCategory.length === 0) return null;
    return `${category}: ${inCategory.map((product) => product.name).join(", ")}`;
  }).filter((section) => section !== null);

  return sections.join("\n");
}

const load = unstable_cache(
  async () => render(await fetchProducts()),
  ["assistant-catalogue-context"],
  { revalidate: 300 },
);

/** Never throws: the assistant must still reply if the database is unreachable. */
export async function getCatalogueContext(): Promise<string> {
  try {
    return await load();
  } catch {
    return "The catalogue listing is unavailable right now. Rely on `search_products` and do not guess at stock.";
  }
}

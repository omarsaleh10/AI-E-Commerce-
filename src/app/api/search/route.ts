import { z } from "zod";
import { unstable_cache } from "next/cache";

import { searchProducts } from "@/lib/products";
import { scoredProductSchema } from "@/lib/types";

export const maxDuration = 30;

const querySchema = z.string().trim().min(2).max(120);

const cachedSearch = unstable_cache(
  async (query: string) => searchProducts({ query, limit: 6 }),
  ["navbar-search"],
  { revalidate: 120 },
);

/**
 * Live suggestions for the navbar search. The shop page runs the same
 * `searchProducts` primitive; this endpoint exists so the dialog can preview
 * matches without a navigation.
 */
export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const raw = url.searchParams.get("q") ?? "";
  const parsed = querySchema.safeParse(raw);

  if (!parsed.success) {
    return Response.json({ query: raw.trim(), products: [] });
  }

  try {
    const products =
      url.searchParams.get("fresh") === "1"
        ? await searchProducts({ query: parsed.data, limit: 6 })
        : await cachedSearch(parsed.data);

    return Response.json({
      query: parsed.data,
      products: z.array(scoredProductSchema).parse(products),
    });
  } catch {
    return Response.json(
      { query: parsed.data, products: [] },
      { status: 503 },
    );
  }
}

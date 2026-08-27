import { z } from "zod";

import { searchProducts } from "@/lib/products";
import { scoredProductSchema } from "@/lib/types";

// Same constraint as /api/chat: the embedder loads onnxruntime-node.
export const maxDuration = 30;

const querySchema = z.string().trim().min(2).max(120);

/**
 * Live suggestions for the navbar search. The shop page runs the same
 * `searchProducts` primitive; this endpoint exists so the dialog can preview
 * matches without a navigation.
 */
export async function GET(request: Request): Promise<Response> {
  const raw = new URL(request.url).searchParams.get("q") ?? "";
  const parsed = querySchema.safeParse(raw);

  if (!parsed.success) {
    return Response.json({ query: raw.trim(), products: [] });
  }

  const products = await searchProducts({
    query: parsed.data,
    limit: 6,
  });

  return Response.json({
    query: parsed.data,
    products: z.array(scoredProductSchema).parse(products),
  });
}

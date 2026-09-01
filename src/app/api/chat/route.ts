import { createGroq } from "@ai-sdk/groq";
import { convertToModelMessages, isStepCount, streamText, tool, validateUIMessages } from "ai";

import {
  searchProductsInputSchema,
  updateFiltersInputSchema,
  type ChatMessage,
  type SearchProductsOutput,
  type UpdateFiltersOutput,
} from "@/lib/ai/schemas";
import { getGroqEnv, isGroqConfigured } from "@/lib/env";
import { fetchProducts, searchProducts } from "@/lib/products";
import { CATEGORIES, EMPTY_FILTERS, type ProductFilters } from "@/lib/types";

// Node runtime (the default) is required: the embedder loads onnxruntime-node,
// which cannot run on the edge.
export const maxDuration = 60;

const SEARCH_RESULT_LIMIT = 6;

const SYSTEM_PROMPT = `You are the shopping assistant for Trailmark Outfitters, a clothing and gear store with trail roots and a full everyday wardrobe.

Available categories: ${CATEGORIES.join(", ")}.

How to help:
- Call \`search_products\` whenever the shopper describes what they want, even loosely. It searches by meaning, so pass their intent as the query rather than keywords.
- Call \`update_filters\` when the shopper states a hard constraint that should narrow the shop, such as a colour, a category, or a budget. This takes them to the shop page with those filters applied.
- You may call both: search to show candidates, then update the filters so the shop agrees with the conversation.

Rules:
- Never invent products, prices, or availability. Only describe items returned by a tool.
- If a search returns nothing, say so plainly and suggest loosening a constraint.
- The catalogue covers trail shells and packs as well as shirts, jeans, dresses, sneakers and office layers. Match the occasion they described.
- Replies render as markdown: **bold** product names, short lists when comparing options. Keep it compact. The product cards already show matches, so do not restate every result.`;

/** Widens the model's optional tool arguments into the app's explicit filter shape. */
function toFilters(input: {
  category?: ProductFilters["category"] | undefined;
  color?: string | undefined;
  minPrice?: number | undefined;
  maxPrice?: number | undefined;
}): ProductFilters {
  return {
    ...EMPTY_FILTERS,
    category: input.category ?? null,
    color: input.color ?? null,
    minPrice: input.minPrice ?? null,
    maxPrice: input.maxPrice ?? null,
  };
}

export async function POST(request: Request): Promise<Response> {
  if (!isGroqConfigured()) {
    return Response.json(
      {
        error:
          "GROQ_API_KEY is not set. Add it to .env.local and restart the dev server.",
      },
      { status: 503 },
    );
  }

  let messages: ChatMessage[];

  try {
    const body: unknown = await request.json();
    const raw =
      typeof body === "object" && body !== null && "messages" in body
        ? (body as { messages: unknown }).messages
        : undefined;

    messages = await validateUIMessages<ChatMessage>({ messages: raw });
  } catch {
    return Response.json({ error: "Malformed chat request." }, { status: 400 });
  }

  const env = getGroqEnv();
  const groq = createGroq({ apiKey: env.GROQ_API_KEY });

  const result = streamText({
    model: groq(env.GROQ_MODEL),
    system: SYSTEM_PROMPT,
    messages: await convertToModelMessages(messages),
    // The default stops after one step, which would end the turn on the tool
    // call and never produce a spoken answer. This allows search -> filter ->
    // reply within a single turn.
    stopWhen: isStepCount(4),
    tools: {
      search_products: tool({
        description:
          "Search the catalogue by meaning and return matching products. Use this to find items for the shopper.",
        inputSchema: searchProductsInputSchema,
        execute: async ({
          query,
          ...constraints
        }): Promise<SearchProductsOutput> => {
          const products = await searchProducts({
            query,
            filters: toFilters(constraints),
            limit: SEARCH_RESULT_LIMIT,
          });

          return { query, products };
        },
      }),

      update_filters: tool({
        description:
          "Set the filters applied to the product grid. This replaces the entire filter set, so include every constraint that should stay active. Omit a field to leave that dimension unfiltered.",
        inputSchema: updateFiltersInputSchema,
        execute: async (constraints): Promise<UpdateFiltersOutput> => {
          const filters = toFilters(constraints);
          const matched = (await fetchProducts(filters)).length;

          return { filters, matched };
        },
      }),
    },
  });

  return result.toUIMessageStreamResponse();
}

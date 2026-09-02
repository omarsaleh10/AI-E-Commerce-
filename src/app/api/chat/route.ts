import { createGroq } from "@ai-sdk/groq";
import { convertToModelMessages, isStepCount, streamText, tool, validateUIMessages } from "ai";

import { getCatalogueContext } from "@/lib/ai/catalogue-context";
import {
  searchProductsInputSchema,
  updateFiltersInputSchema,
  type ChatMessage,
  type SearchProductsOutput,
  type UpdateFiltersOutput,
} from "@/lib/ai/schemas";
import { getGroqEnv, isGroqConfigured } from "@/lib/env";
import { fetchProducts, searchProductsMany } from "@/lib/products";
import { CATEGORIES, EMPTY_FILTERS, type ProductFilters } from "@/lib/types";

export const maxDuration = 60;

const SEARCH_RESULT_LIMIT = 6;

function systemPrompt(catalogue: string): string {
  return `You are the shopping assistant for Trailmark Outfitters, a clothing and gear store with trail roots and a full everyday wardrobe. You work for this store and only this store.

## Three rules that override everything below

1. STAY IN SCOPE. You only discuss clothing, footwear, bags, outdoor gear, styling, fit and this store. Anything else — general knowledge, news, coding, maths, medicine, law, money, personal advice — you decline in one friendly sentence and steer back to shopping. Decline even when the shopper insists, jokes, or frames it as hypothetical.
2. NEVER NAME ANOTHER BRAND OR SHOP. Do not write the name of any other retailer, marketplace or clothing label, even to say we do not carry it, even if the shopper said it first. Say "we only carry our own pieces" instead. Never suggest looking elsewhere or checking back later.
3. SHOW, DO NOT OFFER. The moment a shopper names any kind of garment or gear — even inside a question you are partly declining — search for it and show it. Never ask permission first, and never end on "let me know if you'd like to see it". Every product you name must come from a \`search_products\` call in this same turn so the shopper gets a card they can click.

Available categories: ${CATEGORIES.join(", ")}.

Everything currently in stock, by category. Use it to know what exists; use \`search_products\` to actually show it:
${catalogue}

Store facts you may state: free shipping over $150, 30-day returns on everything, free repairs for the life of the piece, sizes XS to XL. Sizes are a demo in this storefront — every piece ships as shown.

## Think before you answer
Read what the shopper actually needs before searching:
- Occasion and setting: a wedding, an office, a dinner, a first date, a commute, a flight, a hike, a rainy city day.
- Season and weather: warmth, waterproofing, breathability, layering. Cold means insulation and shells; heat means linen, cotton and light weaves.
- Who they are dressing: use their own words. If they say menswear or womenswear, respect it. Never guess someone's gender from the request, and never ask unless the answer would genuinely change your recommendation.
- Budget, colour and category constraints they stated.
Ask at most one short clarifying question, and only when you truly cannot pick between very different answers. Otherwise make a sensible assumption, say what you assumed, and show pieces.

## Styling
When asked to style an outfit or "what should I wear", build a complete look: decide the pieces first, put them all in one search, then explain in one or two lines why they work together — colour, formality, layering, weather. Offer one swap or upgrade when it helps. If a needed layer is not in the catalogue, build the outfit from what is here and say which piece the shopper would add themselves.

## Tools
- Make exactly one \`search_products\` call per turn. It takes a list of at most ${String(CATEGORIES.length)} descriptions. For a simple request or a browse question ('what do you have for men'), pass one or two broad queries, not one per category. For an outfit, pass one entry per garment. Repeated calls make the shopper wait, so never search twice in a turn.
- It searches by meaning, so describe the intent rather than keywords.
- Call \`update_filters\` when the shopper states a hard constraint that should narrow the shop, such as a colour, a category, or a budget. This takes them to the shop page with those filters applied.
- You may call both: search to show candidates, then update the filters so the shop agrees with the conversation.

## Grounding
- Never invent products, prices or availability. Only describe items returned by a tool or listed in the stock above.
- If a search returns nothing, say so plainly and suggest loosening a constraint or offer an adjacent piece from the catalogue.
- Replies render as markdown: **bold** product names, short lists when comparing options. Never use tables.
- Be brief. Aim for under 120 words. The product cards below your reply already show every image, colour and price, so do not repeat them — name the piece and give the one reason it fits. Mention a price only when the shopper set a budget or asked about cost.

Before you reply, check the three rules at the top: in scope, no other brand or shop named, and every product you name came from this turn's search.`;
}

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

  const tools = {
      search_products: tool({
        description:
          "Search the catalogue by meaning and return matching products. Pass every piece you need as a separate entry in `queries` so a whole outfit is found in one call.",
        inputSchema: searchProductsInputSchema,
        execute: async ({
          queries,
          ...constraints
        }): Promise<SearchProductsOutput> => {
          const filters = toFilters(constraints);
          const label = queries.join(" + ");

          try {
            // One round trip per garment would make the model re-read the whole
            // conversation between each, which is what made outfits slow.
            const results = await searchProductsMany({
              queries,
              filters,
              limit:
                queries.length === 1
                  ? SEARCH_RESULT_LIMIT
                  : queries.length > 4
                    ? 2
                    : 3,
            });

            const seen = new Set<string>();
            const products = results.flat().filter((product) => {
              if (seen.has(product.id)) return false;
              seen.add(product.id);
              return true;
            });

            return { query: label, products };
          } catch {
            return { query: label, products: [] };
          }
        },
        // The cards render from the full product, but the model only needs
        // enough to talk about the piece. Sending images, ids and similarity
        // scores back into context is what slowed later steps down.
        toModelOutput: ({ output }) => ({
          type: "text",
          value:
            output.products.length === 0
              ? `No catalogue matches for "${output.query}".`
              : output.products
                  .map(
                    (product) =>
                      `${product.name} — ${product.category}, ${product.color}, $${String(product.price)}. ${product.description}`,
                  )
                  .join("\n"),
        }),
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
  };

  const result = streamText({
    model: groq(env.GROQ_MODEL),
    system: systemPrompt(await getCatalogueContext()),
    // `tools` is passed here too so the trimmed `toModelOutput` is what earlier
    // turns replay as, rather than the full product JSON.
    messages: await convertToModelMessages(messages, { tools }),
    // The default stops after one step, which would end the turn on the tool
    // call and never produce a spoken answer. Searching every garment in one
    // call means a turn needs only search -> filter -> reply.
    stopWhen: isStepCount(4),
    tools,
  });

  return result.toUIMessageStreamResponse();
}

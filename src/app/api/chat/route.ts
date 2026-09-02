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
import { KNOWN_COLORS } from "@/lib/colors";
import { fetchProducts, searchProductsMany } from "@/lib/products";
import {
  CATEGORIES,
  EMPTY_FILTERS,
  type Category,
  type ProductFilters,
} from "@/lib/types";

export const maxDuration = 60;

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
- Make exactly one \`search_products\` call per turn. It takes a list of at most ${String(CATEGORIES.length)} descriptions. For a specific item ('a black dress'), pass exactly one query plus \`color\` / \`category\`. For a browse question ('what do you have for men'), pass one or two broad queries with no colour or category. For an outfit, pass one entry per garment. Repeated calls make the shopper wait, so never search twice in a turn.
- It searches by meaning, so describe the intent rather than keywords.
- When the shopper named a colour or a category, pass those as \`color\` / \`category\` on the tool so the pick actually matches. "A black dress" is \`color=black\` and \`category=dresses\`.
- Call \`update_filters\` when the shopper states a hard constraint that should narrow the shop, such as a colour, a category, or a budget. This takes them to the shop page with those filters applied.
- You may call both: search to show candidates, then update the filters so the shop agrees with the conversation.

## Grounding
- Never invent products, prices or availability. Only describe items returned by a tool or listed in the stock above.
- For a specific request, recommend **only the first product the tool returned** as the answer. If the tool also returned alternatives, mention once that there are other pieces below to consider — do not sell every card as an equal pick.
- If a search returns nothing, say so plainly and suggest loosening a constraint or offer an adjacent piece from the catalogue.
- Replies render as markdown: **bold** product names, short lists when comparing options. Never use tables.
- Be brief. Aim for under 120 words. The product cards below your reply already show every image, colour and price, so do not repeat them — name the piece and give the one reason it fits. Mention a price only when the shopper set a budget or asked about cost.

Before you reply, check the three rules at the top: in scope, no other brand or shop named, and every product you name came from this turn's search.`;
}

const CATEGORY_WORDS: ReadonlyArray<readonly [RegExp, Category]> = [
  [/\bdresses?\b/, "dresses"],
  [/\bjackets?\b|\bcoats?\b|\bparkas?\b|\bshells?\b/, "jackets"],
  [/\bshirts?\b|\btees?\b|\bblouses?\b|\bhoodies?\b/, "tops"],
  [/\bpants?\b|\btrousers?\b|\bjeans?\b|\bshorts?\b/, "pants"],
  [/\bshoes?\b|\bsneakers?\b|\bboots?\b|\bloafers?\b/, "footwear"],
  [/\bbelts?\b|\bscar(?:f|ves)\b|\bsocks?\b/, "accessories"],
  [/\bbags?\b|\bpacks?\b|\btotes?\b/, "gear"],
];

/** Fills colour/category the model forgot, so "a black dress" is actually a black dress. */
function inferSpecificFilters(
  query: string,
  filters: ProductFilters,
): ProductFilters {
  const haystack = query.toLowerCase();
  let { category, color } = filters;

  if (color === null) {
    const named = KNOWN_COLORS.find((name) =>
      new RegExp(`\\b${name}\\b`, "i").test(haystack),
    );
    if (named !== undefined) color = named;
  }

  if (category === null) {
    const named = CATEGORY_WORDS.find(([pattern]) => pattern.test(haystack));
    if (named !== undefined) category = named[1];
  }

  return { ...filters, category, color };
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
          const filters =
            queries.length === 1
              ? inferSpecificFilters(queries[0] ?? "", toFilters(constraints))
              : toFilters(constraints);
          const label = queries.join(" + ");
          const empty = { query: label, products: [], alternatives: [] };

          try {
            const specific =
              queries.length === 1 &&
              (filters.color !== null || filters.category !== null);

            const results = await searchProductsMany({
              queries,
              filters,
              limit: specific ? 1 : queries.length === 1 ? 4 : 1,
            });

            const seen = new Set<string>();
            const products = results.flat().filter((product) => {
              if (seen.has(product.id)) return false;
              seen.add(product.id);
              return true;
            });

            let alternatives: SearchProductsOutput["alternatives"] = [];

            // Same category, any colour — a listing, not another embed.
            // "A black dress" then offers other dresses underneath.
            if (specific && products.length > 0) {
              const pick = products[0]!;
              const siblings = await fetchProducts({
                ...EMPTY_FILTERS,
                category: pick.category,
                minPrice: filters.minPrice,
                maxPrice: filters.maxPrice,
              });
              const others = siblings.filter((item) => !seen.has(item.id));
              const differentColor = others.filter(
                (item) => item.color.toLowerCase() !== pick.color.toLowerCase(),
              );
              const sameColor = others.filter(
                (item) => item.color.toLowerCase() === pick.color.toLowerCase(),
              );
              alternatives = [...differentColor, ...sameColor]
                .slice(0, 2)
                .map((item) => ({ ...item, similarity: 0.45 }));
            }

            return { query: label, products, alternatives };
          } catch {
            return empty;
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
              : [
                  "PICK (recommend only these):",
                  ...output.products.map(
                    (product) =>
                      `${product.name} — ${product.category}, ${product.color}, $${String(product.price)}. ${product.description}`,
                  ),
                  ...(output.alternatives.length > 0
                    ? [
                        "ALSO CONSIDER (mention once, do not treat as the answer):",
                        ...output.alternatives.map(
                          (product) =>
                            `${product.name} — ${product.category}, ${product.color}, $${String(product.price)}.`,
                        ),
                      ]
                    : []),
                ].join("\n"),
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

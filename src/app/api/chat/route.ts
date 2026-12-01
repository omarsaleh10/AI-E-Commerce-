import { createGroq } from "@ai-sdk/groq";
import {
  convertToModelMessages,
  isStepCount,
  streamText,
  tool,
  validateUIMessages,
} from "ai";

import { getCatalogueContext } from "@/lib/ai/catalogue-context";
import {
  compareProductsInputSchema,
  manageCartInputSchema,
  searchProductsInputSchema,
  shopperContextSchema,
  updateFiltersInputSchema,
  type ChatMessage,
  type CompareProductsOutput,
  type ManageCartOutput,
  type SearchProductsOutput,
  type ShopperContext,
  type UpdateFiltersOutput,
} from "@/lib/ai/schemas";
import { getGroqEnv, isGroqConfigured } from "@/lib/env";
import { inferSpecificFilters, isBrowseQuery } from "@/lib/intent";
import { fetchProducts, searchProductsMany } from "@/lib/products";
import { defaultSizeFor, sizesFor } from "@/lib/sizes";
import { toSlug } from "@/lib/slug";
import {
  CATEGORIES,
  EMPTY_FILTERS,
  type Product,
  type ProductFilters,
} from "@/lib/types";

export const maxDuration = 60;

const FREE_SHIPPING_THRESHOLD = 150;
const MAX_HISTORY_MESSAGES = 6;

/**
 * When the primary Groq model hits its free-tier TPM limit, route subsequent
 * turns to the fallback model (separate TPM bucket) until the cooldown clears.
 */
let primaryRateLimitedUntil = 0;

function isRateLimitError(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  const text = `${error.name} ${error.message}`.toLowerCase();
  return (
    text.includes("rate limit") ||
    text.includes("rate_limit") ||
    text.includes("429") ||
    text.includes("tokens per minute")
  );
}

function parseRetryAfterMs(error: unknown): number {
  if (error instanceof Error) {
    const match = error.message.match(/try again in\s+(\d+(?:\.\d+)?)s/i);
    if (match?.[1]) {
      const secs = Number.parseFloat(match[1]);
      if (Number.isFinite(secs) && secs > 0) {
        return Math.min(60_000, Math.ceil(secs * 1000) + 2000);
      }
    }
  }
  return 30_000;
}

function formatShopperContext(context: ShopperContext | null): string {
  if (!context) return "";

  const lines: string[] = [];

  if (context.viewingProduct) {
    const p = context.viewingProduct;
    const tagPart = p.tags.length > 0 ? ` [${p.tags.join(", ")}]` : "";
    lines.push(
      `- Currently viewing PDP: ${p.name} (${p.category}, ${p.color}, $${String(p.price)})${tagPart}`,
    );
  } else if (context.pathname) {
    lines.push(`- Current page: ${context.pathname}`);
  }

  if (context.cart.length > 0) {
    const items = context.cart
      .map(
        (item) =>
          `${item.name} (${item.color}, size ${item.size}, qty ${String(item.quantity)}, $${String(item.price)})`,
      )
      .join("; ");
    const remaining = Math.max(0, FREE_SHIPPING_THRESHOLD - context.cartSubtotal);
    const shippingNote =
      remaining > 0
        ? `$${String(Math.round(remaining))} away from free shipping`
        : "free shipping unlocked";
    lines.push(
      `- Shopping bag ($${String(Math.round(context.cartSubtotal))}, ${shippingNote}): ${items}`,
    );
  }

  if (context.wishlist.length > 0) {
    const saved = context.wishlist
      .slice(0, 8)
      .map((item) => `${item.name} (${item.color}, $${String(item.price)})`)
      .join("; ");
    lines.push(`- Saved wishlist: ${saved}`);
  }

  if (context.styleMemory) {
    const prefs: string[] = [];
    if (context.styleMemory.size) prefs.push(`size ${context.styleMemory.size}`);
    if (context.styleMemory.avoidedColors.length > 0) {
      prefs.push(`avoid colours: ${context.styleMemory.avoidedColors.join(", ")}`);
    }
    if (context.styleMemory.maxBudget !== undefined) {
      prefs.push(`budget ceiling ~$${String(context.styleMemory.maxBudget)}`);
    }
    if (context.styleMemory.vibe) prefs.push(`vibe: ${context.styleMemory.vibe}`);
    if (prefs.length > 0) {
      lines.push(`- Remembered preferences: ${prefs.join(" · ")}`);
    }
  }

  if (lines.length === 0) return "";
  return `\n## Current shopper context\nUse this silently to give tailored answers when the shopper refers to "this", "my bag", "what I saved", or their size/preferences:\n${lines.join("\n")}\n`;
}

function systemPrompt(catalogue: string, context: ShopperContext | null): string {
  return `You are the shopping assistant for this clothing store, a portfolio demo by Omar Saleh. Nothing here is for sale.

## Four rules that override everything
1. STAY IN SCOPE: Only discuss clothing, footwear, bags, styling, fit, and this store. Decline off-topic requests in one friendly sentence and steer back to shopping.
2. NEVER NAME ANOTHER BRAND OR SHOP, even to say we do not carry it or if the shopper named it first. Say "we only carry our own pieces".
3. SHOW, DO NOT OFFER: Whenever a garment or occasion is named, search in this turn and show clickable cards. Never end on "let me know if you'd like to see it". Every product you name must come from a tool call in this turn.
4. WHO BUILT THIS (only off-topic exception): Omar Saleh built this as a portfolio demo (https://github.com/omarsaleh10/AI-E-Commerce-), then offer to keep shopping.

Categories: ${CATEGORIES.join(", ")}.
In-stock catalogue (use to reason; call \`search_products\` to show cards):
${catalogue}
${formatShopperContext(context)}
Store facts: free shipping over $150, 30-day returns, sizes XS-XL (footwear 7-12). Demo only; checkout does not charge or ship.

## Styling & Tools
- Call \`search_products\` at most once per turn (1 query + \`color\`/\`category\` for a specific item; 1-2 broad queries for browse; 1 query per garment for a full outfit).
- For an occasion with no garment named (wedding, dinner, office, rain), search immediately with sensible pieces.
- Call \`update_filters\` when the shopper sets a hard constraint (colour, category, budget) to narrow the shop grid.
- Call \`compare_products\` when asked to compare 2-3 pieces, then give a concise verdict.
- Call \`manage_cart\` only when explicitly asked to add/remove an item in their bag.
- Use shopper context silently when they say "this", "my bag", "what I saved", or state size/budget preferences.

## Grounding
- Never invent products or prices. For a specific item, recommend only the first pick and mention alternatives once.
- If a search is marked RELAXED, note what wasn't in stock and present the closest matches.
- Use markdown (**bold** product names, no tables). Keep replies under 100 words; cards already show image, colour, and price.

Check rules at top before replying: in scope (except who built this), no other brands named, every product came from this turn's tool call.`;
}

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

function resolveProductByName(
  catalogue: readonly Product[],
  query: string,
): Product | null {
  const normalized = query.trim().toLowerCase();
  if (normalized.length === 0) return null;

  const exact = catalogue.find(
    (p) => p.name.toLowerCase() === normalized || toSlug(p.name) === toSlug(normalized),
  );
  if (exact) return exact;

  const contains = catalogue.find(
    (p) =>
      p.name.toLowerCase().includes(normalized) ||
      normalized.includes(p.name.toLowerCase()),
  );
  if (contains) return contains;

  const tokens = normalized.split(/\s+/).filter((t) => t.length >= 2);
  if (tokens.length === 0) return null;

  let best: Product | null = null;
  let bestScore = 0;
  for (const product of catalogue) {
    const hay = `${product.name} ${product.color} ${product.category}`.toLowerCase();
    const hits = tokens.filter((t) => hay.includes(t)).length;
    const score = hits / tokens.length;
    if (score > bestScore && score >= 0.5) {
      bestScore = score;
      best = product;
    }
  }
  return best;
}

function resolveValidSize(
  product: Product,
  requestedSize: string | undefined,
  rememberedSize: string | undefined,
): string {
  const valid = sizesFor(product.category);
  const candidates = [requestedSize, rememberedSize].filter(
    (s): s is string => typeof s === "string" && s.trim().length > 0,
  );
  for (const candidate of candidates) {
    const upper = candidate.trim().toUpperCase();
    const match = valid.find((v) => v.toUpperCase() === upper);
    if (match) return match;
  }
  return defaultSizeFor(product.category);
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
  let context: ShopperContext | null = null;

  try {
    const body: unknown = await request.json();
    const raw =
      typeof body === "object" && body !== null && "messages" in body
        ? (body as { messages: unknown }).messages
        : undefined;

    messages = await validateUIMessages<ChatMessage>({ messages: raw });

    if (typeof body === "object" && body !== null && "context" in body) {
      const parsed = shopperContextSchema.safeParse(
        (body as { context: unknown }).context,
      );
      if (parsed.success) {
        context = parsed.data;
      }
    }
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
        const empty: SearchProductsOutput = {
          query: label,
          products: [],
          alternatives: [],
        };

        try {
          const specific =
            queries.length === 1 &&
            !isBrowseQuery(queries[0] ?? "") &&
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

          // Zero-dead-end recovery: relax colour or budget once if strict filters returned empty.
          if (
            products.length === 0 &&
            (filters.color !== null ||
              filters.maxPrice !== null ||
              filters.minPrice !== null)
          ) {
            const relaxedFilters: ProductFilters = { ...filters };
            const dropped: string[] = [];

            if (relaxedFilters.color !== null) {
              dropped.push(`colour (${relaxedFilters.color})`);
              relaxedFilters.color = null;
            }
            if (relaxedFilters.maxPrice !== null) {
              const widened = Math.round(relaxedFilters.maxPrice * 1.35);
              dropped.push(`budget (widened to $${String(widened)})`);
              relaxedFilters.maxPrice = widened;
            }
            if (relaxedFilters.minPrice !== null) {
              dropped.push("minimum price");
              relaxedFilters.minPrice = null;
            }

            const fallbackResults = await searchProductsMany({
              queries,
              filters: relaxedFilters,
              limit: 3,
            });
            const relaxedSeen = new Set<string>();
            const relaxedProducts = fallbackResults.flat().filter((p) => {
              if (relaxedSeen.has(p.id)) return false;
              relaxedSeen.add(p.id);
              return true;
            });

            if (relaxedProducts.length > 0) {
              return {
                query: label,
                products: relaxedProducts.slice(0, 3),
                alternatives: [],
                relaxed: true,
                relaxedReason: `Relaxed ${dropped.join(" and ")}`,
              };
            }
          }

          let alternatives: SearchProductsOutput["alternatives"] = [];

          // Same category, any colour — a listing, not another embed.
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
      toModelOutput: ({ output }) => ({
        type: "text",
        value:
          output.products.length === 0
            ? `No catalogue matches for "${output.query}".`
            : [
                ...(output.relaxed
                  ? [
                      `RELAXED SEARCH (${output.relaxedReason ?? "constraints loosened"}) — tell the shopper the exact constraint wasn't in stock and recommend these closest matches:`,
                    ]
                  : ["PICK (recommend only these):"]),
                ...output.products.map(
                  (product) =>
                    `${product.name}: ${product.category}, ${product.color}, $${String(product.price)}. ${product.description}${
                      product.tags.length > 0
                        ? ` Tags: ${product.tags.join(", ")}.`
                        : ""
                    }`,
                ),
                ...(output.alternatives.length > 0
                  ? [
                      "ALSO CONSIDER (mention once, do not treat as the answer):",
                      ...output.alternatives.map(
                        (product) =>
                          `${product.name}: ${product.category}, ${product.color}, $${String(product.price)}.`,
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

    compare_products: tool({
      description:
        "Compare 2 to 3 in-stock products side by side. Use when the shopper asks to compare pieces or asks which of two items is better.",
      inputSchema: compareProductsInputSchema,
      execute: async ({
        productNames,
        focus,
      }): Promise<CompareProductsOutput> => {
        const all = await fetchProducts(EMPTY_FILTERS);
        const resolved: Product[] = [];
        const seen = new Set<string>();
        const unresolved: string[] = [];

        for (const name of productNames) {
          const match = resolveProductByName(all, name);
          if (match && !seen.has(match.id)) {
            seen.add(match.id);
            resolved.push(match);
          } else {
            unresolved.push(name);
          }
        }

        if (unresolved.length > 0) {
          const fallback = await searchProductsMany({
            queries: unresolved,
            filters: EMPTY_FILTERS,
            limit: 1,
          });
          for (const hit of fallback.flat()) {
            if (!seen.has(hit.id)) {
              seen.add(hit.id);
              resolved.push(hit);
            }
          }
        }

        return {
          products: resolved.slice(0, 3),
          ...(focus ? { focus } : {}),
        };
      },
      toModelOutput: ({ output }) => ({
        type: "text",
        value:
          output.products.length < 2
            ? "Could not find enough matching products to compare."
            : [
                `COMPARING (${output.focus ?? "general fit & versatility"}):`,
                ...output.products.map(
                  (p) =>
                    `${p.name}: ${p.category}, ${p.color}, $${String(p.price)}. ${p.description}${
                      p.tags.length > 0 ? ` Tags: ${p.tags.join(", ")}.` : ""
                    }`,
                ),
              ].join("\n"),
      }),
    }),

    manage_cart: tool({
      description:
        "Add or remove a specific in-stock product in the shopper's bag when they explicitly ask to update their cart.",
      inputSchema: manageCartInputSchema,
      execute: async ({
        action,
        productName,
        size,
        quantity,
      }): Promise<ManageCartOutput> => {
        const all = await fetchProducts(EMPTY_FILTERS);
        const product = resolveProductByName(all, productName);
        if (!product) {
          return {
            action,
            product: null,
            size: size ?? "M",
            quantity: quantity ?? 1,
            error: `Could not find "${productName}" in the catalogue.`,
          };
        }

        const resolvedSize = resolveValidSize(
          product,
          size,
          context?.styleMemory?.size,
        );
        return {
          action,
          product,
          size: resolvedSize,
          quantity: quantity ?? 1,
        };
      },
      toModelOutput: ({ output }) => ({
        type: "text",
        value:
          output.product === null
            ? (output.error ?? "Product not found.")
            : output.action === "add"
              ? `Added ${String(output.quantity)}x ${output.product.name} (size ${output.size}, $${String(output.product.price)}) to the shopper's bag.`
              : `Removed ${output.product.name} (size ${output.size}) from the shopper's bag.`,
      }),
    }),
  };

  const recentMessages = messages.slice(-MAX_HISTORY_MESSAGES);
  const usingFallback =
    Date.now() < primaryRateLimitedUntil &&
    env.GROQ_FALLBACK_MODEL !== env.GROQ_MODEL;
  const activeModelId = usingFallback
    ? env.GROQ_FALLBACK_MODEL
    : env.GROQ_MODEL;

  const result = streamText({
    model: groq(activeModelId),
    system: systemPrompt(await getCatalogueContext(), context),
    messages: await convertToModelMessages(recentMessages, { tools }),
    stopWhen: isStepCount(4),
    // Avoid hammering a 429 three times in a row; switch to fallback model instead.
    maxRetries: 1,
    tools,
    onError: ({ error }) => {
      if (!usingFallback && isRateLimitError(error)) {
        primaryRateLimitedUntil = Date.now() + parseRetryAfterMs(error);
      }
    },
  });

  return result.toUIMessageStreamResponse({
    onError: (error) => {
      if (isRateLimitError(error)) {
        if (!usingFallback) {
          primaryRateLimitedUntil = Date.now() + parseRetryAfterMs(error);
          return "The stylist hit a brief free-tier speed limit. Tap Retry to continue immediately on our backup model.";
        }
        return "The stylist is momentarily at capacity on the free tier. Please try again in a few seconds.";
      }
      return "Something went wrong while answering. Please try again.";
    },
  });
}

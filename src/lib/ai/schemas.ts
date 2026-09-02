import { type UIDataTypes, type UIMessage } from "ai";
import { z } from "zod";

import {
  categorySchema,
  type ProductFilters,
  type ScoredProduct,
} from "@/lib/types";

/**
 * Shared between the route handler and the chat UI. Kept free of any
 * server-only import so client components can derive their message types from
 * the same source the model is bound to.
 */

/** One query per catalogue category is the widest a browse question should go. */
export const MAX_SEARCH_QUERIES = 7;

export const searchProductsInputSchema = z.object({
  queries: z
    .array(z.string().min(2))
    .min(1)
    .max(MAX_SEARCH_QUERIES)
    .describe(
      "One to seven natural-language descriptions, searched together in a single call. For a single request or a browse question ('what do you have for men'), use one or two broad entries — never one per category. For an outfit, use one entry per garment. Describe the qualities the shopper mentioned rather than keywords.",
    ),
  category: categorySchema
    .optional()
    .describe(
      "Set this when the shopper named a category ('dress', 'jacket', 'sneakers'). Required for a specific request so the pick is in that category. Leave it off when the queries span an outfit.",
    ),
  color: z
    .string()
    .optional()
    .describe(
      "Set this when the shopper named a colour. A request for 'a black dress' must pass color=black so the pick is actually black.",
    ),
  minPrice: z
    .number()
    .nonnegative()
    .optional()
    .describe("Lowest acceptable price in USD."),
  maxPrice: z
    .number()
    .positive()
    .optional()
    .describe("Highest acceptable price in USD."),
});
export type SearchProductsInput = z.infer<typeof searchProductsInputSchema>;

export const updateFiltersInputSchema = z.object({
  category: categorySchema
    .optional()
    .describe("Category to show, omit to allow all categories."),
  color: z
    .string()
    .optional()
    .describe("Colour to show, omit to allow all colours."),
  minPrice: z
    .number()
    .nonnegative()
    .optional()
    .describe("Lowest price in USD, omit for no lower bound."),
  maxPrice: z
    .number()
    .positive()
    .optional()
    .describe("Highest price in USD, omit for no upper bound."),
});
export type UpdateFiltersInput = z.infer<typeof updateFiltersInputSchema>;

export type SearchProductsOutput = {
  query: string;
  /** Closest answer to what they asked — one piece, or one per garment in an outfit. */
  products: ScoredProduct[];
  /** Nearby options in the same category. Empty on outfit searches. */
  alternatives: ScoredProduct[];
};

export type UpdateFiltersOutput = {
  filters: ProductFilters;
  matched: number;
};

/** Drives the `tool-search_products` / `tool-update_filters` part types. */
export type ChatTools = {
  search_products: {
    input: SearchProductsInput;
    output: SearchProductsOutput;
  };
  update_filters: {
    input: UpdateFiltersInput;
    output: UpdateFiltersOutput;
  };
};

export type ChatMessage = UIMessage<unknown, UIDataTypes, ChatTools>;

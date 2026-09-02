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

export const searchProductsInputSchema = z.object({
  queries: z
    .array(z.string().min(2))
    .min(1)
    .max(4)
    .describe(
      "One natural-language description per piece you need, searched together in a single call. Use one entry for a single request ('a black dress for dinner') and one entry per garment when building an outfit (['waterproof shell for autumn rain', 'crisp white oxford shirt', 'charcoal wool trousers', 'leather dress shoe']). Describe the qualities the shopper mentioned rather than keywords.",
    ),
  category: categorySchema
    .optional()
    .describe(
      "Only set this if every query shares one category the shopper named. Leave it off when the queries span an outfit.",
    ),
  color: z
    .string()
    .optional()
    .describe("Only set this if the shopper named a colour."),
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
  products: ScoredProduct[];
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

import { type UIDataTypes, type UIMessage } from "ai";
import { z } from "zod";

import { styleMemorySchema } from "@/lib/style-memory";
import {
  categorySchema,
  type Product,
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

export const shopperContextSchema = z.object({
  pathname: z.string().max(200).optional(),
  viewingProduct: z
    .object({
      id: z.string().max(64),
      name: z.string().max(160),
      category: categorySchema,
      color: z.string().max(60),
      price: z.number().nonnegative(),
      tags: z.array(z.string().max(40)).max(24).default([]),
    })
    .optional(),
  cart: z
    .array(
      z.object({
        id: z.string().max(64),
        name: z.string().max(160),
        category: categorySchema,
        color: z.string().max(60),
        size: z.string().max(24),
        price: z.number().nonnegative(),
        quantity: z.number().int().min(1).max(99),
      }),
    )
    .max(30)
    .default([]),
  cartSubtotal: z.number().nonnegative().default(0),
  wishlist: z
    .array(
      z.object({
        id: z.string().max(64),
        name: z.string().max(160),
        category: categorySchema,
        color: z.string().max(60),
        price: z.number().nonnegative(),
      }),
    )
    .max(30)
    .default([]),
  styleMemory: styleMemorySchema.optional(),
});

export type ShopperContext = z.infer<typeof shopperContextSchema>;

export const searchProductsInputSchema = z.object({
  queries: z
    .array(z.string().min(2))
    .min(1)
    .max(MAX_SEARCH_QUERIES)
    .describe(
      "1-7 natural-language queries searched together. Use 1 query for a specific item, 1-2 broad queries for browse, or 1 per garment for an outfit.",
    ),
  category: categorySchema
    .optional()
    .describe("Set when shopper named a category; omit for multi-category outfits."),
  color: z
    .string()
    .optional()
    .describe("Set when shopper named a colour (e.g. 'black')."),
  minPrice: z.number().nonnegative().optional().describe("Min price USD."),
  maxPrice: z.number().positive().optional().describe("Max price USD."),
});
export type SearchProductsInput = z.infer<typeof searchProductsInputSchema>;

export const updateFiltersInputSchema = z.object({
  category: categorySchema.optional().describe("Category filter."),
  color: z.string().optional().describe("Colour filter."),
  minPrice: z.number().nonnegative().optional().describe("Min price USD."),
  maxPrice: z.number().positive().optional().describe("Max price USD."),
});
export type UpdateFiltersInput = z.infer<typeof updateFiltersInputSchema>;

export const compareProductsInputSchema = z.object({
  productNames: z
    .array(z.string().min(2))
    .min(2)
    .max(3)
    .describe("2-3 in-stock product names to compare."),
  focus: z
    .string()
    .max(120)
    .optional()
    .describe("Comparison angle (e.g. warmth, rain, office)."),
});
export type CompareProductsInput = z.infer<typeof compareProductsInputSchema>;

export const manageCartInputSchema = z.object({
  action: z.enum(["add", "remove"]).describe("Add or remove item in bag."),
  productName: z.string().min(2).describe("In-stock product name."),
  size: z.string().max(24).optional().describe("Size (XS-XL or 7-12)."),
  quantity: z.number().int().min(1).max(10).optional().describe("Qty (default 1)."),
});
export type ManageCartInput = z.infer<typeof manageCartInputSchema>;

export type SearchProductsOutput = {
  query: string;
  /** Closest answer to what they asked — one piece, or one per garment in an outfit. */
  products: ScoredProduct[];
  /** Nearby options in the same category. Empty on outfit searches. */
  alternatives: ScoredProduct[];
  /** Set when strict filters returned nothing and a relaxed fallback ran. */
  relaxed?: boolean;
  relaxedReason?: string;
};

export type UpdateFiltersOutput = {
  filters: ProductFilters;
  matched: number;
};

export type CompareProductsOutput = {
  products: Product[];
  focus?: string;
};

export type ManageCartOutput = {
  action: "add" | "remove";
  product: Product | null;
  size: string;
  quantity: number;
  error?: string;
};

/** Drives the `tool-*` part types on ChatMessage. */
export type ChatTools = {
  search_products: {
    input: SearchProductsInput;
    output: SearchProductsOutput;
  };
  update_filters: {
    input: UpdateFiltersInput;
    output: UpdateFiltersOutput;
  };
  compare_products: {
    input: CompareProductsInput;
    output: CompareProductsOutput;
  };
  manage_cart: {
    input: ManageCartInput;
    output: ManageCartOutput;
  };
};

export type ChatMessage = UIMessage<unknown, UIDataTypes, ChatTools>;

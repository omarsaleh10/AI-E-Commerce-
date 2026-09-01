import { type Category } from "@/lib/types";

export const APPAREL_SIZES = ["XS", "S", "M", "L", "XL"] as const;
export const FOOTWEAR_SIZES = ["7", "8", "9", "10", "11", "12"] as const;
export const ONE_SIZE = "One size";

export function sizesFor(category: Category): readonly string[] {
  switch (category) {
    case "footwear":
      return FOOTWEAR_SIZES;
    case "accessories":
    case "gear":
      return [ONE_SIZE];
    default:
      return APPAREL_SIZES;
  }
}

export function defaultSizeFor(category: Category): string {
  const options = sizesFor(category);
  if (options.includes("M")) return "M";
  if (options.includes("9")) return "9";
  return options[0] ?? ONE_SIZE;
}

export function hasSizeChoice(category: Category): boolean {
  return sizesFor(category).length > 1;
}

export function cartLineKey(productId: string, size: string): string {
  return `${productId}::${size}`;
}

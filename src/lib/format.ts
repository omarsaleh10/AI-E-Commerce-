import { type ProductFilters } from "@/lib/types";

const priceFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

export function formatPrice(value: number): string {
  return priceFormatter.format(value);
}

/** Human-readable chips for the active filter set, shared by the grid header
 *  and the assistant's confirmation of an `update_filters` call. */
export function describeFilters(filters: ProductFilters): string[] {
  const chips: string[] = [];

  if (filters.category !== null) chips.push(filters.category);
  if (filters.color !== null) chips.push(filters.color);

  if (filters.minPrice !== null && filters.maxPrice !== null) {
    chips.push(
      `${formatPrice(filters.minPrice)} to ${formatPrice(filters.maxPrice)}`,
    );
  } else if (filters.maxPrice !== null) {
    chips.push(`under ${formatPrice(filters.maxPrice)}`);
  } else if (filters.minPrice !== null) {
    chips.push(`over ${formatPrice(filters.minPrice)}`);
  }

  return chips;
}

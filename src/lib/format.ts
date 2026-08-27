import { type ProductFilters } from "@/lib/types";

const CURRENCY = { style: "currency", currency: "USD" } as const;

/** Round prices read as "$329", not "$329.00". */
const wholeFormatter = new Intl.NumberFormat("en-US", {
  ...CURRENCY,
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

/**
 * Fractional prices need both decimals, or a price of 99.5 entered in `/admin`
 * would render as "$99.5" and read like a truncated number.
 */
const centsFormatter = new Intl.NumberFormat("en-US", {
  ...CURRENCY,
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatPrice(value: number): string {
  return Number.isInteger(value)
    ? wholeFormatter.format(value)
    : centsFormatter.format(value);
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

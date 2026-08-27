"use client";

import { Check, X } from "lucide-react";
import { useQueryStates } from "nuqs";

import { Button } from "@/components/ui/button";
import { swatchFor } from "@/lib/colors";
import { filterParsers, searchParsers } from "@/lib/filter-params";
import { CATEGORY_LINKS } from "@/lib/nav";
import { formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";

const PRICE_BANDS = [
  { label: "Under $50", minPrice: null, maxPrice: 50 },
  { label: "$50 – $100", minPrice: 50, maxPrice: 100 },
  { label: "$100 – $200", minPrice: 100, maxPrice: 200 },
  { label: "Over $200", minPrice: 200, maxPrice: null },
] as const;

export function FilterRail({ colors }: { colors: readonly string[] }) {
  // `shallow: false` re-runs the Server Component so the grid refetches.
  const [filters, setFilters] = useQueryStates(filterParsers, {
    shallow: false,
  });

  const active =
    filters.category !== null ||
    filters.color !== null ||
    filters.minPrice !== null ||
    filters.maxPrice !== null;

  return (
    <div className="space-y-7">
      <section className="space-y-2.5">
        <h2 className="eyebrow text-muted-foreground">Category</h2>
        <ul className="space-y-0.5">
          <li>
            <button
              type="button"
              onClick={() => void setFilters({ category: null })}
              className={cn(
                "w-full rounded-md px-2 py-1.5 text-left text-sm transition-colors hover:bg-muted",
                filters.category === null
                  ? "font-medium text-foreground"
                  : "text-muted-foreground",
              )}
            >
              Everything
            </button>
          </li>
          {CATEGORY_LINKS.map((link) => {
            const selected = filters.category === link.category;
            return (
              <li key={link.category}>
                <button
                  type="button"
                  onClick={() =>
                    void setFilters({
                      category: selected ? null : link.category,
                    })
                  }
                  className={cn(
                    "w-full rounded-md px-2 py-1.5 text-left text-sm transition-colors hover:bg-muted",
                    selected
                      ? "font-medium text-foreground"
                      : "text-muted-foreground",
                  )}
                  aria-pressed={selected}
                >
                  {link.label}
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="space-y-2.5">
        <h2 className="eyebrow text-muted-foreground">Colour</h2>
        <ul className="flex flex-wrap gap-1.5">
          {colors.map((color) => {
            const selected =
              filters.color?.toLowerCase() === color.toLowerCase();
            return (
              <li key={color}>
                <button
                  type="button"
                  onClick={() =>
                    void setFilters({ color: selected ? null : color })
                  }
                  title={color}
                  aria-pressed={selected}
                  aria-label={color}
                  className={cn(
                    "flex size-7 items-center justify-center rounded-full border transition-transform hover:scale-110",
                    selected
                      ? "ring-2 ring-foreground ring-offset-2 ring-offset-background"
                      : "border-border",
                  )}
                  style={{ backgroundColor: swatchFor(color) }}
                >
                  {selected && (
                    <Check className="size-3.5 text-white mix-blend-difference" />
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="space-y-2.5">
        <h2 className="eyebrow text-muted-foreground">Price</h2>
        <ul className="space-y-0.5">
          {PRICE_BANDS.map((band) => {
            const selected =
              filters.minPrice === band.minPrice &&
              filters.maxPrice === band.maxPrice;
            return (
              <li key={band.label}>
                <button
                  type="button"
                  onClick={() =>
                    void setFilters(
                      selected
                        ? { minPrice: null, maxPrice: null }
                        : { minPrice: band.minPrice, maxPrice: band.maxPrice },
                    )
                  }
                  aria-pressed={selected}
                  className={cn(
                    "w-full rounded-md px-2 py-1.5 text-left text-sm transition-colors hover:bg-muted",
                    selected
                      ? "font-medium text-foreground"
                      : "text-muted-foreground",
                  )}
                >
                  {band.label}
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      {active && (
        <Button
          variant="outline"
          size="sm"
          onClick={() =>
            void setFilters({
              category: null,
              color: null,
              minPrice: null,
              maxPrice: null,
            })
          }
        >
          <X />
          Clear filters
        </Button>
      )}
    </div>
  );
}

/** Chips shown above the grid, mirroring whatever the URL currently holds. */
export function ActiveFilterChips() {
  const [filters, setFilters] = useQueryStates(
    { ...filterParsers, ...searchParsers },
    { shallow: false },
  );

  const chips: { label: string; clear: () => void; capitalize?: boolean }[] =
    [];

  if (filters.q !== null && filters.q.trim() !== "") {
    chips.push({
      label: `“${filters.q.trim()}”`,
      clear: () => void setFilters({ q: null }),
      capitalize: false,
    });
  }

  if (filters.category !== null) {
    chips.push({
      label: filters.category,
      clear: () => void setFilters({ category: null }),
      capitalize: true,
    });
  }
  if (filters.color !== null) {
    chips.push({
      label: filters.color,
      clear: () => void setFilters({ color: null }),
      capitalize: true,
    });
  }
  if (filters.minPrice !== null || filters.maxPrice !== null) {
    const label =
      filters.minPrice !== null && filters.maxPrice !== null
        ? `${formatPrice(filters.minPrice)} – ${formatPrice(filters.maxPrice)}`
        : filters.maxPrice !== null
          ? `Under ${formatPrice(filters.maxPrice)}`
          : `Over ${formatPrice(filters.minPrice ?? 0)}`;

    chips.push({
      label,
      clear: () => void setFilters({ minPrice: null, maxPrice: null }),
    });
  }

  if (chips.length === 0) return null;

  return (
    <ul className="flex flex-wrap items-center gap-1.5">
      {chips.map((chip) => (
        <li key={chip.label}>
          <button
            type="button"
            onClick={chip.clear}
            className={cn(
              "flex items-center gap-1 rounded-full border bg-card px-2.5 py-1 text-xs transition-colors hover:bg-muted",
              chip.capitalize && "capitalize",
            )}
          >
            {chip.label}
            <X className="size-3 text-muted-foreground" />
          </button>
        </li>
      ))}
    </ul>
  );
}

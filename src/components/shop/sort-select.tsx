"use client";

import { ChevronDown } from "lucide-react";
import { useQueryStates } from "nuqs";

import { sortParsers } from "@/lib/filter-params";
import { SORT_OPTIONS, type SortOption } from "@/lib/types";

const LABELS: Record<SortOption, string> = {
  featured: "Featured",
  "price-asc": "Price: low to high",
  "price-desc": "Price: high to low",
  name: "Alphabetical",
};

export function SortSelect() {
  const [{ sort }, setSort] = useQueryStates(sortParsers, { shallow: false });

  return (
    <div className="relative">
      <select
        value={sort}
        onChange={(event) => {
          void setSort({ sort: event.target.value as SortOption });
        }}
        aria-label="Sort products"
        className="h-9 appearance-none rounded-lg border bg-background pr-8 pl-3 text-sm outline-none transition-colors hover:bg-muted focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40"
      >
        {SORT_OPTIONS.map((option) => (
          <option key={option} value={option}>
            {LABELS[option]}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute top-1/2 right-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
    </div>
  );
}

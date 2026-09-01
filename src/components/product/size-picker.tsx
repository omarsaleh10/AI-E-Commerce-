"use client";

import { sizesFor, hasSizeChoice } from "@/lib/sizes";
import { cn } from "@/lib/utils";
import { type Category } from "@/lib/types";

export function SizePicker({
  category,
  value,
  onChange,
}: {
  category: Category;
  value: string;
  onChange: (size: string) => void;
}) {
  if (!hasSizeChoice(category)) return null;

  const options = sizesFor(category);

  return (
    <div className="space-y-2">
      <p className="text-sm font-medium">
        Size <span className="font-normal text-muted-foreground">{value}</span>
      </p>
      <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Size">
        {options.map((size) => {
          const selected = size === value;
          return (
            <button
              key={size}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => onChange(size)}
              className={cn(
                "min-w-11 rounded-lg border px-2.5 py-1.5 text-sm transition-colors",
                selected
                  ? "border-foreground bg-foreground text-background"
                  : "hover:bg-muted",
              )}
            >
              {size}
            </button>
          );
        })}
      </div>
      <p className="text-xs text-muted-foreground">
        Sizes are a demo — every piece ships as shown.
      </p>
    </div>
  );
}

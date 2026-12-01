"use client";

import { Check, Plus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { useCart } from "@/components/cart/cart-provider";
import { defaultSizeFor, hasSizeChoice, sizesFor } from "@/lib/sizes";
import { type Product } from "@/lib/types";

export function QuickSizeBar({ product }: { product: Product }) {
  const { add } = useCart();
  const [addedSize, setAddedSize] = useState<string | null>(null);
  const options = sizesFor(product.category);
  const multiSize = hasSizeChoice(product.category);

  function handleSelect(size: string, event: React.MouseEvent): void {
    event.preventDefault();
    event.stopPropagation();
    add(product, 1, size);
    setAddedSize(size);
    toast(`${product.name} added to cart`, {
      description: multiSize ? `Size ${size}` : undefined,
    });
    window.setTimeout(() => setAddedSize(null), 1500);
  }

  return (
    <div
      className="pointer-events-auto flex items-center justify-center gap-1 rounded-lg border border-foreground/10 bg-background/92 px-1.5 py-1.5 backdrop-blur-xs"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
      }}
    >
      {multiSize ? (
        options.map((size) => {
          const justAdded = addedSize === size;
          return (
            <button
              key={size}
              type="button"
              onClick={(e) => handleSelect(size, e)}
              aria-label={`Quick add ${product.name} in size ${size}`}
              className="flex h-7 min-w-7 flex-1 items-center justify-center rounded-md px-1 font-mono text-[11px] font-medium text-foreground/85 transition-colors hover:bg-foreground hover:text-background focus-visible:ring-2 focus-visible:outline-none"
            >
              {justAdded ? <Check className="size-3.5 text-primary" /> : size}
            </button>
          );
        })
      ) : (
        <button
          type="button"
          onClick={(e) => handleSelect(defaultSizeFor(product.category), e)}
          aria-label={`Quick add ${product.name} to bag`}
          className="flex h-7 w-full items-center justify-center gap-1.5 rounded-md px-2 text-xs font-medium text-foreground transition-colors hover:bg-foreground hover:text-background focus-visible:ring-2 focus-visible:outline-none"
        >
          {addedSize !== null ? (
            <>
              <Check className="size-3.5 text-primary" /> Added
            </>
          ) : (
            <>
              <Plus className="size-3.5" /> Quick add
            </>
          )}
        </button>
      )}
    </div>
  );
}

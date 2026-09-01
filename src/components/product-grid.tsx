"use client";

import { PackageOpen } from "lucide-react";
import { useEffect, useState } from "react";

import { ProductCard } from "@/components/product-card";
import { Button } from "@/components/ui/button";
import { type Product } from "@/lib/types";

export const SHOP_PAGE_SIZE = 12;

export function ProductGrid({
  products,
  priorityCount = 0,
  emptyTitle = "Nothing matches those filters",
  emptyDescription = "Try widening the price range, or ask the assistant for ideas.",
}: {
  products: readonly Product[];
  priorityCount?: number;
  emptyTitle?: string;
  emptyDescription?: string;
}) {
  const [visible, setVisible] = useState(SHOP_PAGE_SIZE);
  const catalogKey = products.map((product) => product.id).join(",");

  useEffect(() => {
    setVisible(SHOP_PAGE_SIZE);
  }, [catalogKey]);

  if (products.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed py-20 text-center">
        <PackageOpen className="size-7 text-muted-foreground" />
        <div className="space-y-1">
          <p className="font-medium">{emptyTitle}</p>
          <p className="text-sm text-muted-foreground">{emptyDescription}</p>
        </div>
      </div>
    );
  }

  const shown = products.slice(0, visible);
  const remaining = products.length - shown.length;

  return (
    <div className="space-y-8">
      <ul className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 xl:grid-cols-4">
        {shown.map((product, index) => (
          <li key={product.id}>
            <ProductCard product={product} priority={index < priorityCount} />
          </li>
        ))}
      </ul>

      {remaining > 0 && (
        <div className="flex flex-col items-center gap-2">
          <p className="text-xs text-muted-foreground">
            Showing {String(shown.length)} of {String(products.length)}
          </p>
          <Button
            variant="outline"
            className="h-10 min-w-40"
            onClick={() =>
              setVisible((current) =>
                Math.min(products.length, current + SHOP_PAGE_SIZE),
              )
            }
          >
            Load more
          </Button>
        </div>
      )}
    </div>
  );
}

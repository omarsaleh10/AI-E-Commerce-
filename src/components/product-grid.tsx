import { PackageOpen } from "lucide-react";

import { ProductCard } from "@/components/product-card";
import { type Product } from "@/lib/types";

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

  return (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 xl:grid-cols-4">
      {products.map((product, index) => (
        <li key={product.id}>
          <ProductCard product={product} priority={index < priorityCount} />
        </li>
      ))}
    </ul>
  );
}

"use client";

import { Check, Plus, Scale } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";

import { useCart } from "@/components/cart/cart-provider";
import { swatchFor } from "@/lib/colors";
import { formatPrice } from "@/lib/format";
import { defaultSizeFor } from "@/lib/sizes";
import { toSlug } from "@/lib/slug";
import { type Product } from "@/lib/types";

export function CompareCard({
  products,
  focus,
  onSelect,
}: {
  products: readonly Product[];
  focus?: string | undefined;
  onSelect?: (() => void) | undefined;
}) {
  const { add } = useCart();
  const [addedId, setAddedId] = useState<string | null>(null);

  if (products.length < 2) return null;

  const minPrice = Math.min(...products.map((p) => p.price));

  function handleQuickAdd(product: Product): void {
    const size = defaultSizeFor(product.category);
    add(product, 1, size);
    setAddedId(product.id);
    toast(`Added ${product.name} to cart`, {
      description: `Size ${size}`,
    });
    window.setTimeout(() => setAddedId(null), 1600);
  }

  return (
    <div className="overflow-hidden rounded-xl border bg-card">
      <div className="flex items-center justify-between border-b bg-muted/40 px-3.5 py-2">
        <span className="flex items-center gap-1.5 text-xs font-medium text-foreground">
          <Scale className="size-3.5 text-muted-foreground" />
          Side-by-side comparison
        </span>
        {focus && (
          <span className="truncate text-[11px] text-muted-foreground">
            {focus}
          </span>
        )}
      </div>

      <div
        className="grid divide-x"
        style={{
          gridTemplateColumns: `repeat(${String(products.length)}, minmax(0, 1fr))`,
        }}
      >
        {products.map((product) => {
          const isBestValue = product.price === minPrice && products.some((p) => p.price !== minPrice);
          const isAdded = addedId === product.id;

          return (
            <div key={product.id} className="flex flex-col p-3">
              <Link
                href={`/products/${toSlug(product.name)}`}
                onClick={onSelect}
                className="group/cmp block"
              >
                <div className="relative aspect-4/5 w-full overflow-hidden rounded-lg bg-sand">
                  <Image
                    src={product.image_url}
                    alt={product.name}
                    fill
                    sizes="180px"
                    className="object-cover transition-transform duration-300 group-hover/cmp:scale-[1.03]"
                  />
                </div>
                <p className="mt-2 line-clamp-2 text-xs font-medium leading-snug text-foreground group-hover/cmp:underline">
                  {product.name}
                </p>
              </Link>

              <div className="mt-1.5 flex items-baseline justify-between gap-1">
                <span className="font-mono text-xs font-medium tabular-nums">
                  {formatPrice(product.price)}
                </span>
                {isBestValue && (
                  <span className="text-[10px] font-medium text-primary">
                    Lower price
                  </span>
                )}
              </div>

              <div className="mt-1.5 flex items-center gap-1.5 text-[11px] text-muted-foreground capitalize">
                <span
                  className="size-2.5 shrink-0 rounded-full border"
                  style={{ backgroundColor: swatchFor(product.color) }}
                  aria-hidden="true"
                />
                <span className="truncate">{product.color}</span>
              </div>

              {product.tags.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1">
                  {product.tags.slice(0, 3).map((tag) => (
                    <span
                      key={tag}
                      className="rounded-sm bg-sand/70 px-1.5 py-0.5 text-[10px] text-foreground/80"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              )}

              <button
                type="button"
                onClick={() => handleQuickAdd(product)}
                className="mt-3 flex h-8 w-full items-center justify-center gap-1 rounded-md border bg-background text-[11px] font-medium text-foreground transition-colors hover:border-foreground/40 hover:bg-muted"
              >
                {isAdded ? (
                  <>
                    <Check className="size-3 text-primary" />
                    Added
                  </>
                ) : (
                  <>
                    <Plus className="size-3" />
                    Add to bag
                  </>
                )}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

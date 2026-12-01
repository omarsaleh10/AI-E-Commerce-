"use client";

import { Check, Minus, Plus } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { useCart } from "@/components/cart/cart-provider";
import { SizeFinderTrigger } from "@/components/product/size-finder-dialog";
import { SizePicker } from "@/components/product/size-picker";
import { Button } from "@/components/ui/button";
import { formatPrice } from "@/lib/format";
import { defaultSizeFor, hasSizeChoice } from "@/lib/sizes";
import { type Product } from "@/lib/types";

export function AddToCartForm({ product }: { product: Product }) {
  const { add } = useCart();
  const [quantity, setQuantity] = useState(1);
  const [size, setSize] = useState(() => defaultSizeFor(product.category));
  const [justAdded, setJustAdded] = useState(false);
  const [showSticky, setShowSticky] = useState(false);
  const ctaRef = useRef<HTMLDivElement | null>(null);

  const multiSize = hasSizeChoice(product.category);

  useEffect(() => {
    const el = ctaRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        setShowSticky(!entry.isIntersecting && entry.boundingClientRect.top < 0);
      },
      { threshold: 0 },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  function handleAdd(): void {
    add(product, quantity, size);
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1600);

    toast(`${product.name} added to cart`, {
      description:
        [
          multiSize ? `Size ${size}` : null,
          quantity === 1 ? null : `Qty ${String(quantity)}`,
        ]
          .filter((part) => part !== null)
          .join(" · ") || undefined,
    });
  }

  return (
    <>
      <div className="space-y-4">
        {multiSize && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="sr-only">Size selection</span>
              <div className="ml-auto">
                <SizeFinderTrigger
                  category={product.category}
                  onApply={setSize}
                />
              </div>
            </div>
            <SizePicker
              category={product.category}
              value={size}
              onChange={setSize}
            />
          </div>
        )}

        <div ref={ctaRef} className="flex flex-wrap items-center gap-3">
          <div className="flex h-12 items-center gap-1 rounded-lg border px-1">
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => setQuantity((current) => Math.max(1, current - 1))}
              disabled={quantity === 1}
              aria-label="Decrease quantity"
            >
              <Minus />
            </Button>
            <span
              className="w-8 text-center text-sm tabular-nums"
              aria-live="polite"
              aria-label={`Quantity ${String(quantity)}`}
            >
              {quantity}
            </span>
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => setQuantity((current) => Math.min(99, current + 1))}
              disabled={quantity === 99}
              aria-label="Increase quantity"
            >
              <Plus />
            </Button>
          </div>

          <Button onClick={handleAdd} className="h-12 min-w-44 flex-1 text-sm">
            {justAdded ? (
              <>
                <Check className="size-4" />
                Added to cart
              </>
            ) : (
              "Add to cart"
            )}
          </Button>
        </div>
      </div>

      {/* Sticky mobile Add-to-Bag bar when scrolled past the main CTA */}
      {showSticky && (
        <div
          className="fixed inset-x-0 bottom-0 z-40 border-t bg-background/95 px-4 py-3 backdrop-blur-sm lg:hidden"
          style={{
            paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))",
          }}
        >
          <div className="mx-auto flex max-w-xl items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{product.name}</p>
              <p className="font-mono text-xs text-muted-foreground tabular-nums">
                {formatPrice(product.price)}
                {multiSize ? ` · Size ${size}` : ""}
              </p>
            </div>
            <Button onClick={handleAdd} className="h-10 shrink-0 px-5 text-xs">
              {justAdded ? (
                <>
                  <Check className="size-3.5" /> Added
                </>
              ) : (
                "Add to bag"
              )}
            </Button>
          </div>
        </div>
      )}
    </>
  );
}

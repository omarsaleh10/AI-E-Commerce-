"use client";

import { Check, Minus, Plus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { useCart } from "@/components/cart/cart-provider";
import { SizePicker } from "@/components/product/size-picker";
import { Button } from "@/components/ui/button";
import { defaultSizeFor, hasSizeChoice } from "@/lib/sizes";
import { type Product } from "@/lib/types";

export function AddToCartForm({ product }: { product: Product }) {
  const { add } = useCart();
  const [quantity, setQuantity] = useState(1);
  const [size, setSize] = useState(() => defaultSizeFor(product.category));
  const [justAdded, setJustAdded] = useState(false);

  function handleAdd(): void {
    add(product, quantity, size);
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1600);

    toast(`${product.name} added to cart`, {
      description: [
        hasSizeChoice(product.category) ? `Size ${size}` : null,
        quantity === 1 ? null : `Qty ${String(quantity)}`,
      ]
        .filter((part) => part !== null)
        .join(" · ") || undefined,
    });
  }

  return (
    <div className="space-y-4">
      <SizePicker
        category={product.category}
        value={size}
        onChange={setSize}
      />

      <div className="flex flex-wrap items-center gap-3">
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
  );
}

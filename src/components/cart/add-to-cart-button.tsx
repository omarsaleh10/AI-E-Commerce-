"use client";

import { Check, Plus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { useCart } from "@/components/cart/cart-provider";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { type Product } from "@/lib/types";

export function AddToCartButton({
  product,
  quantity = 1,
  size = "full",
  className,
}: {
  product: Product;
  quantity?: number;
  size?: "full" | "quick";
  className?: string;
}) {
  const { add } = useCart();
  const [justAdded, setJustAdded] = useState(false);

  function handleAdd(): void {
    add(product, quantity);
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1400);

    toast(`${product.name} added to cart`, {
      description:
        quantity === 1 ? undefined : `Quantity: ${String(quantity)}`,
    });
  }

  if (size === "quick") {
    return (
      <Button
        variant="secondary"
        size="icon"
        onClick={handleAdd}
        aria-label={`Add ${product.name} to cart`}
        className={cn(
          "size-9 rounded-full bg-background/90 shadow-sm backdrop-blur-sm hover:bg-background",
          className,
        )}
      >
        {justAdded ? <Check className="size-4" /> : <Plus className="size-4" />}
      </Button>
    );
  }

  return (
    <Button onClick={handleAdd} className={cn("h-12 text-sm", className)}>
      {justAdded ? (
        <>
          <Check className="size-4" />
          Added to cart
        </>
      ) : (
        "Add to cart"
      )}
    </Button>
  );
}

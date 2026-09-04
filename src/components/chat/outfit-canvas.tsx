"use client";

import { Check, Plus, ShoppingBag, Sparkles } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";

import { useCart } from "@/components/cart/cart-provider";
import { Button } from "@/components/ui/button";
import { swatchFor } from "@/lib/colors";
import { formatPrice } from "@/lib/format";
import { defaultSizeFor } from "@/lib/sizes";
import { toSlug } from "@/lib/slug";
import { type Category, type ScoredProduct } from "@/lib/types";

function roleLabelFor(category: Category): string {
  switch (category) {
    case "jackets":
      return "Outerwear";
    case "dresses":
      return "Dress";
    case "tops":
      return "Base Layer";
    case "pants":
      return "Bottom";
    case "footwear":
      return "Footwear";
    case "accessories":
      return "Accessory";
    case "gear":
      return "Bag / Pack";
  }
}

export function OutfitCanvas({
  products,
  onSelect,
}: {
  products: readonly ScoredProduct[];
  onSelect?: () => void;
}) {
  const { add } = useCart();
  const [addedAll, setAddedAll] = useState(false);
  const [addedId, setAddedId] = useState<string | null>(null);

  if (products.length === 0) return null;

  const totalPrice = products.reduce((sum, item) => sum + item.price, 0);
  const uniqueColors = Array.from(
    new Set(products.map((item) => item.color.toLowerCase())),
  );

  function handleAddAll(): void {
    for (const item of products) {
      add(item, 1, defaultSizeFor(item.category));
    }
    setAddedAll(true);
    toast.success(`Added complete look (${String(products.length)} items) to your bag`);
    window.setTimeout(() => setAddedAll(false), 2400);
  }

  function handleAddSingle(product: ScoredProduct, event: React.MouseEvent): void {
    event.preventDefault();
    event.stopPropagation();
    add(product, 1, defaultSizeFor(product.category));
    setAddedId(product.id);
    toast.success(`Added ${product.name} to your bag`);
    window.setTimeout(() => setAddedId(null), 1800);
  }

  return (
    <div className="overflow-hidden rounded-2xl border bg-card/60 shadow-xs backdrop-blur-xs">
      {/* Header bar */}
      <div className="flex items-center justify-between border-b bg-muted/40 px-3.5 py-2.5">
        <div className="flex items-center gap-2">
          <div className="flex size-6 items-center justify-center rounded-full bg-primary/10 text-primary">
            <Sparkles className="size-3.5" />
          </div>
          <div>
            <p className="font-display text-xs font-semibold tracking-tight">
              Curated Look
            </p>
            <p className="text-[11px] text-muted-foreground">
              {products.length} coordinating pieces
            </p>
          </div>
        </div>

        <div className="text-right">
          <span className="text-xs font-semibold tabular-nums">
            {formatPrice(totalPrice)}
          </span>
          <p className="text-[10px] text-muted-foreground">look total</p>
        </div>
      </div>

      {/* Color Harmony Palette */}
      <div className="flex items-center justify-between border-b px-3.5 py-2 text-[11px] text-muted-foreground">
        <span>Palette harmony</span>
        <div className="flex items-center gap-1.5">
          {uniqueColors.map((color) => (
            <span
              key={color}
              className="size-3.5 rounded-full border shadow-2xs"
              style={{ backgroundColor: swatchFor(color) }}
              title={color}
              aria-label={`Color swatch: ${color}`}
            />
          ))}
        </div>
      </div>

      {/* Layered Items List */}
      <ul className="divide-y divide-border/60">
        {products.map((product) => {
          const isItemAdded = addedId === product.id;
          return (
            <li
              key={product.id}
              className="group/garment relative flex items-center gap-3 p-2.5 transition-colors hover:bg-muted/30"
            >
              <div className="relative aspect-4/5 w-14 shrink-0 overflow-hidden rounded-lg bg-sand">
                <Image
                  src={product.image_url}
                  alt={product.name}
                  fill
                  sizes="64px"
                  className="object-cover transition-transform duration-300 group-hover/garment:scale-105"
                />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="rounded-sm bg-sand px-1.5 py-0.5 text-[10px] font-medium text-foreground/80">
                    {roleLabelFor(product.category)}
                  </span>
                  <span className="text-[11px] text-muted-foreground capitalize">
                    {product.color}
                  </span>
                </div>

                <h4 className="truncate text-xs font-medium text-foreground">
                  <Link
                    href={`/products/${toSlug(product.name)}`}
                    onClick={onSelect}
                    className="after:absolute after:inset-0 after:content-['']"
                  >
                    {product.name}
                  </Link>
                </h4>

                <p className="text-xs font-semibold tabular-nums">
                  {formatPrice(product.price)}
                </p>
              </div>

              {/* Individual add button above the stretched link */}
              <button
                type="button"
                onClick={(event) => handleAddSingle(product, event)}
                aria-label={`Add ${product.name} to bag`}
                className="relative z-10 flex size-8 shrink-0 items-center justify-center rounded-full border bg-background text-muted-foreground shadow-2xs transition-colors hover:border-primary hover:bg-primary hover:text-primary-foreground focus-visible:ring-2 focus-visible:outline-none"
              >
                {isItemAdded ? (
                  <Check className="size-3.5 text-primary" />
                ) : (
                  <Plus className="size-3.5" />
                )}
              </button>
            </li>
          );
        })}
      </ul>

      {/* Action Footer */}
      <div className="p-2.5 bg-muted/20">
        <Button
          type="button"
          onClick={handleAddAll}
          className="h-9 w-full gap-2 text-xs font-medium"
        >
          {addedAll ? (
            <>
              <Check className="size-3.5" /> Look Added to Bag
            </>
          ) : (
            <>
              <ShoppingBag className="size-3.5" /> Add Complete Look to Bag
            </>
          )}
        </Button>
      </div>
    </div>
  );
}

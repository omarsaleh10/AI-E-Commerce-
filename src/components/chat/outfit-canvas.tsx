"use client";

import {
  Check,
  Heart,
  Plus,
  RefreshCw,
  ShoppingBag,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
import { toast } from "sonner";

import { useCart } from "@/components/cart/cart-provider";
import { useWishlist } from "@/components/wishlist/wishlist-provider";
import { Button } from "@/components/ui/button";
import { swatchFor } from "@/lib/colors";
import { formatPrice } from "@/lib/format";
import { defaultSizeFor, hasSizeChoice, sizesFor } from "@/lib/sizes";
import { toSlug } from "@/lib/slug";
import {
  productSchema,
  type Category,
  type Product,
  type ScoredProduct,
} from "@/lib/types";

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
  products: initialProducts,
  onSelect,
}: {
  products: readonly ScoredProduct[];
  onSelect?: () => void;
}) {
  const { add } = useCart();
  const { has: isSaved, toggle: toggleWishlist } = useWishlist();

  const [items, setItems] = useState<Product[]>(() => [...initialProducts]);
  const [sizes, setSizes] = useState<Record<string, string>>(() => {
    const map: Record<string, string> = {};
    for (const item of initialProducts) {
      map[item.id] = defaultSizeFor(item.category);
    }
    return map;
  });
  const [swappingIndex, setSwappingIndex] = useState<number | null>(null);
  const [addedAll, setAddedAll] = useState(false);
  const [addedId, setAddedId] = useState<string | null>(null);

  const categoryCache = useRef<Partial<Record<Category, Product[]>>>({});

  if (items.length === 0) return null;

  const totalPrice = items.reduce((sum, item) => sum + item.price, 0);
  const uniqueColors = Array.from(
    new Set(items.map((item) => item.color.toLowerCase())),
  );
  const allSaved = items.every((item) => isSaved(item.id));

  function sizeForItem(item: Product): string {
    return sizes[item.id] ?? defaultSizeFor(item.category);
  }

  async function handleSwap(index: number): Promise<void> {
    const current = items[index];
    if (!current || swappingIndex !== null) return;

    setSwappingIndex(index);
    try {
      let pool = categoryCache.current[current.category];
      if (!pool) {
        const res = await fetch(
          `/api/products?category=${encodeURIComponent(current.category)}`,
        );
        if (res.ok) {
          const body: unknown = await res.json();
          const raw =
            typeof body === "object" && body !== null && "products" in body
              ? (body as { products: unknown }).products
              : [];
          pool = productSchema.array().parse(Array.isArray(raw) ? raw : []);
          categoryCache.current[current.category] = pool;
        }
      }

      if (!pool || pool.length <= 1) {
        toast("No other pieces in this category to swap");
        return;
      }

      const usedOtherIds = new Set(
        items.filter((_, i) => i !== index).map((p) => p.id),
      );
      const candidates = pool.filter((p) => !usedOtherIds.has(p.id));
      if (candidates.length <= 1) {
        toast("No other pieces in this category to swap");
        return;
      }

      const currentIdx = candidates.findIndex((p) => p.id === current.id);
      const next = candidates[(currentIdx + 1) % candidates.length];
      if (!next) return;

      setItems((prev) => prev.map((p, i) => (i === index ? next : p)));
      setSizes((prev) => ({
        ...prev,
        [next.id]: prev[next.id] ?? defaultSizeFor(next.category),
      }));
    } catch {
      toast("Could not load alternative pieces right now");
    } finally {
      setSwappingIndex(null);
    }
  }

  function handleAddAll(): void {
    for (const item of items) {
      add(item, 1, sizeForItem(item));
    }
    setAddedAll(true);
    toast(`Added complete look (${String(items.length)} pieces) to bag`);
    window.setTimeout(() => setAddedAll(false), 2400);
  }

  function handleSaveLook(): void {
    let addedCount = 0;
    for (const item of items) {
      if (!isSaved(item.id)) {
        toggleWishlist(item);
        addedCount += 1;
      }
    }
    if (addedCount > 0) {
      toast(`Saved ${String(addedCount)} pieces to your wishlist`);
    } else {
      toast("All pieces in this look are already saved");
    }
  }

  function handleAddSingle(product: Product, event: React.MouseEvent): void {
    event.preventDefault();
    event.stopPropagation();
    const chosenSize = sizeForItem(product);
    add(product, 1, chosenSize);
    setAddedId(product.id);
    toast(`Added ${product.name} to bag`, {
      description: hasSizeChoice(product.category)
        ? `Size ${chosenSize}`
        : undefined,
    });
    window.setTimeout(() => setAddedId(null), 1800);
  }

  return (
    <div className="overflow-hidden rounded-xl border bg-card">
      {/* Header bar */}
      <div className="flex items-center justify-between border-b bg-muted/40 px-3.5 py-2.5">
        <div>
          <p className="font-display text-sm font-semibold tracking-tight">
            Curated Look
          </p>
          <p className="text-[11px] text-muted-foreground">
            {items.length} coordinating pieces · swap any piece below
          </p>
        </div>

        <div className="text-right">
          <span className="font-mono text-xs font-semibold tabular-nums">
            {formatPrice(totalPrice)}
          </span>
          <p className="text-[10px] text-muted-foreground">look total</p>
        </div>
      </div>

      {/* Color Harmony Palette */}
      <div className="flex items-center justify-between border-b px-3.5 py-2 text-[11px] text-muted-foreground">
        <span>Palette</span>
        <div className="flex items-center gap-1.5">
          {uniqueColors.map((color) => (
            <span
              key={color}
              className="size-3.5 rounded-full border"
              style={{ backgroundColor: swatchFor(color) }}
              title={color}
              aria-label={`Color swatch: ${color}`}
            />
          ))}
        </div>
      </div>

      {/* Layered Items List */}
      <ul className="divide-y divide-border/60">
        {items.map((product, index) => {
          const isItemAdded = addedId === product.id;
          const isSwapping = swappingIndex === index;
          const sizeOptions = sizesFor(product.category);
          const showSizeSelect = hasSizeChoice(product.category);
          const selectedSize = sizeForItem(product);

          return (
            <li
              key={`${product.id}-${String(index)}`}
              className="group/garment relative flex items-center gap-3 p-2.5 transition-colors hover:bg-muted/25"
            >
              <div className="relative aspect-4/5 w-14 shrink-0 overflow-hidden rounded-md bg-sand">
                <Image
                  src={product.image_url}
                  alt={product.name}
                  fill
                  sizes="64px"
                  className="object-cover transition-transform duration-300 group-hover/garment:scale-[1.03]"
                />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="rounded-sm bg-sand px-1.5 py-0.5 text-[10px] font-medium text-foreground/80">
                    {roleLabelFor(product.category)}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground capitalize">
                    <span
                      className="size-2 rounded-full border"
                      style={{ backgroundColor: swatchFor(product.color) }}
                      aria-hidden="true"
                    />
                    {product.color}
                  </span>
                </div>

                <h4 className="mt-0.5 truncate text-xs font-medium text-foreground">
                  <Link
                    href={`/products/${toSlug(product.name)}`}
                    onClick={onSelect}
                    className="after:absolute after:inset-0 after:content-['']"
                  >
                    {product.name}
                  </Link>
                </h4>

                <div className="mt-1 flex items-center gap-2">
                  <span className="font-mono text-xs font-medium tabular-nums">
                    {formatPrice(product.price)}
                  </span>

                  {showSizeSelect && (
                    <select
                      value={selectedSize}
                      onChange={(e) => {
                        e.stopPropagation();
                        setSizes((prev) => ({
                          ...prev,
                          [product.id]: e.target.value,
                        }));
                      }}
                      onClick={(e) => e.stopPropagation()}
                      aria-label={`Size for ${product.name}`}
                      className="relative z-10 h-6 rounded border bg-background px-1.5 font-mono text-[10px] text-foreground outline-none focus-visible:ring-1 focus-visible:ring-ring"
                    >
                      {sizeOptions.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              </div>

              {/* Swap + Add controls above stretched link */}
              <div className="relative z-10 flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    void handleSwap(index);
                  }}
                  disabled={swappingIndex !== null}
                  title="Swap for another piece in this category"
                  aria-label={`Swap ${product.name}`}
                  className="flex size-7 items-center justify-center rounded-md border bg-background text-muted-foreground transition-colors hover:border-foreground/40 hover:text-foreground disabled:opacity-50"
                >
                  <RefreshCw
                    className={`size-3 ${isSwapping ? "animate-spin" : ""}`}
                  />
                </button>
                <button
                  type="button"
                  onClick={(event) => handleAddSingle(product, event)}
                  aria-label={`Add ${product.name} to bag`}
                  className="flex size-7 items-center justify-center rounded-md border bg-background text-muted-foreground transition-colors hover:border-primary hover:bg-primary hover:text-primary-foreground focus-visible:ring-2 focus-visible:outline-none"
                >
                  {isItemAdded ? (
                    <Check className="size-3.5 text-primary" />
                  ) : (
                    <Plus className="size-3.5" />
                  )}
                </button>
              </div>
            </li>
          );
        })}
      </ul>

      {/* Action Footer */}
      <div className="flex items-center gap-2 border-t bg-muted/20 p-2.5">
        <Button
          type="button"
          onClick={handleAddAll}
          className="h-9 flex-1 gap-2 text-xs font-medium"
        >
          {addedAll ? (
            <>
              <Check className="size-3.5" /> Look added to bag
            </>
          ) : (
            <>
              <ShoppingBag className="size-3.5" /> Add complete look
            </>
          )}
        </Button>

        <Button
          type="button"
          variant="outline"
          onClick={handleSaveLook}
          aria-label="Save look to wishlist"
          title={allSaved ? "All pieces saved" : "Save look to wishlist"}
          className="h-9 gap-1.5 px-3 text-xs"
        >
          <Heart
            className={`size-3.5 ${allSaved ? "fill-clay text-clay" : ""}`}
          />
          <span className="max-sm:sr-only">
            {allSaved ? "Saved" : "Save"}
          </span>
        </Button>
      </div>
    </div>
  );
}

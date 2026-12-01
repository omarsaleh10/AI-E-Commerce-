"use client";

import { Check, Heart, Plus } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";

import { useCart } from "@/components/cart/cart-provider";
import { useWishlist } from "@/components/wishlist/wishlist-provider";
import { swatchFor } from "@/lib/colors";
import { formatPrice } from "@/lib/format";
import { defaultSizeFor, hasSizeChoice } from "@/lib/sizes";
import { toSlug } from "@/lib/slug";
import { type ScoredProduct } from "@/lib/types";

function ProductTile({
  product,
  onSelect,
  featured = false,
}: {
  product: ScoredProduct;
  onSelect?: () => void;
  featured?: boolean;
}) {
  const { add } = useCart();
  const { has, toggle } = useWishlist();
  const [added, setAdded] = useState(false);
  const saved = has(product.id);

  function handleQuickAdd(event: React.MouseEvent): void {
    event.preventDefault();
    event.stopPropagation();
    const size = defaultSizeFor(product.category);
    add(product, 1, size);
    setAdded(true);
    toast(`Added ${product.name} to cart`, {
      description: hasSizeChoice(product.category) ? `Size ${size}` : undefined,
    });
    window.setTimeout(() => setAdded(false), 1600);
  }

  function handleWishlist(event: React.MouseEvent): void {
    event.preventDefault();
    event.stopPropagation();
    toggle(product);
  }

  return (
    <div className="group/item relative">
      <div className="relative aspect-4/5 w-full overflow-hidden rounded-lg bg-sand">
        <Image
          src={product.image_url}
          alt={product.name}
          fill
          sizes={featured ? "220px" : "128px"}
          className="object-cover transition-transform duration-300 group-hover/item:scale-[1.04]"
        />

        <button
          type="button"
          onClick={handleWishlist}
          aria-label={
            saved
              ? `Remove ${product.name} from wishlist`
              : `Save ${product.name}`
          }
          className="absolute top-1.5 left-1.5 z-20 flex size-6 items-center justify-center rounded-full bg-background/85 text-foreground backdrop-blur-xs transition-opacity opacity-0 group-hover/item:opacity-100 focus-visible:opacity-100 max-sm:opacity-100"
        >
          <Heart
            className={`size-3 ${saved ? "fill-clay text-clay" : ""}`}
          />
        </button>

        <button
          type="button"
          onClick={handleQuickAdd}
          aria-label={`Quick add ${product.name}`}
          className="absolute right-1.5 bottom-1.5 z-20 flex size-7 items-center justify-center rounded-full bg-background/90 text-foreground shadow-xs backdrop-blur-xs transition-all hover:bg-primary hover:text-primary-foreground opacity-0 group-hover/item:opacity-100 focus-visible:opacity-100 max-sm:opacity-100"
        >
          {added ? (
            <Check className="size-3.5 text-primary group-hover:text-primary-foreground" />
          ) : (
            <Plus className="size-3.5" />
          )}
        </button>
      </div>

      <Link
        href={`/products/${toSlug(product.name)}`}
        onClick={onSelect}
        className="mt-1.5 block after:absolute after:inset-0 after:z-10 after:content-['']"
      >
        <p
          className={`line-clamp-2 leading-snug ${featured ? "text-sm font-medium" : "text-xs font-medium"}`}
        >
          {product.name}
        </p>
        <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground capitalize tabular-nums">
          <span
            className="size-2 shrink-0 rounded-full border"
            style={{ backgroundColor: swatchFor(product.color) }}
            aria-hidden="true"
          />
          {featured ? `${product.color} · ` : ""}
          <span className="font-mono text-[11px]">{formatPrice(product.price)}</span>
        </p>
      </Link>
    </div>
  );
}

export function ProductCarousel({
  products,
  alternatives = [],
  onSelect,
}: {
  products: readonly ScoredProduct[];
  alternatives?: readonly ScoredProduct[];
  onSelect?: () => void;
}) {
  if (products.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        Nothing in the catalogue matched that closely.
      </p>
    );
  }

  const featured = alternatives.length > 0 && products.length === 1;

  return (
    <div className="flex flex-col gap-3">
      {featured ? (
        <div className="w-44">
          <ProductTile product={products[0]!} onSelect={onSelect} featured />
        </div>
      ) : (
        <ul className="no-scrollbar -mx-1 flex snap-x snap-mandatory gap-3 overflow-x-auto px-1 pb-1">
          {products.map((product) => (
            <li key={product.id} className="w-32 shrink-0 snap-start">
              <ProductTile product={product} onSelect={onSelect} />
            </li>
          ))}
        </ul>
      )}

      {alternatives.length > 0 && (
        <div className="space-y-1.5">
          <p className="text-xs text-muted-foreground">Also consider</p>
          <ul className="no-scrollbar -mx-1 flex snap-x snap-mandatory gap-3 overflow-x-auto px-1 pb-1">
            {alternatives.map((product) => (
              <li key={product.id} className="w-28 shrink-0 snap-start">
                <ProductTile product={product} onSelect={onSelect} />
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

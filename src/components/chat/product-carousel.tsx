"use client";

import Image from "next/image";
import Link from "next/link";

import { formatPrice } from "@/lib/format";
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
  return (
    <Link
      href={`/products/${toSlug(product.name)}`}
      onClick={onSelect}
      className="group/item block"
    >
      <div
        className={`relative overflow-hidden rounded-lg bg-sand ${featured ? "aspect-4/5 w-full" : "aspect-4/5 w-full"}`}
      >
        <Image
          src={product.image_url}
          alt={product.name}
          fill
          sizes={featured ? "220px" : "128px"}
          className="object-cover transition-transform duration-300 group-hover/item:scale-105"
        />
      </div>
      <p
        className={`mt-1.5 line-clamp-2 leading-snug ${featured ? "text-sm font-medium" : "text-xs font-medium"}`}
      >
        {product.name}
      </p>
      <p className="text-xs text-muted-foreground capitalize tabular-nums">
        {featured ? `${product.color} · ` : ""}
        {formatPrice(product.price)}
      </p>
    </Link>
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

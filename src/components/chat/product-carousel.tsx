"use client";

import Image from "next/image";
import Link from "next/link";

import { formatPrice } from "@/lib/format";
import { toSlug } from "@/lib/slug";
import { type ScoredProduct } from "@/lib/types";

export function ProductCarousel({
  products,
  onSelect,
}: {
  products: readonly ScoredProduct[];
  onSelect?: () => void;
}) {
  if (products.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        Nothing in the catalogue matched that closely.
      </p>
    );
  }

  return (
    <ul className="no-scrollbar -mx-1 flex snap-x snap-mandatory gap-3 overflow-x-auto px-1 pb-1">
      {products.map((product) => (
        <li key={product.id} className="w-32 shrink-0 snap-start">
          <Link
            href={`/products/${toSlug(product.name)}`}
            onClick={onSelect}
            className="group/item block"
          >
            <div className="relative aspect-4/5 w-full overflow-hidden rounded-lg bg-sand">
              <Image
                src={product.image_url}
                alt={product.name}
                fill
                sizes="128px"
                className="object-cover transition-transform duration-300 group-hover/item:scale-105"
              />
            </div>
            <p className="mt-1.5 line-clamp-2 text-xs font-medium leading-snug">
              {product.name}
            </p>
            <p className="text-xs text-muted-foreground tabular-nums">
              {formatPrice(product.price)}
            </p>
          </Link>
        </li>
      ))}
    </ul>
  );
}

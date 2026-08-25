import { ArrowRight } from "lucide-react";
import Link from "next/link";

import { ProductCard } from "@/components/product-card";
import { type Product } from "@/lib/types";

/**
 * A horizontally scrolling row on small screens that becomes a plain grid once
 * there is room, so the landing page never hides products behind a swipe.
 */
export function ProductRail({
  title,
  description,
  products,
  href,
  linkLabel = "View all",
}: {
  title: string;
  description?: string;
  products: readonly Product[];
  href?: string;
  linkLabel?: string;
}) {
  if (products.length === 0) return null;

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1.5">
          <h2 className="font-display text-2xl font-semibold sm:text-3xl">
            {title}
          </h2>
          {description && (
            <p className="max-w-lg text-sm text-muted-foreground">
              {description}
            </p>
          )}
        </div>

        {href && (
          <Link
            href={href}
            className="group/link flex items-center gap-1 text-sm font-medium transition-colors hover:text-primary"
          >
            {linkLabel}
            <ArrowRight className="size-3.5 transition-transform group-hover/link:translate-x-0.5" />
          </Link>
        )}
      </div>

      <ul className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-x-4 sm:gap-y-8 sm:overflow-visible sm:px-0 lg:grid-cols-4">
        {products.map((product) => (
          <li
            key={product.id}
            className="w-44 shrink-0 snap-start sm:w-auto sm:shrink"
          >
            <ProductCard product={product} />
          </li>
        ))}
      </ul>
    </section>
  );
}

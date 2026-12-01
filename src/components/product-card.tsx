import Image from "next/image";
import Link from "next/link";

import { AddToCartButton } from "@/components/cart/add-to-cart-button";
import { QuickSizeBar } from "@/components/product/quick-size-bar";
import { QuickViewButton } from "@/components/product/quick-view-dialog";
import { WishlistButton } from "@/components/wishlist/wishlist-button";
import { swatchFor } from "@/lib/colors";
import { formatPrice } from "@/lib/format";
import { toSlug } from "@/lib/slug";
import { type Product } from "@/lib/types";

export function ProductCard({
  product,
  priority = false,
}: {
  product: Product;
  priority?: boolean;
}) {
  const slug = toSlug(product.name);

  return (
    <article className="group/product relative flex flex-col">
      <div
        className="relative aspect-4/5 w-full overflow-hidden rounded-xl bg-sand"
        style={{ viewTransitionName: `product-img-${slug}` }}
      >
        <Image
          src={product.image_url}
          alt={product.name}
          fill
          priority={priority}
          sizes="(min-width: 1280px) 22vw, (min-width: 768px) 30vw, 50vw"
          className="object-cover transition-transform duration-500 ease-out group-hover/product:scale-[1.03]"
        />

        <div className="absolute top-2.5 left-2.5 z-20 opacity-0 transition-opacity duration-200 group-hover/product:opacity-100 focus-within:opacity-100 max-sm:opacity-100">
          <WishlistButton product={product} />
        </div>

        <div className="absolute top-2.5 right-2.5 z-20 hidden opacity-0 transition-opacity duration-200 group-hover/product:opacity-100 focus-within:opacity-100 sm:block">
          <QuickViewButton product={product} />
        </div>

        {/* Desktop: quiet editorial quick-size bar rises on hover */}
        <div className="pointer-events-none absolute inset-x-2 bottom-2 z-20 hidden translate-y-1.5 opacity-0 transition-all duration-200 group-hover/product:translate-y-0 group-hover/product:opacity-100 focus-within:translate-y-0 focus-within:opacity-100 sm:block">
          <QuickSizeBar product={product} />
        </div>

        {/* Mobile: compact quick-add icon button */}
        <div className="absolute right-2.5 bottom-2.5 z-20 sm:hidden">
          <AddToCartButton product={product} size="quick" />
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-1 pt-3">
        <div className="flex items-baseline justify-between gap-3">
          <h3 className="text-sm font-medium leading-snug">
            <Link
              href={`/products/${slug}`}
              className="after:absolute after:inset-0 after:z-10 after:content-['']"
            >
              {product.name}
            </Link>
          </h3>
          <span className="font-mono text-xs font-medium tabular-nums">
            {formatPrice(product.price)}
          </span>
        </div>

        <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5 capitalize">
            <span
              className="size-2.5 shrink-0 rounded-full border"
              style={{ backgroundColor: swatchFor(product.color) }}
              aria-hidden="true"
            />
            {product.color}
          </span>

          {product.tags.length > 0 && (
            <span className="hidden truncate text-[11px] text-muted-foreground/80 opacity-0 transition-opacity duration-200 group-hover/product:opacity-100 sm:inline">
              {product.tags.slice(0, 2).join(" · ")}
            </span>
          )}
        </div>
      </div>
    </article>
  );
}

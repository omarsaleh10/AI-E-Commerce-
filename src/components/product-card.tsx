import Image from "next/image";
import Link from "next/link";

import { AddToCartButton } from "@/components/cart/add-to-cart-button";
import { WishlistButton } from "@/components/wishlist/wishlist-button";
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
  return (
    <article className="group/product relative flex flex-col">
      <div className="relative aspect-4/5 w-full overflow-hidden rounded-xl bg-sand">
        <Image
          src={product.image_url}
          alt={product.name}
          fill
          priority={priority}
          sizes="(min-width: 1280px) 22vw, (min-width: 768px) 30vw, 50vw"
          className="object-cover transition-transform duration-500 ease-out group-hover/product:scale-[1.04]"
        />

        <div className="absolute top-2.5 left-2.5 z-20 opacity-0 transition-opacity duration-200 group-hover/product:opacity-100 focus-within:opacity-100 max-sm:opacity-100">
          <WishlistButton product={product} />
        </div>

        {/* Sits above the stretched link so the quick-add stays clickable. */}
        <div className="absolute right-2.5 bottom-2.5 z-20 opacity-0 transition-opacity duration-200 group-hover/product:opacity-100 focus-within:opacity-100 max-sm:opacity-100">
          <AddToCartButton product={product} size="quick" />
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-1 pt-3">
        <div className="flex items-baseline justify-between gap-3">
          <h3 className="text-sm font-medium">
            <Link
              href={`/products/${toSlug(product.name)}`}
              className="after:absolute after:inset-0 after:z-10 after:content-['']"
            >
              {product.name}
            </Link>
          </h3>
          <span className="text-sm font-medium tabular-nums">
            {formatPrice(product.price)}
          </span>
        </div>
        <p className="text-xs text-muted-foreground capitalize">
          {product.color}
        </p>
      </div>
    </article>
  );
}

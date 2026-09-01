"use client";

import { Heart } from "lucide-react";

import { useWishlist } from "@/components/wishlist/wishlist-provider";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { type Product } from "@/lib/types";

export function WishlistButton({
  product,
  className,
}: {
  product: Product;
  className?: string;
}) {
  const { has, toggle } = useWishlist();
  const saved = has(product.id);

  return (
    <Button
      type="button"
      variant="secondary"
      size="icon"
      onClick={() => toggle(product)}
      aria-pressed={saved}
      aria-label={
        saved ? `Remove ${product.name} from saved` : `Save ${product.name}`
      }
      className={cn(
        "size-9 rounded-full bg-background/90 shadow-sm backdrop-blur-sm hover:bg-background",
        className,
      )}
    >
      <Heart
        className={cn("size-4", saved && "fill-clay text-clay")}
      />
    </Button>
  );
}

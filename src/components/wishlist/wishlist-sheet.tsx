"use client";

import { Heart, ShoppingBag } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";

import { useCart } from "@/components/cart/cart-provider";
import { useWishlist } from "@/components/wishlist/wishlist-provider";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { getPublicSupabaseEnv } from "@/lib/supabase/public-env";
import { formatPrice } from "@/lib/format";
import { toSlug } from "@/lib/slug";

export function WishlistSheet() {
  const { products, count, synced, remove } = useWishlist();
  const { add } = useCart();
  const [open, setOpen] = useState(false);
  const authAvailable = getPublicSupabaseEnv() !== null;

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        render={
          <Button
            variant="ghost"
            size="icon"
            className="relative"
            aria-label={
              count === 0
                ? "Saved pieces, empty"
                : count === 1
                  ? "Saved pieces, 1 item"
                  : `Saved pieces, ${String(count)} items`
            }
          />
        }
      >
        <Heart className="size-4.5" />
        {count > 0 && (
          <span className="absolute -top-0.5 -right-0.5 flex size-4.5 items-center justify-center rounded-full bg-clay text-[10px] font-semibold text-clay-foreground tabular-nums">
            {count > 9 ? "9+" : count}
          </span>
        )}
      </SheetTrigger>

      <SheetContent className="w-full sm:max-w-md">
        <SheetHeader>
          <SheetTitle className="font-display text-lg">
            {count === 0 ? "Saved" : `Saved (${String(count)})`}
          </SheetTitle>
        </SheetHeader>

        {products.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
            <div className="flex size-14 items-center justify-center rounded-full bg-muted">
              <Heart className="size-6 text-muted-foreground" />
            </div>
            <div className="space-y-1">
              <p className="font-medium">Nothing saved yet</p>
              <p className="text-sm text-muted-foreground">
                Tap the heart on a piece you might want later. It stays on this
                device until you sign in.
              </p>
            </div>
            {authAvailable && !synced && (
              <Button
                variant="outline"
                onClick={() => setOpen(false)}
                render={<Link href="/login?next=/account" />}
                className="h-10 px-5"
              >
                Sign in to sync
              </Button>
            )}
            <Button
              onClick={() => setOpen(false)}
              render={<Link href="/shop" />}
              className="h-10 px-5"
              variant={authAvailable && !synced ? "ghost" : "default"}
            >
              Browse the catalogue
            </Button>
          </div>
        ) : (
          <>
            <ul className="min-h-0 flex-1 divide-y overflow-y-auto px-4">
              {products.map((product) => (
                <li key={product.id} className="flex gap-3 py-4">
                  <Link
                    href={`/products/${toSlug(product.name)}`}
                    onClick={() => setOpen(false)}
                    className="relative size-20 shrink-0 overflow-hidden rounded-md bg-sand"
                  >
                    <Image
                      src={product.image_url}
                      alt={product.name}
                      fill
                      sizes="80px"
                      className="object-cover"
                    />
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col gap-2">
                    <Link
                      href={`/products/${toSlug(product.name)}`}
                      onClick={() => setOpen(false)}
                      className="text-sm font-medium hover:underline"
                    >
                      {product.name}
                    </Link>
                    <p className="text-xs text-muted-foreground tabular-nums">
                      {formatPrice(product.price)}
                    </p>
                    <div className="mt-auto flex items-center gap-2">
                      <Button
                        size="sm"
                        className="h-8"
                        onClick={() => {
                          add(product);
                          setOpen(false);
                        }}
                      >
                        <ShoppingBag className="size-3.5" />
                        Add to cart
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 text-muted-foreground"
                        onClick={() => remove(product.id)}
                      >
                        Remove
                      </Button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            <div className="border-t p-4">
              {synced ? (
                <p className="text-xs text-muted-foreground">
                  Saved to your account
                </p>
              ) : authAvailable ? (
                <Button
                  variant="outline"
                  className="h-10 w-full"
                  onClick={() => setOpen(false)}
                  render={<Link href="/login?next=/account" />}
                >
                  Sign in to keep these across devices
                </Button>
              ) : null}
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}

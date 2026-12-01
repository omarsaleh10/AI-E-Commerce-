"use client";

import { Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";

import { useCart } from "@/components/cart/cart-provider";
import { CheckoutReceiptDialog } from "@/components/cart/checkout-receipt-dialog";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { formatPrice } from "@/lib/format";
import { cartLineKey } from "@/lib/sizes";
import { toSlug } from "@/lib/slug";
import { getPublicSupabaseEnv } from "@/lib/supabase/public-env";

const FREE_SHIPPING_THRESHOLD = 150;

export function CartSheet() {
  const { lines, count, subtotal, synced, setQuantity, remove } = useCart();
  const [open, setOpen] = useState(false);
  const [receiptOpen, setReceiptOpen] = useState(false);
  const authAvailable = getPublicSupabaseEnv() !== null;

  const remaining = FREE_SHIPPING_THRESHOLD - subtotal;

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
                ? "Cart, empty"
                : count === 1
                  ? "Cart, 1 item"
                  : `Cart, ${String(count)} items`
            }
          />
        }
      >
        <ShoppingBag className="size-4.5" />
        {count > 0 && (
          <span className="absolute -top-0.5 -right-0.5 flex size-4.5 items-center justify-center rounded-full bg-clay text-[10px] font-semibold text-clay-foreground tabular-nums">
            {count > 9 ? "9+" : count}
          </span>
        )}
      </SheetTrigger>

      <SheetContent className="w-full sm:max-w-md">
        <SheetHeader>
          <SheetTitle className="font-display text-lg">
            {count === 0 ? "Your cart" : `Your cart (${String(count)})`}
          </SheetTitle>
        </SheetHeader>

        {lines.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
            <div className="flex size-14 items-center justify-center rounded-full bg-muted">
              <ShoppingBag className="size-6 text-muted-foreground" />
            </div>
            <div className="space-y-1">
              <p className="font-medium">Your bag is empty</p>
              <p className="text-sm text-muted-foreground">
                So is the warehouse. This is a portfolio demo. Browse the
                catalogue or ask the assistant.
              </p>
            </div>
            {authAvailable && !synced && (
              <Button
                variant="outline"
                onClick={() => setOpen(false)}
                render={<Link href="/login?next=/shop" />}
                className="h-10 px-5"
              >
                Sign in to sync a cart
              </Button>
            )}
            <Button
              onClick={() => setOpen(false)}
              render={<Link href="/shop" />}
              className="h-10 px-5"
            >
              Start shopping
            </Button>
          </div>
        ) : (
          <>
            <ul className="min-h-0 flex-1 divide-y overflow-y-auto px-4">
              {lines.map((line) => (
                <li
                  key={cartLineKey(line.product.id, line.size)}
                  className="flex gap-3 py-4"
                >
                  <Link
                    href={`/products/${toSlug(line.product.name)}`}
                    onClick={() => setOpen(false)}
                    className="relative size-20 shrink-0 overflow-hidden rounded-md bg-sand"
                  >
                    <Image
                      src={line.product.image_url}
                      alt={line.product.name}
                      fill
                      sizes="80px"
                      className="object-cover"
                    />
                  </Link>

                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        href={`/products/${toSlug(line.product.name)}`}
                        onClick={() => setOpen(false)}
                        className="text-sm font-medium hover:underline"
                      >
                        {line.product.name}
                      </Link>
                      <span className="text-sm font-medium tabular-nums">
                        {formatPrice(line.product.price * line.quantity)}
                      </span>
                    </div>

                    <p className="text-xs text-muted-foreground capitalize">
                      {line.product.color} &middot; {line.size}
                    </p>

                    <div className="mt-auto flex items-center gap-1">
                      <Button
                        variant="outline"
                        size="icon-xs"
                        onClick={() =>
                          setQuantity(
                            cartLineKey(line.product.id, line.size),
                            line.quantity - 1,
                          )
                        }
                        aria-label={`Decrease quantity of ${line.product.name}`}
                      >
                        <Minus />
                      </Button>
                      <span className="w-7 text-center text-sm tabular-nums">
                        {line.quantity}
                      </span>
                      <Button
                        variant="outline"
                        size="icon-xs"
                        onClick={() =>
                          setQuantity(
                            cartLineKey(line.product.id, line.size),
                            line.quantity + 1,
                          )
                        }
                        aria-label={`Increase quantity of ${line.product.name}`}
                      >
                        <Plus />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        className="ml-auto text-muted-foreground"
                        onClick={() =>
                          remove(cartLineKey(line.product.id, line.size))
                        }
                        aria-label={`Remove ${line.product.name}`}
                      >
                        <Trash2 />
                      </Button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>

            <div className="space-y-3 border-t p-4">
              {synced ? (
                <p className="text-xs text-muted-foreground">
                  Saved to your account
                </p>
              ) : authAvailable ? (
                <p className="text-xs text-muted-foreground">
                  <Link
                    href="/login?next=/shop"
                    onClick={() => setOpen(false)}
                    className="underline-offset-4 hover:underline"
                  >
                    Sign in
                  </Link>{" "}
                  to keep this cart across devices.
                </p>
              ) : null}
              {remaining > 0 ? (
                <p className="text-xs text-muted-foreground">
                  {formatPrice(remaining)} away from free shipping
                </p>
              ) : (
                <p className="text-xs font-medium text-primary">
                  Free shipping unlocked
                </p>
              )}

              <Separator />

              <div className="flex items-baseline justify-between">
                <span className="text-sm text-muted-foreground">Subtotal</span>
                <span className="font-display text-lg font-semibold tabular-nums">
                  {formatPrice(subtotal)}
                </span>
              </div>

              <Button
                type="button"
                onClick={() => setReceiptOpen(true)}
                className="h-11 w-full text-sm"
              >
                Review demo receipt
              </Button>
            </div>
          </>
        )}
      </SheetContent>
      <CheckoutReceiptDialog
        open={receiptOpen}
        onOpenChange={setReceiptOpen}
        onComplete={() => setOpen(false)}
      />
    </Sheet>
  );
}

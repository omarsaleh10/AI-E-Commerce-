"use client";

import { ArrowRight, Check, Eye, Sparkles } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";

import { useCart } from "@/components/cart/cart-provider";
import { useAssistant } from "@/components/chat/assistant-context";
import { SizePicker } from "@/components/product/size-picker";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { WishlistButton } from "@/components/wishlist/wishlist-button";
import { swatchFor } from "@/lib/colors";
import { formatPrice } from "@/lib/format";
import { defaultSizeFor, hasSizeChoice } from "@/lib/sizes";
import { toSlug } from "@/lib/slug";
import { type Product } from "@/lib/types";

export function QuickViewButton({ product }: { product: Product }) {
  const [open, setOpen] = useState(false);
  const [size, setSize] = useState(() => defaultSizeFor(product.category));
  const [added, setAdded] = useState(false);
  const { add } = useCart();
  const { ask } = useAssistant();

  function handleAdd(): void {
    add(product, 1, size);
    setAdded(true);
    toast(`${product.name} added to cart`, {
      description: hasSizeChoice(product.category) ? `Size ${size}` : undefined,
    });
    window.setTimeout(() => setAdded(false), 1500);
  }

  function handleAskStylist(): void {
    setOpen(false);
    ask(
      `Style a complete outfit around the ${product.name} in ${product.color}.`,
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setOpen(true);
        }}
        aria-label={`Quick view ${product.name}`}
        title="Quick view"
        className="flex size-8 items-center justify-center rounded-full border border-foreground/10 bg-background/85 text-foreground backdrop-blur-xs transition-colors hover:bg-background focus-visible:ring-2 focus-visible:outline-none"
      >
        <Eye className="size-3.5" />
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="overflow-hidden p-0 sm:max-w-2xl">
          <div className="grid sm:grid-cols-2">
            <div className="relative aspect-4/5 w-full bg-sand sm:aspect-auto sm:min-h-96">
              <Image
                src={product.image_url}
                alt={product.name}
                fill
                sizes="(min-width: 640px) 320px, 90vw"
                className="object-cover"
              />
            </div>

            <div className="flex flex-col gap-4 p-5 sm:p-6">
              <div className="space-y-1 pr-6">
                <p className="eyebrow text-[11px] text-muted-foreground">
                  {product.category}
                </p>
                <DialogTitle className="font-display text-xl font-semibold leading-tight">
                  {product.name}
                </DialogTitle>
                <p className="font-mono text-base font-medium tabular-nums">
                  {formatPrice(product.price)}
                </p>
              </div>

              <DialogDescription className="text-xs leading-relaxed text-muted-foreground">
                {product.description}
              </DialogDescription>

              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-xs capitalize">
                  <span
                    className="size-4 rounded-full border"
                    style={{ backgroundColor: swatchFor(product.color) }}
                    aria-hidden="true"
                  />
                  {product.color}
                </span>
                <WishlistButton product={product} />
              </div>

              {product.tags.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {product.tags.slice(0, 5).map((tag) => (
                    <span
                      key={tag}
                      className="rounded-sm border bg-muted/40 px-1.5 py-0.5 text-[10px] text-muted-foreground"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              )}

              <SizePicker
                category={product.category}
                value={size}
                onChange={setSize}
              />

              <div className="mt-auto space-y-2 pt-2">
                <Button onClick={handleAdd} className="h-10 w-full text-xs">
                  {added ? (
                    <>
                      <Check className="size-3.5" /> Added to bag
                    </>
                  ) : (
                    "Add to bag"
                  )}
                </Button>

                <div className="flex items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleAskStylist}
                    className="inline-flex items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground"
                  >
                    <Sparkles className="size-3 text-primary" />
                    Style this piece
                  </button>

                  <Link
                    href={`/products/${toSlug(product.name)}`}
                    onClick={() => setOpen(false)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-foreground underline-offset-4 hover:underline"
                  >
                    Full details
                    <ArrowRight className="size-3" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

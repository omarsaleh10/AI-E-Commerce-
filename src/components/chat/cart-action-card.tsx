"use client";

import { Check, RotateCcw, ShoppingBag, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { useCart } from "@/components/cart/cart-provider";
import { formatPrice } from "@/lib/format";
import { cartLineKey } from "@/lib/sizes";
import { type ManageCartOutput } from "@/lib/ai/schemas";

export function CartActionCard({ output }: { output: ManageCartOutput }) {
  const { add, remove } = useCart();
  const [undone, setUndone] = useState(false);

  if (output.product === null) {
    return (
      <p className="text-xs text-muted-foreground">
        {output.error ?? "Could not update the bag."}
      </p>
    );
  }

  const product = output.product;
  const lineKey = cartLineKey(product.id, output.size);

  function handleUndo(): void {
    if (undone) return;
    if (output.action === "add") {
      remove(lineKey);
      toast(`Removed ${product.name} from cart`);
    } else {
      add(product, output.quantity, output.size);
      toast(`Restored ${product.name} to cart`);
    }
    setUndone(true);
  }

  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border bg-muted/40 px-3 py-2.5 text-xs">
      <div className="flex min-w-0 items-center gap-2">
        <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-background border text-primary">
          {undone ? (
            <RotateCcw className="size-3" />
          ) : output.action === "add" ? (
            <ShoppingBag className="size-3" />
          ) : (
            <Trash2 className="size-3 text-muted-foreground" />
          )}
        </span>
        <div className="min-w-0">
          <p className="truncate font-medium text-foreground">
            {undone
              ? `Undid bag change for ${product.name}`
              : output.action === "add"
                ? `Added ${product.name}`
                : `Removed ${product.name}`}
          </p>
          <p className="text-[11px] text-muted-foreground tabular-nums">
            {output.size} · {formatPrice(product.price)}
          </p>
        </div>
      </div>

      {!undone ? (
        <button
          type="button"
          onClick={handleUndo}
          className="shrink-0 rounded-md border bg-background px-2 py-1 text-[11px] font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          Undo
        </button>
      ) : (
        <span className="flex shrink-0 items-center gap-1 text-[11px] text-muted-foreground">
          <Check className="size-3" /> Reverted
        </span>
      )}
    </div>
  );
}

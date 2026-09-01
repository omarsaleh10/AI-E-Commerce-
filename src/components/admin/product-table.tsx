"use client";

import { Pencil, Trash2 } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import { toast } from "sonner";

import { deleteProductAction, type DeleteState } from "@/app/admin/actions";
import { TrailFormPending } from "@/components/trail-loader";
import { Button } from "@/components/ui/button";
import { swatchFor } from "@/lib/colors";
import { formatPrice } from "@/lib/format";
import { toSlug } from "@/lib/slug";
import { type Product } from "@/lib/types";
import { cn } from "@/lib/utils";

const INITIAL: DeleteState = { error: null };

/** Two clicks rather than a modal: the second click is the confirmation. */
function DeleteButton({ product }: { product: Product }) {
  const [state, formAction, pending] = useActionState(
    deleteProductAction,
    INITIAL,
  );
  const [armed, setArmed] = useState(false);

  useEffect(() => {
    if (state.error !== null) toast.error(state.error);
  }, [state]);

  if (!armed) {
    return (
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={`Delete ${product.name}`}
        onClick={() => setArmed(true)}
      >
        <Trash2 />
      </Button>
    );
  }

  return (
    <form action={formAction} className="flex items-center gap-1">
      <TrailFormPending />
      <input type="hidden" name="id" value={product.id} />
      <Button type="submit" variant="destructive" size="sm" disabled={pending}>
        {pending ? "Deleting…" : "Confirm"}
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={() => setArmed(false)}
      >
        Keep
      </Button>
    </form>
  );
}

export function ProductTable({
  products,
  editingId,
}: {
  products: readonly Product[];
  editingId: string | null;
}) {
  if (products.length === 0) {
    return (
      <p className="rounded-xl border border-dashed px-4 py-10 text-center text-sm text-muted-foreground">
        No products yet. Add the first one above, or run{" "}
        <code className="font-mono">npm run seed</code> to load the sample
        catalogue.
      </p>
    );
  }

  return (
    <ul className="divide-y rounded-xl border">
      {products.map((product) => (
        <li
          key={product.id}
          className={cn(
            "flex items-center gap-3 p-3",
            product.id === editingId && "bg-muted/60",
          )}
        >
          <div className="relative size-12 shrink-0 overflow-hidden rounded-md bg-sand">
            <Image
              src={product.image_url}
              alt=""
              fill
              sizes="48px"
              className="object-cover"
            />
          </div>

          <div className="min-w-0 flex-1">
            <Link
              href={`/products/${toSlug(product.name)}`}
              className="text-sm font-medium hover:underline"
            >
              {product.name}
            </Link>
            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <span
                className="size-2.5 rounded-full border"
                style={{ backgroundColor: swatchFor(product.color) }}
                aria-hidden="true"
              />
              <span className="capitalize">{product.color}</span>
              <span aria-hidden="true">·</span>
              <span>{product.category}</span>
            </p>
          </div>

          <span className="shrink-0 text-sm tabular-nums">
            {formatPrice(product.price)}
          </span>

          <div className="flex shrink-0 items-center gap-0.5">
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`Edit ${product.name}`}
              render={<Link href={`/admin?edit=${product.id}`} scroll={false} />}
            >
              <Pencil />
            </Button>
            <DeleteButton product={product} />
          </div>
        </li>
      ))}
    </ul>
  );
}

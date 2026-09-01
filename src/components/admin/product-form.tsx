"use client";

import { ChevronDown, ImageIcon, Plus, Save, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { saveProductAction } from "@/app/admin/actions";
import { TrailFormPending } from "@/components/trail-loader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { KNOWN_COLORS, swatchFor } from "@/lib/colors";
import {
  IDLE_FORM_STATE,
  MIN_DESCRIPTION,
  type ProductFieldErrors,
  type ProductFormState,
  type ProductFormValues,
} from "@/lib/product-form";
import { CATEGORIES, type Product } from "@/lib/types";
import { cn } from "@/lib/utils";

const CATEGORY_LABELS: Record<string, string> = {
  jackets: "Jackets & coats",
  tops: "Tops & knitwear",
  pants: "Pants & shorts",
  dresses: "Dresses",
  footwear: "Footwear",
  accessories: "Accessories",
  gear: "Bags & gear",
};

function Field({
  name,
  label,
  hint,
  errors,
  children,
}: {
  name: keyof ProductFieldErrors;
  label: string;
  hint?: React.ReactNode;
  errors: ProductFieldErrors;
  children: React.ReactNode;
}) {
  const error = errors[name];

  return (
    <div className="space-y-1.5">
      <label htmlFor={name} className="text-sm font-medium">
        {label}
      </label>
      {children}
      {error === undefined ? (
        hint !== undefined && (
          <p className="text-xs text-muted-foreground">{hint}</p>
        )
      ) : (
        <p className="text-xs text-destructive">{error}</p>
      )}
    </div>
  );
}

function seed(product?: Product): ProductFormValues {
  return {
    name: product?.name ?? "",
    price: product === undefined ? "" : String(product.price),
    category: product?.category ?? "jackets",
    color: product?.color ?? "",
    description: product?.description ?? "",
    image_url: product?.image_url ?? "",
  };
}

/**
 * One form for both adding and editing. `product` being present is the only
 * difference: it seeds the fields and sends the id along, which switches the
 * action from an insert to an update.
 *
 * Every field is controlled because React resets uncontrolled inputs once a
 * form action settles — which would empty the form underneath someone who only
 * mistyped one field. A rejected submit then re-seeds from the values the action
 * echoes back, so a field the browser autofilled without firing a React event
 * survives too.
 */
export function ProductForm({
  product,
  artwork,
}: {
  product?: Product;
  artwork: readonly string[];
}) {
  const [state, formAction, pending] = useActionState(
    saveProductAction,
    IDLE_FORM_STATE,
  );

  const editing = product !== undefined;
  const [values, setValues] = useState(() => seed(product));
  const handled = useRef<ProductFormState | null>(null);

  const set = (field: keyof ProductFormValues, value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
  };

  const written = values.description.trim().length;

  useEffect(() => {
    // `state` is a fresh object per submission, so this fires once per result
    // even though Strict Mode runs the effect twice.
    if (handled.current === state) return;

    handled.current = state;

    if (state.status === "error") {
      if (state.values !== null) setValues(state.values);
      return;
    }

    if (state.status !== "success") return;

    if (state.message !== null) toast.success(state.message);

    // After an edit the fields should keep showing what was just saved; after an
    // add they should be ready for the next product.
    if (!editing) setValues(seed());
  }, [state, editing]);

  return (
    <form action={formAction} className="space-y-6 rounded-xl border p-5 sm:p-6">
      <TrailFormPending />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-xl font-semibold">
          {editing ? `Editing ${product.name}` : "Add a product"}
        </h2>

        {editing && (
          <Button variant="ghost" size="sm" render={<Link href="/admin" />}>
            <X /> Cancel
          </Button>
        )}
      </div>

      {editing && <input type="hidden" name="id" value={product.id} />}

      <div className="grid gap-6 lg:grid-cols-[1fr_16rem]">
        <div className="space-y-5">
          <Field name="name" label="Name" errors={state.errors}>
            <Input
              id="name"
              name="name"
              value={values.name}
              onChange={(event) => set("name", event.target.value)}
              placeholder="Alpine Shell Jacket"
              required
              className="h-9"
              aria-invalid={state.errors.name !== undefined}
            />
          </Field>

          <div className="grid gap-5 sm:grid-cols-2">
            <Field name="price" label="Price (USD)" errors={state.errors}>
              <Input
                id="price"
                name="price"
                type="number"
                min="0.01"
                step="0.01"
                value={values.price}
                onChange={(event) => set("price", event.target.value)}
                placeholder="189"
                required
                className="h-9 tabular-nums"
                aria-invalid={state.errors.price !== undefined}
              />
            </Field>

            <Field name="category" label="Category" errors={state.errors}>
              <div className="relative">
                <select
                  id="category"
                  name="category"
                  value={values.category}
                  onChange={(event) => set("category", event.target.value)}
                  className="h-9 w-full appearance-none rounded-lg border bg-background pr-8 pl-2.5 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40"
                >
                  {CATEGORIES.map((category) => (
                    <option key={category} value={category}>
                      {CATEGORY_LABELS[category] ?? category}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute top-1/2 right-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
              </div>
            </Field>
          </div>

          <Field
            name="color"
            label="Colour"
            hint="Shown on the card and used by the colour filter."
            errors={state.errors}
          >
            <div className="flex items-center gap-2.5">
              <span
                className="size-8 shrink-0 rounded-lg border"
                style={{ backgroundColor: swatchFor(values.color) }}
                aria-hidden="true"
              />
              <Input
                id="color"
                name="color"
                list="known-colors"
                value={values.color}
                onChange={(event) => set("color", event.target.value)}
                placeholder="olive"
                required
                className="h-9"
                aria-invalid={state.errors.color !== undefined}
              />
              <datalist id="known-colors">
                {KNOWN_COLORS.map((known) => (
                  <option key={known} value={known} />
                ))}
              </datalist>
            </div>
          </Field>

          <Field
            name="description"
            label="Description"
            hint={
              <span className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                <span>
                  This is the text semantic search matches against, so describe
                  what it is for, not just what it is.
                </span>
                {written < MIN_DESCRIPTION && (
                  <span className="font-medium text-foreground tabular-nums">
                    {written} / {MIN_DESCRIPTION} characters
                  </span>
                )}
              </span>
            }
            errors={state.errors}
          >
            <textarea
              id="description"
              name="description"
              rows={5}
              value={values.description}
              onChange={(event) => set("description", event.target.value)}
              placeholder="A three-layer waterproof hardshell with pit zips and a helmet-compatible hood, built for exposed ridgelines in driving rain."
              required
              aria-invalid={state.errors.description !== undefined}
              className="w-full resize-y rounded-lg border bg-transparent px-2.5 py-2 text-sm leading-relaxed outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive"
            />
          </Field>
        </div>

        <div className="space-y-3">
          <Field
            name="image_url"
            label="Image"
            hint="An https:// URL, or pick from the artwork below."
            errors={state.errors}
          >
            <Input
              id="image_url"
              name="image_url"
              value={values.image_url}
              onChange={(event) => set("image_url", event.target.value)}
              placeholder="/products/alpine-shell.webp"
              required
              className="h-9 font-mono text-xs"
              aria-invalid={state.errors.image_url !== undefined}
            />
          </Field>

          <div className="relative aspect-4/5 overflow-hidden rounded-lg border bg-sand">
            {values.image_url === "" ? (
              <div className="flex h-full flex-col items-center justify-center gap-2 text-muted-foreground">
                <ImageIcon className="size-6" />
                <span className="text-xs">No image yet</span>
              </div>
            ) : (
              // A plain img: the URL is being typed, and an unreachable one
              // should degrade to a broken preview rather than a 500 from the
              // image optimiser.
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={values.image_url}
                alt=""
                className="size-full object-cover"
              />
            )}
          </div>

          <div className="space-y-1.5">
            <p className="text-xs font-medium text-muted-foreground">
              Artwork in /public/products
            </p>
            <div className="grid max-h-52 grid-cols-4 gap-1.5 overflow-y-auto rounded-lg border p-1.5">
              {artwork.map((src) => (
                <button
                  key={src}
                  type="button"
                  onClick={() => set("image_url", src)}
                  title={src}
                  aria-label={`Use ${src}`}
                  aria-pressed={values.image_url === src}
                  className={cn(
                    "relative aspect-4/5 overflow-hidden rounded-md bg-sand ring-offset-1 transition-[box-shadow] focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                    values.image_url === src && "ring-2 ring-primary",
                  )}
                >
                  <Image
                    src={src}
                    alt=""
                    fill
                    sizes="64px"
                    className="object-cover"
                  />
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 border-t pt-5">
        <Button type="submit" size="lg" disabled={pending}>
          {pending ? (
            "Embedding and saving…"
          ) : editing ? (
            <>
              <Save /> Save changes
            </>
          ) : (
            <>
              <Plus /> Add product
            </>
          )}
        </Button>

        {state.status === "error" && state.message !== null ? (
          <p className="text-sm text-destructive">{state.message}</p>
        ) : (
          <p className="text-xs text-muted-foreground">
            Saving embeds the product so search and the assistant find it right
            away.
          </p>
        )}
      </div>
    </form>
  );
}

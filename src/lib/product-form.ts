import { z } from "zod";

import { CATEGORIES } from "@/lib/types";

/**
 * The admin form contract, shared by the client form and the server action so
 * the field names, limits, and messages cannot drift apart.
 *
 * Deliberately separate from `productSchema`: that describes a row that already
 * exists (it has an id), this describes what a human types into a form.
 */

/** Long enough that the embedding has something to work with. Exported so the
 *  form's live counter counts towards the same number the action enforces. */
export const MIN_DESCRIPTION = 40;

/** A missing field and a blank one read the same to the person filling it in,
 *  so the `error` params cover both rather than leaking zod's type message. */
export const productInputSchema = z.object({
  name: z
    .string({ error: "Give the product a name" })
    .trim()
    .min(3, "Give the product a name of at least 3 characters")
    .max(80, "Keep the name under 80 characters"),
  description: z
    .string({
      error: "Describe the product — this is what semantic search reads",
    })
    .trim()
    .min(
      MIN_DESCRIPTION,
      `Write at least ${String(MIN_DESCRIPTION)} characters — this text is what semantic search matches against`,
    )
    .max(600, "Keep the description under 600 characters"),
  price: z.coerce
    .number({ error: "Enter a price, for example 189 or 189.99" })
    .positive("Price must be greater than zero")
    .max(100_000, "Price must be under $100,000")
    .multipleOf(0.01, "Price can have at most two decimal places"),
  category: z.enum(CATEGORIES, { error: "Choose a category" }),
  color: z
    .string({ error: "Name a colour, for example olive" })
    .trim()
    .min(3, "Name a colour, for example olive")
    .max(24, "Keep the colour under 24 characters")
    .regex(/^[a-z][a-z -]*$/i, "Colours are a word or two, letters only")
    .transform((value) => value.toLowerCase()),
  image_url: z
    .string({ error: "Pick an image or paste an image URL" })
    .trim()
    .min(1, "Pick an image or paste an image URL")
    .refine(
      (value) => value.startsWith("/") || value.startsWith("https://"),
      "Use an https:// URL, or a path like /products/alpine-shell.webp",
    ),
});

export type ProductInput = z.infer<typeof productInputSchema>;

export type ProductFieldErrors = Partial<Record<keyof ProductInput, string>>;

/** The fields as typed, before validation, which is what a rejected form needs
 *  to redisplay. */
export type ProductFormValues = Record<keyof ProductInput, string>;

export type ProductFormState = {
  status: "idle" | "success" | "error";
  message: string | null;
  errors: ProductFieldErrors;
  /** Echoed back on rejection so the form shows what the server actually read,
   *  even if the browser filled a field without React seeing the event. */
  values: ProductFormValues | null;
};

export const IDLE_FORM_STATE: ProductFormState = {
  status: "idle",
  message: null,
  errors: {},
  values: null,
};

function asString(value: FormDataEntryValue | null): string {
  return typeof value === "string" ? value : "";
}

export function readProductValues(formData: FormData): ProductFormValues {
  const category = asString(formData.get("category"));

  return {
    name: asString(formData.get("name")),
    description: asString(formData.get("description")),
    price: asString(formData.get("price")),
    // Anything outside the enum would leave the <select> with no matching
    // option, so fall back rather than echo it.
    category: CATEGORIES.some((known) => known === category)
      ? category
      : CATEGORIES[0],
    color: asString(formData.get("color")),
    image_url: asString(formData.get("image_url")),
  };
}

/**
 * `FormData` values are strings, so an untouched field arrives as `""`. Blanking
 * those to `undefined` lets the schema report "required" instead of complaining
 * that zero is not a positive number.
 */
function readField(formData: FormData, key: keyof ProductInput): unknown {
  const value = formData.get(key);

  if (typeof value !== "string" || value.trim() === "") return undefined;

  return value;
}

export function parseProductForm(
  formData: FormData,
):
  | { success: true; data: ProductInput }
  | { success: false; errors: ProductFieldErrors } {
  const parsed = productInputSchema.safeParse({
    name: readField(formData, "name"),
    description: readField(formData, "description"),
    price: readField(formData, "price"),
    category: readField(formData, "category"),
    color: readField(formData, "color"),
    image_url: readField(formData, "image_url"),
  });

  if (parsed.success) {
    return { success: true, data: parsed.data };
  }

  const errors: ProductFieldErrors = {};

  for (const issue of parsed.error.issues) {
    const field = issue.path[0];

    if (typeof field === "string" && !(field in errors)) {
      errors[field as keyof ProductInput] = issue.message;
    }
  }

  return { success: false, errors };
}

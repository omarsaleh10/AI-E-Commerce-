"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { requireAdmin, signIn, signOut } from "@/lib/admin-auth";
import {
  deleteProduct,
  insertProduct,
  listProductsForAdmin,
  updateProduct,
} from "@/lib/admin-products";
import {
  parseProductForm,
  readProductValues,
  type ProductFormState,
  type ProductInput,
} from "@/lib/product-form";
import { toSlug } from "@/lib/slug";

/**
 * Every mutation starts with `requireAdmin()`. A server action is a public POST
 * endpoint whether or not the page that renders its form was gated.
 */

export type LoginState = { error: string | null };
export type DeleteState = { error: string | null };

function toMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export async function signInAction(
  _previous: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const password = formData.get("password");

  if (typeof password !== "string" || password === "") {
    return { error: "Enter the admin password." };
  }

  if (!(await signIn(password))) {
    // Enough of a pause to make guessing over the network tedious.
    await new Promise((resolve) => setTimeout(resolve, 500));
    return { error: "That password is not correct." };
  }

  redirect("/admin");
}

export async function signOutAction(): Promise<void> {
  await signOut();
  redirect("/admin");
}

/**
 * Product URLs are derived from names (`src/lib/slug.ts`), so two products
 * whose names slugify the same would fight over one URL. Caught here rather
 * than by a database constraint because the slug is not a stored column.
 */
async function findSlugConflict(
  name: string,
  ignoreId: string | null,
): Promise<string | null> {
  const slug = toSlug(name);
  const clash = (await listProductsForAdmin()).find(
    (product) => product.id !== ignoreId && toSlug(product.name) === slug,
  );

  return clash?.name ?? null;
}

async function save(
  id: string | null,
  input: ProductInput,
): Promise<ProductFormState> {
  const conflict = await findSlugConflict(input.name, id);

  if (conflict !== null) {
    return {
      status: "error",
      message: null,
      errors: { name: `“${conflict}” already uses this URL. Pick another name.` },
      values: null,
    };
  }

  const product =
    id === null ? await insertProduct(input) : await updateProduct(id, input);

  // A catalogue change touches the home page, the shop, every product page, and
  // the assistant's search results, so the whole tree is refreshed.
  revalidatePath("/", "layout");

  return {
    status: "success",
    message:
      id === null
        ? `Added ${product.name} to the catalogue.`
        : `Saved changes to ${product.name}.`,
    errors: {},
    values: null,
  };
}

export async function saveProductAction(
  _previous: ProductFormState,
  formData: FormData,
): Promise<ProductFormState> {
  await requireAdmin();

  // Attached to every rejection so the form redisplays exactly what was
  // submitted rather than whatever the client happened to be holding.
  const values = readProductValues(formData);
  const parsed = parseProductForm(formData);

  if (!parsed.success) {
    return {
      status: "error",
      message: "Check the highlighted fields.",
      errors: parsed.errors,
      values,
    };
  }

  const id = z.uuid().safeParse(formData.get("id"));

  try {
    const result = await save(id.success ? id.data : null, parsed.data);

    return result.status === "error" ? { ...result, values } : result;
  } catch (error) {
    return {
      status: "error",
      message: toMessage(error),
      errors: {},
      values,
    };
  }
}

export async function deleteProductAction(
  _previous: DeleteState,
  formData: FormData,
): Promise<DeleteState> {
  await requireAdmin();

  const id = z.uuid().safeParse(formData.get("id"));

  if (!id.success) {
    return { error: "That product no longer exists." };
  }

  try {
    await deleteProduct(id.data);
  } catch (error) {
    return { error: toMessage(error) };
  }

  revalidatePath("/", "layout");

  return { error: null };
}

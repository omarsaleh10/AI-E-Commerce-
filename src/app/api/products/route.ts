import { unstable_cache } from "next/cache";

import { fetchProducts } from "@/lib/products";
import { categorySchema, EMPTY_FILTERS, type Category } from "@/lib/types";

export const maxDuration = 30;

const cachedCategoryProducts = unstable_cache(
  async (category: Category) =>
    fetchProducts({ ...EMPTY_FILTERS, category }),
  ["api-products-by-category-v1"],
  { revalidate: 120 },
);

export async function GET(request: Request): Promise<Response> {
  const { searchParams } = new URL(request.url);
  const rawCategory = searchParams.get("category");
  const parsed = categorySchema.safeParse(rawCategory);

  if (!parsed.success) {
    return Response.json(
      { error: "Provide a valid category parameter." },
      { status: 400 },
    );
  }

  try {
    const products = await cachedCategoryProducts(parsed.data);
    return Response.json({ products });
  } catch {
    return Response.json({ products: [] }, { status: 500 });
  }
}

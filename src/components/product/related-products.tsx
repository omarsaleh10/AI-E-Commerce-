import { ProductRail } from "@/components/product-rail";
import { Skeleton } from "@/components/ui/skeleton";
import { relatedProducts } from "@/lib/products";
import { type Product } from "@/lib/types";

/**
 * Streamed in behind Suspense. Neighbours come from stored pgvector similarity,
 * so this should resolve in one SQL round-trip rather than loading a model.
 */
export async function RelatedProducts({ product }: { product: Product }) {
  let related: Awaited<ReturnType<typeof relatedProducts>> = [];

  try {
    related = await relatedProducts(product, 4);
  } catch {
    return null;
  }

  if (related.length === 0) return null;

  return (
    <ProductRail
      title="You might also like"
      description="Nearest neighbours by meaning, not by category."
      products={related}
    />
  );
}

export function RelatedProductsSkeleton() {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-4 w-72" />
      </div>
      <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">
        {[0, 1, 2, 3].map((index) => (
          <div key={index} className="space-y-3">
            <Skeleton className="aspect-4/5 w-full rounded-xl" />
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-3 w-1/3" />
          </div>
        ))}
      </div>
    </div>
  );
}

import { TrailBlazes } from "@/components/trail-blazes";
import { Skeleton } from "@/components/ui/skeleton";

export default function ProductLoading() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <Skeleton className="mb-8 h-3 w-48" />
      <div className="grid gap-10 lg:grid-cols-2 lg:gap-16">
        <Skeleton className="aspect-4/5 w-full rounded-2xl" />
        <div className="flex flex-col justify-center gap-4 lg:py-6">
          <TrailBlazes />
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-10 w-2/3" />
          <Skeleton className="h-7 w-20" />
          <Skeleton className="mt-2 h-20 w-full" />
          <Skeleton className="h-12 w-40" />
        </div>
      </div>
    </div>
  );
}

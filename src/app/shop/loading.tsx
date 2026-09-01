import { TrailBlazes } from "@/components/trail-blazes";
import { Skeleton } from "@/components/ui/skeleton";

export default function ShopLoading() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="mb-6 flex items-center gap-3">
        <TrailBlazes size="sm" />
        <Skeleton className="h-3 w-32" />
      </div>

      <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <Skeleton className="h-10 w-56" />
          <Skeleton className="h-4 w-20" />
        </div>
        <Skeleton className="h-9 w-40" />
      </header>

      <div className="flex gap-10">
        <aside className="hidden w-52 shrink-0 space-y-7 lg:block">
          {[0, 1, 2].map((section) => (
            <div key={section} className="space-y-2.5">
              <Skeleton className="h-3 w-20" />
              {[0, 1, 2, 3].map((row) => (
                <Skeleton key={row} className="h-7 w-full" />
              ))}
            </div>
          ))}
        </aside>

        <ul className="grid min-w-0 flex-1 grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }, (_, index) => index).map((index) => (
            <li key={index} className="space-y-3">
              <Skeleton className="aspect-4/5 w-full rounded-xl" />
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-3 w-1/3" />
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

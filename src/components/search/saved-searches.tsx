"use client";

import { Compass, Search, Sparkles, X } from "lucide-react";
import Link from "next/link";

import { useSearchMemory } from "@/components/search/search-memory-provider";
import { Button } from "@/components/ui/button";
import { shopHrefFor } from "@/lib/search-memory";

export function SavedSearches() {
  const { entries, forget } = useSearchMemory();

  if (entries.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed px-4 py-10 text-center">
        <Compass className="size-7 text-muted-foreground" />
        <div className="space-y-1">
          <p className="font-medium">No trails started yet</p>
          <p className="text-sm text-muted-foreground">
            Searches from the shop and the assistant land here so you can pick
            up where you left off.
          </p>
        </div>
        <Button render={<Link href="/shop" />} className="h-9">
          Browse the catalogue
        </Button>
      </div>
    );
  }

  return (
    <ul className="divide-y rounded-xl border">
      {entries.map((entry) => (
        <li key={entry.query} className="flex items-center gap-2 px-3 py-2.5">
          {entry.source === "assistant" ? (
            <Sparkles className="size-3.5 shrink-0 text-muted-foreground" />
          ) : (
            <Search className="size-3.5 shrink-0 text-muted-foreground" />
          )}
          <Link
            href={shopHrefFor(entry.query)}
            className="min-w-0 flex-1 truncate text-sm hover:underline"
          >
            {entry.query}
          </Link>
          <span className="hidden text-xs text-muted-foreground sm:inline">
            {entry.source === "assistant" ? "Assistant" : "Shop"}
          </span>
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            className="text-muted-foreground"
            aria-label={`Remove “${entry.query}”`}
            onClick={() => forget(entry.query)}
          >
            <X />
          </Button>
        </li>
      ))}
    </ul>
  );
}

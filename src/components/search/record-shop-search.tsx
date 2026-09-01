"use client";

import { useEffect } from "react";

import { useSearchMemory } from "@/components/search/search-memory-provider";

export function RecordShopSearch({ query }: { query: string }) {
  const { remember } = useSearchMemory();

  useEffect(() => {
    if (query.length < 2) return;
    remember(query, "shop");
  }, [query, remember]);

  return null;
}

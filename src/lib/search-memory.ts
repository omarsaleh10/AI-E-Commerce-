import { z } from "zod";

import { serializeSearch } from "@/lib/filter-params";
import { createBrowserSupabase } from "@/lib/supabase/browser";

export const STORAGE_KEY = "trailmark.searches.v1";
export const SEARCH_MEMORY_LIMIT = 12;

export const searchSourceSchema = z.enum(["shop", "assistant"]);
export type SearchSource = z.infer<typeof searchSourceSchema>;

export const savedSearchSchema = z.object({
  query: z.string().min(2).max(160),
  source: searchSourceSchema,
});

export type SavedSearch = z.infer<typeof savedSearchSchema>;

const storedSchema = z.array(savedSearchSchema);

function normalizeQuery(value: string): string | null {
  const query = value.trim().replace(/\s+/g, " ");
  if (query.length < 2 || query.length > 160) return null;
  return query;
}

export function shopHrefFor(query: string): string {
  return serializeSearch("/shop", { q: query });
}

export function readGuestSearches(): SavedSearch[] {
  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (raw === null) return [];

  try {
    const parsed = storedSchema.safeParse(JSON.parse(raw));
    if (parsed.success) return parsed.data;
  } catch {
    window.localStorage.removeItem(STORAGE_KEY);
  }

  return [];
}

export function writeGuestSearches(entries: SavedSearch[]): void {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
}

export function clearGuestSearches(): void {
  window.localStorage.removeItem(STORAGE_KEY);
}

export function prependSearch(
  entries: SavedSearch[],
  query: string,
  source: SearchSource,
): SavedSearch[] {
  const normalized = normalizeQuery(query);
  if (normalized === null) return entries;

  const existing = entries[0];
  if (
    existing !== undefined &&
    existing.query.toLowerCase() === normalized.toLowerCase()
  ) {
    return entries;
  }

  const next: SavedSearch[] = [
    { query: normalized, source },
    ...entries.filter(
      (entry) => entry.query.toLowerCase() !== normalized.toLowerCase(),
    ),
  ];

  return next.slice(0, SEARCH_MEMORY_LIMIT);
}

export async function fetchSignedInSearches(): Promise<SavedSearch[] | null> {
  const supabase = createBrowserSupabase();
  if (supabase === null) return null;

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user === null) return null;

  const { data, error } = await supabase
    .from("saved_searches")
    .select("query, source")
    .order("created_at", { ascending: false })
    .limit(SEARCH_MEMORY_LIMIT);

  if (error) throw new Error(error.message);

  return storedSchema.parse(data ?? []);
}

export async function mergeGuestSearches(
  guest: SavedSearch[],
): Promise<SavedSearch[]> {
  const supabase = createBrowserSupabase();
  if (supabase === null) return guest;

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user === null) return guest;

  if (guest.length > 0) {
    const remote = (await fetchSignedInSearches()) ?? [];
    let merged = remote;
    for (const entry of [...guest].reverse()) {
      merged = prependSearch(merged, entry.query, entry.source);
    }

    await persistSignedInSearches(merged);
    clearGuestSearches();
    return merged;
  }

  return (await fetchSignedInSearches()) ?? [];
}

export async function persistSignedInSearches(
  entries: SavedSearch[],
): Promise<void> {
  const supabase = createBrowserSupabase();
  if (supabase === null) return;

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user === null) return;

  const keep = entries
    .map((entry) => normalizeQuery(entry.query))
    .filter((query): query is string => query !== null);

  const { data: existing, error: readError } = await supabase
    .from("saved_searches")
    .select("query");

  if (readError) throw new Error(readError.message);

  const existingQueries = z
    .array(z.object({ query: z.string() }))
    .parse(existing ?? []);

  const keepSet = new Set(keep.map((query) => query.toLowerCase()));

  for (const row of existingQueries) {
    if (keepSet.has(row.query.toLowerCase())) continue;

    const { error } = await supabase
      .from("saved_searches")
      .delete()
      .eq("query", row.query);

    if (error) throw new Error(error.message);
  }

  const now = Date.now();

  for (const [index, entry] of entries.entries()) {
    const query = normalizeQuery(entry.query);
    if (query === null) continue;

    const { error } = await supabase.from("saved_searches").upsert(
      {
        user_id: user.id,
        query,
        source: entry.source,
        created_at: new Date(now - index).toISOString(),
      },
      { onConflict: "user_id,query" },
    );

    if (error) throw new Error(error.message);
  }
}

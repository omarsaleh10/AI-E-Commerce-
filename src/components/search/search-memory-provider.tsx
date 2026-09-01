"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  fetchSignedInSearches,
  mergeGuestSearches,
  persistSignedInSearches,
  prependSearch,
  readGuestSearches,
  writeGuestSearches,
  type SavedSearch,
  type SearchSource,
} from "@/lib/search-memory";
import { createBrowserSupabase } from "@/lib/supabase/browser";

type SearchMemoryValue = {
  entries: SavedSearch[];
  synced: boolean;
  remember: (query: string, source: SearchSource) => void;
  forget: (query: string) => void;
};

const SearchMemoryContext = createContext<SearchMemoryValue | null>(null);

export function SearchMemoryProvider({ children }: { children: React.ReactNode }) {
  const [entries, setEntries] = useState<SavedSearch[]>([]);
  const [synced, setSynced] = useState(false);
  const hydrated = useRef(false);
  const dirty = useRef(false);
  const skipGuestWrite = useRef(false);

  useEffect(() => {
    const supabase = createBrowserSupabase();

    if (supabase === null) {
      setEntries(readGuestSearches());
      hydrated.current = true;
      return;
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      void (async () => {
        if (session === null) {
          skipGuestWrite.current = true;
          dirty.current = false;
          hydrated.current = true;
          setSynced(false);
          setEntries(readGuestSearches());
          return;
        }

        if (event === "TOKEN_REFRESHED" || event === "USER_UPDATED") {
          setSynced(true);
          hydrated.current = true;
          return;
        }

        const guest =
          event === "INITIAL_SESSION" || event === "SIGNED_IN"
            ? readGuestSearches()
            : [];

        try {
          const next =
            guest.length > 0
              ? await mergeGuestSearches(guest)
              : ((await fetchSignedInSearches()) ?? []);
          dirty.current = false;
          setEntries(next);
          setSynced(true);
        } catch {
          dirty.current = false;
          setEntries(readGuestSearches());
          setSynced(false);
        }

        hydrated.current = true;
      })();
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!hydrated.current) return;

    if (skipGuestWrite.current) {
      skipGuestWrite.current = false;
      return;
    }

    if (synced) {
      if (!dirty.current) return;
      dirty.current = false;
      void persistSignedInSearches(entries).catch(() => {
        /* retry on the next mutation */
      });
      return;
    }

    writeGuestSearches(entries);
  }, [entries, synced]);

  const remember = useCallback((query: string, source: SearchSource) => {
    setEntries((current) => {
      const next = prependSearch(current, query, source);
      if (next === current) return current;
      dirty.current = true;
      return next;
    });
  }, []);

  const forget = useCallback((query: string) => {
    dirty.current = true;
    setEntries((current) =>
      current.filter((entry) => entry.query.toLowerCase() !== query.toLowerCase()),
    );
  }, []);

  const value = useMemo<SearchMemoryValue>(
    () => ({ entries, synced, remember, forget }),
    [entries, synced, remember, forget],
  );

  return (
    <SearchMemoryContext.Provider value={value}>
      {children}
    </SearchMemoryContext.Provider>
  );
}

export function useSearchMemory(): SearchMemoryValue {
  const value = useContext(SearchMemoryContext);
  if (value === null) {
    throw new Error("useSearchMemory must be used inside <SearchMemoryProvider>");
  }
  return value;
}

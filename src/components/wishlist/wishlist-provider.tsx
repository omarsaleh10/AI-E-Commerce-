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
import { toast } from "sonner";

import {
  fetchSignedInWishlist,
  mergeGuestWishlist,
  persistSignedInWishlist,
  readGuestWishlist,
  writeGuestWishlist,
} from "@/lib/wishlist-storage";
import { createBrowserSupabase } from "@/lib/supabase/browser";
import { type Product } from "@/lib/types";

type WishlistValue = {
  products: Product[];
  count: number;
  synced: boolean;
  has: (id: string) => boolean;
  toggle: (product: Product) => void;
  remove: (id: string) => void;
};

const WishlistContext = createContext<WishlistValue | null>(null);

export function WishlistProvider({ children }: { children: React.ReactNode }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [synced, setSynced] = useState(false);
  const hydrated = useRef(false);
  const dirty = useRef(false);
  const skipGuestWrite = useRef(false);

  useEffect(() => {
    const supabase = createBrowserSupabase();

    if (supabase === null) {
      setProducts(readGuestWishlist());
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
          setProducts(readGuestWishlist());
          return;
        }

        if (event === "TOKEN_REFRESHED" || event === "USER_UPDATED") {
          setSynced(true);
          hydrated.current = true;
          return;
        }

        const guest =
          event === "INITIAL_SESSION" || event === "SIGNED_IN"
            ? readGuestWishlist()
            : [];

        try {
          const next =
            guest.length > 0
              ? await mergeGuestWishlist(guest)
              : ((await fetchSignedInWishlist()) ?? []);
          dirty.current = false;
          setProducts(next);
          setSynced(true);

          if (event === "SIGNED_IN" && guest.length > 0) {
            toast("Your saved pieces are on this account now");
          }
        } catch {
          dirty.current = false;
          setProducts(readGuestWishlist());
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
      void persistSignedInWishlist(products).catch(() => {
        /* retry on the next mutation */
      });
      return;
    }

    writeGuestWishlist(products);
  }, [products, synced]);

  const toggle = useCallback((product: Product) => {
    dirty.current = true;
    setProducts((current) => {
      if (current.some((item) => item.id === product.id)) {
        return current.filter((item) => item.id !== product.id);
      }
      return [product, ...current];
    });
  }, []);

  const remove = useCallback((id: string) => {
    dirty.current = true;
    setProducts((current) => current.filter((item) => item.id !== id));
  }, []);

  const value = useMemo<WishlistValue>(() => {
    const ids = new Set(products.map((product) => product.id));
    return {
      products,
      count: products.length,
      synced,
      has: (id) => ids.has(id),
      toggle,
      remove,
    };
  }, [products, synced, toggle, remove]);

  return (
    <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>
  );
}

export function useWishlist(): WishlistValue {
  const value = useContext(WishlistContext);
  if (value === null) {
    throw new Error("useWishlist must be used inside <WishlistProvider>");
  }
  return value;
}

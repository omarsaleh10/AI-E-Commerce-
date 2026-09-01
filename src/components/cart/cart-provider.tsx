"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from "react";
import { toast } from "sonner";

import {
  clearGuestCart,
  fetchSignedInCart,
  mergeGuestIntoSignedIn,
  persistSignedInCart,
  readGuestCart,
  writeGuestCart,
  type CartLine,
} from "@/lib/cart-storage";
import { cartLineKey, defaultSizeFor } from "@/lib/sizes";
import { createBrowserSupabase } from "@/lib/supabase/browser";
import { type Product } from "@/lib/types";

export type { CartLine };

type CartAction =
  | { type: "hydrate"; lines: CartLine[] }
  | { type: "add"; product: Product; quantity: number; size: string }
  | { type: "setQuantity"; key: string; quantity: number }
  | { type: "remove"; key: string }
  | { type: "clear" };

function reducer(lines: CartLine[], action: CartAction): CartLine[] {
  switch (action.type) {
    case "hydrate":
      return action.lines;

    case "add": {
      const key = cartLineKey(action.product.id, action.size);
      const existing = lines.find(
        (line) => cartLineKey(line.product.id, line.size) === key,
      );

      if (!existing) {
        return [
          ...lines,
          { product: action.product, quantity: action.quantity, size: action.size },
        ];
      }

      return lines.map((line) =>
        cartLineKey(line.product.id, line.size) === key
          ? { ...line, quantity: Math.min(99, line.quantity + action.quantity) }
          : line,
      );
    }

    case "setQuantity":
      if (action.quantity < 1) {
        return lines.filter(
          (line) => cartLineKey(line.product.id, line.size) !== action.key,
        );
      }
      return lines.map((line) =>
        cartLineKey(line.product.id, line.size) === action.key
          ? { ...line, quantity: Math.min(99, action.quantity) }
          : line,
      );

    case "remove":
      return lines.filter(
        (line) => cartLineKey(line.product.id, line.size) !== action.key,
      );

    case "clear":
      return [];
  }
}

type CartValue = {
  lines: CartLine[];
  count: number;
  subtotal: number;
  synced: boolean;
  add: (product: Product, quantity?: number, size?: string) => void;
  setQuantity: (key: string, quantity: number) => void;
  remove: (key: string) => void;
  clear: () => void;
};

const CartContext = createContext<CartValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [lines, dispatch] = useReducer(reducer, []);
  const [synced, setSynced] = useState(false);
  const hydrated = useRef(false);
  const dirty = useRef(false);
  const skipGuestWrite = useRef(false);

  useEffect(() => {
    const supabase = createBrowserSupabase();

    if (supabase === null) {
      dispatch({ type: "hydrate", lines: readGuestCart() });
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
          dispatch({ type: "hydrate", lines: readGuestCart() });
          return;
        }

        if (event === "TOKEN_REFRESHED" || event === "USER_UPDATED") {
          setSynced(true);
          hydrated.current = true;
          return;
        }

        const guest =
          event === "INITIAL_SESSION" || event === "SIGNED_IN"
            ? readGuestCart()
            : [];

        try {
          const next =
            guest.length > 0
              ? await mergeGuestIntoSignedIn(guest)
              : ((await fetchSignedInCart()) ?? []);
          dirty.current = false;
          dispatch({ type: "hydrate", lines: next });
          setSynced(true);

          if (event === "SIGNED_IN" && guest.length > 0) {
            toast("Your cart was saved to your account");
          }
        } catch {
          dirty.current = false;
          dispatch({ type: "hydrate", lines: readGuestCart() });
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
      void persistSignedInCart(lines).catch(() => {
        /* keep the optimistic cart; the next mutation retries */
      });
      return;
    }

    writeGuestCart(lines);
  }, [lines, synced]);

  const add = useCallback(
    (product: Product, quantity = 1, size?: string) => {
      dirty.current = true;
      dispatch({
        type: "add",
        product,
        quantity,
        size: size ?? defaultSizeFor(product.category),
      });
    },
    [],
  );

  const setQuantity = useCallback((key: string, quantity: number) => {
    dirty.current = true;
    dispatch({ type: "setQuantity", key, quantity });
  }, []);

  const remove = useCallback((key: string) => {
    dirty.current = true;
    dispatch({ type: "remove", key });
  }, []);

  const clear = useCallback(() => {
    dirty.current = true;
    dispatch({ type: "clear" });
    if (!synced) clearGuestCart();
  }, [synced]);

  const value = useMemo<CartValue>(() => {
    return {
      lines,
      count: lines.reduce((total, line) => total + line.quantity, 0),
      subtotal: lines.reduce(
        (total, line) => total + line.product.price * line.quantity,
        0,
      ),
      synced,
      add,
      setQuantity,
      remove,
      clear,
    };
  }, [lines, synced, add, setQuantity, remove, clear]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartValue {
  const value = useContext(CartContext);
  if (value === null) {
    throw new Error("useCart must be used inside <CartProvider>");
  }
  return value;
}

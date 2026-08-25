"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
} from "react";
import { z } from "zod";

import { productSchema, type Product } from "@/lib/types";

const STORAGE_KEY = "trailmark.cart.v1";

const cartLineSchema = z.object({
  product: productSchema,
  quantity: z.number().int().min(1).max(99),
});

const storedCartSchema = z.array(cartLineSchema);

export type CartLine = z.infer<typeof cartLineSchema>;

type CartAction =
  | { type: "hydrate"; lines: CartLine[] }
  | { type: "add"; product: Product; quantity: number }
  | { type: "setQuantity"; id: string; quantity: number }
  | { type: "remove"; id: string }
  | { type: "clear" };

function reducer(lines: CartLine[], action: CartAction): CartLine[] {
  switch (action.type) {
    case "hydrate":
      return action.lines;

    case "add": {
      const existing = lines.find((line) => line.product.id === action.product.id);

      if (!existing) {
        return [...lines, { product: action.product, quantity: action.quantity }];
      }

      return lines.map((line) =>
        line.product.id === action.product.id
          ? { ...line, quantity: Math.min(99, line.quantity + action.quantity) }
          : line,
      );
    }

    case "setQuantity":
      if (action.quantity < 1) {
        return lines.filter((line) => line.product.id !== action.id);
      }
      return lines.map((line) =>
        line.product.id === action.id
          ? { ...line, quantity: Math.min(99, action.quantity) }
          : line,
      );

    case "remove":
      return lines.filter((line) => line.product.id !== action.id);

    case "clear":
      return [];
  }
}

type CartValue = {
  lines: CartLine[];
  count: number;
  subtotal: number;
  add: (product: Product, quantity?: number) => void;
  setQuantity: (id: string, quantity: number) => void;
  remove: (id: string) => void;
  clear: () => void;
};

const CartContext = createContext<CartValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [lines, dispatch] = useReducer(reducer, []);

  // Start empty so server and client markup agree, then adopt storage on mount.
  useEffect(() => {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === null) return;

    try {
      const parsed = storedCartSchema.safeParse(JSON.parse(raw));
      if (parsed.success) dispatch({ type: "hydrate", lines: parsed.data });
    } catch {
      window.localStorage.removeItem(STORAGE_KEY);
    }
  }, []);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
  }, [lines]);

  const add = useCallback((product: Product, quantity = 1) => {
    dispatch({ type: "add", product, quantity });
  }, []);

  const setQuantity = useCallback((id: string, quantity: number) => {
    dispatch({ type: "setQuantity", id, quantity });
  }, []);

  const remove = useCallback((id: string) => {
    dispatch({ type: "remove", id });
  }, []);

  const clear = useCallback(() => {
    dispatch({ type: "clear" });
  }, []);

  const value = useMemo<CartValue>(() => {
    return {
      lines,
      count: lines.reduce((total, line) => total + line.quantity, 0),
      subtotal: lines.reduce(
        (total, line) => total + line.product.price * line.quantity,
        0,
      ),
      add,
      setQuantity,
      remove,
      clear,
    };
  }, [lines, add, setQuantity, remove, clear]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartValue {
  const value = useContext(CartContext);
  if (value === null) {
    throw new Error("useCart must be used inside <CartProvider>");
  }
  return value;
}

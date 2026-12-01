"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { type Product } from "@/lib/types";

type AssistantValue = {
  open: boolean;
  setOpen: (open: boolean) => void;
  pendingPrompt: string | null;
  ask: (text?: string) => void;
  takePendingPrompt: () => string | null;
  viewingProduct: Product | null;
  setViewingProduct: (product: Product | null) => void;
};

const AssistantContext = createContext<AssistantValue | null>(null);

/**
 * The assistant panel is mounted once in the root layout, so its open state
 * and active PDP context live here and any page can raise or inform it.
 */
export function AssistantProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [pendingPrompt, setPendingPrompt] = useState<string | null>(null);
  const [viewingProduct, setViewingProduct] = useState<Product | null>(null);
  const pendingRef = useRef<string | null>(null);

  const ask = useCallback((text?: string) => {
    const trimmed = text?.trim() ?? "";
    if (trimmed.length > 0) {
      pendingRef.current = trimmed;
      setPendingPrompt(trimmed);
    }
    setOpen(true);
  }, []);

  const takePendingPrompt = useCallback((): string | null => {
    const text = pendingRef.current;
    if (text === null) return null;
    pendingRef.current = null;
    setPendingPrompt(null);
    return text;
  }, []);

  const value = useMemo(
    () => ({
      open,
      setOpen,
      pendingPrompt,
      ask,
      takePendingPrompt,
      viewingProduct,
      setViewingProduct,
    }),
    [open, pendingPrompt, ask, takePendingPrompt, viewingProduct],
  );

  return (
    <AssistantContext.Provider value={value}>
      {children}
    </AssistantContext.Provider>
  );
}

export function useAssistant(): AssistantValue {
  const value = useContext(AssistantContext);
  if (value === null) {
    throw new Error("useAssistant must be used inside <AssistantProvider>");
  }
  return value;
}

"use client";

import { useEffect } from "react";

import { useAssistant } from "@/components/chat/assistant-context";
import { type Product } from "@/lib/types";

/** Registers the active PDP garment with the assistant while mounted. */
export function PdpContextBridge({ product }: { product: Product }) {
  const { setViewingProduct } = useAssistant();

  useEffect(() => {
    setViewingProduct(product);
    return () => {
      setViewingProduct(null);
    };
  }, [product, setViewingProduct]);

  return null;
}

"use client";

import { createContext, useContext, useMemo, useState } from "react";

type AssistantValue = {
  open: boolean;
  setOpen: (open: boolean) => void;
};

const AssistantContext = createContext<AssistantValue | null>(null);

/**
 * The assistant panel is mounted once in the root layout, so its open state
 * lives in context and any button on any page can raise it.
 */
export function AssistantProvider({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const value = useMemo(() => ({ open, setOpen }), [open]);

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

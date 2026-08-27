"use client";

import { Sparkles } from "lucide-react";

import { useAssistant } from "@/components/chat/assistant-context";
import { cn } from "@/lib/utils";

/**
 * Persistent launcher for the shopping assistant. Lives in the root layout so
 * it follows the shopper across routes and stays in view while they scroll.
 */
export function AssistantBubble() {
  const { open, setOpen } = useAssistant();

  return (
    <button
      type="button"
      onClick={() => setOpen(true)}
      aria-label="Open the shopping assistant"
      aria-hidden={open}
      tabIndex={open ? -1 : 0}
      className={cn(
        "fixed z-40 flex h-14 items-center justify-center gap-2 rounded-full bg-primary text-primary-foreground shadow-lg ring-1 ring-black/10 transition-[transform,opacity,background-color] duration-200",
        "right-4 bottom-[max(1rem,env(safe-area-inset-bottom))] sm:right-6 sm:bottom-6",
        "w-14 hover:bg-primary/90 hover:scale-105 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:w-auto sm:px-5",
        open && "pointer-events-none translate-y-3 scale-90 opacity-0",
      )}
    >
      <Sparkles className="size-5" />
      <span className="hidden font-medium sm:inline">Ask</span>
    </button>
  );
}

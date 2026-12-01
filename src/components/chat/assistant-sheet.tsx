"use client";

import { Maximize2, Minimize2, RotateCcw, Sparkles } from "lucide-react";
import { useState } from "react";

import { useAssistant } from "@/components/chat/assistant-context";
import { ChatPanel } from "@/components/chat/chat-panel";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

export function AssistantSheet() {
  const { open, setOpen } = useAssistant();
  const [expanded, setExpanded] = useState(false);
  const [resetSignal, setResetSignal] = useState(0);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetContent
        className={cn(
          "w-full gap-0 overflow-hidden transition-[max-width] duration-200 data-[side=right]:w-full",
          expanded
            ? "data-[side=right]:sm:max-w-2xl data-[side=right]:lg:max-w-3xl sm:max-w-2xl lg:max-w-3xl"
            : "data-[side=right]:sm:max-w-xl data-[side=right]:lg:max-w-2xl sm:max-w-xl lg:max-w-2xl",
        )}
      >
        <SheetHeader className="shrink-0 flex-row items-center justify-between border-b pr-12">
          <SheetTitle className="font-display flex items-center gap-2 text-lg">
            <Sparkles className="size-4 text-primary" />
            Shopping assistant
          </SheetTitle>

          <div className="flex items-center gap-1">
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={() => setResetSignal((n) => n + 1)}
              aria-label="New conversation"
              title="New conversation"
              className="text-muted-foreground hover:text-foreground"
            >
              <RotateCcw className="size-3.5" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={() => setExpanded((prev) => !prev)}
              aria-label={expanded ? "Compact panel width" : "Expand panel width"}
              title={expanded ? "Compact width" : "Expand width"}
              className="hidden text-muted-foreground hover:text-foreground lg:inline-flex"
            >
              {expanded ? (
                <Minimize2 className="size-3.5" />
              ) : (
                <Maximize2 className="size-3.5" />
              )}
            </Button>
          </div>
        </SheetHeader>

        {/* Closing on navigation keeps the grid visible when filters change. */}
        <ChatPanel
          resetSignal={resetSignal}
          onNavigate={() => setOpen(false)}
        />
      </SheetContent>
    </Sheet>
  );
}

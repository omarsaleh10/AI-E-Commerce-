"use client";

import { Sparkles } from "lucide-react";

import { useAssistant } from "@/components/chat/assistant-context";
import { ChatPanel } from "@/components/chat/chat-panel";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";

export function AssistantSheet() {
  const { open, setOpen } = useAssistant();

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetContent className="w-full gap-0 sm:max-w-lg">
        <SheetHeader className="border-b">
          <SheetTitle className="font-display flex items-center gap-2 text-lg">
            <Sparkles className="size-4 text-primary" />
            Shopping assistant
          </SheetTitle>
        </SheetHeader>

        {/* Closing on navigation keeps the grid visible when filters change. */}
        <ChatPanel onNavigate={() => setOpen(false)} />
      </SheetContent>
    </Sheet>
  );
}

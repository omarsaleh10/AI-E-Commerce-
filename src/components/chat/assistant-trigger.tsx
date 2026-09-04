"use client";

import { Sparkles } from "lucide-react";

import { useAssistant } from "@/components/chat/assistant-context";
import { Button } from "@/components/ui/button";

export function AssistantIconTrigger() {
  const { ask } = useAssistant();

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={() => ask()}
      aria-label="Open the shopping assistant"
    >
      <Sparkles className="size-4.5" />
    </Button>
  );
}

export function AssistantButton({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const { ask } = useAssistant();

  return (
    <Button onClick={() => ask()} className={className}>
      <Sparkles className="size-4" />
      {children}
    </Button>
  );
}

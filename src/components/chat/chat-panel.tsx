"use client";

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { ArrowUp, Search, SlidersHorizontal } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { AssistantMarkdown } from "@/components/chat/assistant-markdown";
import { useAssistant } from "@/components/chat/assistant-context";
import { OutfitCanvas } from "@/components/chat/outfit-canvas";
import { ProductCarousel } from "@/components/chat/product-carousel";
import { useSearchMemory } from "@/components/search/search-memory-provider";
import { TrailBlazes } from "@/components/trail-blazes";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { type ChatMessage } from "@/lib/ai/schemas";
import { serializeFilters } from "@/lib/filter-params";
import { describeFilters } from "@/lib/format";

// Created once at module scope: a new transport on every render would reset the
// chat's in-flight request.
const transport = new DefaultChatTransport<ChatMessage>({ api: "/api/chat" });

const SUGGESTIONS = [
  "Show me red jackets under $100",
  "A black dress for dinner this weekend",
  "Comfortable sneakers for walking around the city",
  "A navy blazer for the office",
] as const;

export function ChatPanel({ onNavigate }: { onNavigate?: () => void }) {
  const [input, setInput] = useState("");
  const { open, pendingPrompt, takePendingPrompt } = useAssistant();
  const { messages, sendMessage, status, error } = useChat<ChatMessage>({
    transport,
  });

  const router = useRouter();
  const appliedToolCalls = useRef<Set<string>>(new Set());
  const recordedSearches = useRef<Set<string>>(new Set());
  const { remember } = useSearchMemory();
  const bottomAnchor = useRef<HTMLDivElement | null>(null);

  const busy = status === "submitted" || status === "streaming";
  const lastMessageId = messages.at(-1)?.id;

  useEffect(() => {
    if (!open || pendingPrompt === null || busy) return;
    const text = takePendingPrompt();
    if (text === null) return;
    void sendMessage({ text });
  }, [open, pendingPrompt, busy, sendMessage, takePendingPrompt]);

  useEffect(() => {
    for (const message of messages) {
      for (const part of message.parts) {
        if (part.type !== "tool-search_products") continue;
        if (part.state !== "output-available") continue;
        if (recordedSearches.current.has(part.toolCallId)) continue;

        recordedSearches.current.add(part.toolCallId);
        remember(part.output.query, "assistant");
      }
    }
  }, [messages, remember]);

  useEffect(() => {
    for (const message of messages) {
      for (const part of message.parts) {
        if (part.type !== "tool-update_filters") continue;
        if (part.state !== "output-available") continue;
        // Tool results replay on every render, so apply each one once.
        if (appliedToolCalls.current.has(part.toolCallId)) continue;

        appliedToolCalls.current.add(part.toolCallId);

        const { category, color, minPrice, maxPrice } = part.output.filters;
        // Always land on /shop: the assistant can be opened from any page, and
        // filters only mean something against the full grid.
        router.push(
          serializeFilters("/shop", { category, color, minPrice, maxPrice }),
        );
        onNavigate?.();
      }
    }
  }, [messages, router, onNavigate]);

  useEffect(() => {
    bottomAnchor.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages]);

  function submit(text: string): void {
    const trimmed = text.trim();
    if (trimmed.length === 0 || busy) return;

    setInput("");
    void sendMessage({ text: trimmed });
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <ScrollArea className="min-h-0 flex-1">
        <div className="flex flex-col gap-5 p-4">
          {messages.length === 0 && (
            <div className="space-y-4">
              <p className="text-sm leading-relaxed text-muted-foreground">
                Describe what you need in your own words. The assistant searches
                the catalogue by meaning, not keywords, and can filter the shop
                for you.
              </p>
              <ul className="flex flex-col gap-2">
                {SUGGESTIONS.map((suggestion) => (
                  <li key={suggestion}>
                    <button
                      type="button"
                      onClick={() => submit(suggestion)}
                      className="w-full rounded-xl border bg-card px-3.5 py-2.5 text-left text-sm text-muted-foreground transition-colors hover:border-primary/40 hover:bg-muted hover:text-foreground"
                    >
                      {suggestion}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {messages.map((message) => (
            <div key={message.id} className="flex flex-col gap-2.5">
              {message.parts.map((part, index) => {
                const key = `${message.id}-${String(index)}`;

                if (part.type === "text") {
                  if (message.role === "user") {
                    return (
                      <p
                        key={key}
                        className="ml-auto max-w-[85%] rounded-2xl rounded-br-sm bg-primary px-3.5 py-2 text-sm break-words text-primary-foreground"
                      >
                        {part.text}
                      </p>
                    );
                  }

                  return (
                    <AssistantMarkdown
                      key={key}
                      text={part.text}
                      isAnimating={busy && lastMessageId === message.id}
                    />
                  );
                }

                if (part.type === "tool-search_products") {
                  if (part.state === "output-error") {
                    return (
                      <p key={key} className="text-xs text-destructive">
                        Search failed: {part.errorText}
                      </p>
                    );
                  }

                  if (part.state !== "output-available") {
                    return (
                      <p
                        key={key}
                        className="flex items-center gap-1.5 text-xs text-muted-foreground"
                      >
                        <TrailBlazes size="sm" />
                        Searching the catalogue…
                      </p>
                    );
                  }

                  const alternatives = part.output.alternatives ?? [];
                  const pickCount = part.output.products.length;
                  const isOutfit =
                    part.output.query.includes(" + ") ||
                    (pickCount >= 2 &&
                      new Set(part.output.products.map((p) => p.category)).size >= 2);

                  if (isOutfit) {
                    return (
                      <div key={key} className="flex flex-col gap-2">
                        <OutfitCanvas
                          products={part.output.products}
                          onSelect={onNavigate}
                        />
                      </div>
                    );
                  }

                  const label =
                    pickCount === 1 && alternatives.length > 0
                      ? `Best match for “${part.output.query}”`
                      : `${pickCount === 1 ? "1 match" : `${String(pickCount)} matches`} for “${part.output.query}”`;

                  return (
                    <div key={key} className="flex flex-col gap-2">
                      <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <Search className="size-3" />
                        {label}
                      </p>
                      <ProductCarousel
                        products={part.output.products}
                        alternatives={alternatives}
                        onSelect={onNavigate}
                      />
                    </div>
                  );
                }

                if (part.type === "tool-update_filters") {
                  if (part.state !== "output-available") return null;

                  const chips = describeFilters(part.output.filters);

                  return (
                    <div
                      key={key}
                      className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground"
                    >
                      <SlidersHorizontal className="size-3" />
                      <span>Shop filtered to</span>
                      {chips.length === 0 ? (
                        <Badge variant="outline">everything</Badge>
                      ) : (
                        chips.map((chip) => (
                          <Badge
                            key={chip}
                            variant="secondary"
                            className="capitalize"
                          >
                            {chip}
                          </Badge>
                        ))
                      )}
                      <span>({part.output.matched})</span>
                    </div>
                  );
                }

                return null;
              })}
            </div>
          ))}

          {status === "submitted" && (
            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <TrailBlazes size="sm" />
              Thinking…
            </p>
          )}

          {error && (
            <p className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
              {error.message}
            </p>
          )}

          <div ref={bottomAnchor} />
        </div>
      </ScrollArea>

      <div className="border-t p-3">
        <form
          className="flex items-center gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            submit(input);
          }}
        >
          <input
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder="What are you looking for?"
            aria-label="Message the shopping assistant"
            disabled={busy}
            className="h-11 min-w-0 flex-1 rounded-full border bg-background px-4 text-sm outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40 disabled:opacity-60"
          />
          <Button
            type="submit"
            size="icon"
            className="size-11 rounded-full"
            disabled={busy || input.trim().length === 0}
            aria-label="Send message"
          >
            <ArrowUp className="size-4" />
          </Button>
        </form>
      </div>
    </div>
  );
}

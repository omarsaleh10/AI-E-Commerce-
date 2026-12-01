"use client";

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import {
  ArrowUp,
  Search,
  SlidersHorizontal,
  Square,
  X,
} from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

import { useCart } from "@/components/cart/cart-provider";
import { useAssistant } from "@/components/chat/assistant-context";
import { AssistantMarkdown } from "@/components/chat/assistant-markdown";
import { CartActionCard } from "@/components/chat/cart-action-card";
import { CompareCard } from "@/components/chat/compare-card";
import { OutfitCanvas } from "@/components/chat/outfit-canvas";
import { ProductCarousel } from "@/components/chat/product-carousel";
import { useSearchMemory } from "@/components/search/search-memory-provider";
import { TrailBlazes } from "@/components/trail-blazes";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useWishlist } from "@/components/wishlist/wishlist-provider";
import { type ChatMessage, type ShopperContext } from "@/lib/ai/schemas";
import { serializeFilters } from "@/lib/filter-params";
import { describeFilters } from "@/lib/format";
import { cartLineKey } from "@/lib/sizes";
import {
  EMPTY_STYLE_MEMORY,
  extractStyleMemory,
  hasStyleMemory,
  readStyleMemory,
  writeStyleMemory,
  type StyleMemory,
} from "@/lib/style-memory";

const CHAT_STORAGE_KEY = "trailmark.chat.v1";

// Created once at module scope: a new transport on every render would reset the
// chat's in-flight request.
const transport = new DefaultChatTransport<ChatMessage>({ api: "/api/chat" });

const SUGGESTIONS = [
  "Show me red jackets under $100",
  "Style a complete look for a rainy city day",
  "A black dress for dinner this weekend",
  "A navy blazer for the office",
] as const;

function readSavedMessages(): ChatMessage[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.sessionStorage.getItem(CHAT_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed as ChatMessage[];
  } catch {
    return [];
  }
}

function buildFollowUps(messages: readonly ChatMessage[]): string[] {
  const last = messages.at(-1);
  if (!last || last.role !== "assistant") return [];

  for (let i = last.parts.length - 1; i >= 0; i -= 1) {
    const part = last.parts[i];
    if (!part) continue;

    if (part.type === "tool-search_products" && part.state === "output-available") {
      const products = part.output.products;
      if (products.length === 0) {
        return ["Show me your bestsellers", "Browse jackets under $200"];
      }
      const isOutfit =
        part.output.query.includes(" + ") ||
        (products.length >= 2 &&
          new Set(products.map((p) => p.category)).size >= 2);

      if (isOutfit) {
        return [
          "Make this look more budget-friendly",
          "Swap to darker neutral colours",
          "Add a bag that matches this look",
        ];
      }

      const first = products[0];
      if (first) {
        return [
          `Style a complete outfit around the ${first.name}`,
          `Compare the ${first.name} with a similar option`,
          "Show cheaper alternatives",
        ];
      }
    }

    if (part.type === "tool-compare_products" && part.state === "output-available") {
      const first = part.output.products[0];
      if (first) {
        return [
          `Add the ${first.name} to my bag`,
          `Style an outfit around the ${first.name}`,
        ];
      }
    }
  }

  return [];
}

export function ChatPanel({
  onNavigate,
  resetSignal = 0,
}: {
  onNavigate?: () => void;
  resetSignal?: number;
}) {
  const [input, setInput] = useState("");
  const [styleMemory, setStyleMemory] = useState<StyleMemory>(EMPTY_STYLE_MEMORY);
  const { open, pendingPrompt, takePendingPrompt, viewingProduct } =
    useAssistant();
  const { lines: cartLines, subtotal: cartSubtotal, add: addToCart, remove: removeFromCart } =
    useCart();
  const { products: wishlistProducts } = useWishlist();
  const pathname = usePathname();

  const {
    messages,
    setMessages,
    sendMessage,
    regenerate,
    stop,
    status,
    error,
  } = useChat<ChatMessage>({
    transport,
  });

  const router = useRouter();
  const appliedToolCalls = useRef<Set<string>>(new Set());
  const recordedSearches = useRef<Set<string>>(new Set());
  const hydratedRef = useRef(false);
  const lastResetRef = useRef(resetSignal);
  const { remember } = useSearchMemory();
  const bottomAnchor = useRef<HTMLDivElement | null>(null);

  const busy = status === "submitted" || status === "streaming";
  const lastMessageId = messages.at(-1)?.id;

  // Hydrate persisted chat & style memory once on mount.
  useEffect(() => {
    if (hydratedRef.current) return;
    hydratedRef.current = true;
    const saved = readSavedMessages();
    if (saved.length > 0) {
      // Mark historical tool calls as already applied so hydrating never replays cart/nav side effects.
      for (const message of saved) {
        for (const part of message.parts) {
          if (
            (part.type === "tool-update_filters" ||
              part.type === "tool-manage_cart" ||
              part.type === "tool-search_products") &&
            "toolCallId" in part
          ) {
            appliedToolCalls.current.add(part.toolCallId);
            recordedSearches.current.add(part.toolCallId);
          }
        }
      }
      setMessages(saved);
    }
    setStyleMemory(readStyleMemory());
  }, [setMessages]);

  // Persist messages to sessionStorage whenever idle.
  useEffect(() => {
    if (!hydratedRef.current || busy) return;
    try {
      if (messages.length === 0) {
        window.sessionStorage.removeItem(CHAT_STORAGE_KEY);
      } else {
        window.sessionStorage.setItem(
          CHAT_STORAGE_KEY,
          JSON.stringify(messages.slice(-24)),
        );
      }
    } catch {
      /* ignore storage errors */
    }
  }, [messages, busy]);

  // Persist style memory.
  useEffect(() => {
    if (!hydratedRef.current) return;
    writeStyleMemory(styleMemory);
  }, [styleMemory]);

  // Handle "New conversation" button in the sheet header.
  useEffect(() => {
    if (resetSignal === lastResetRef.current) return;
    lastResetRef.current = resetSignal;
    stop();
    setMessages([]);
    appliedToolCalls.current.clear();
    recordedSearches.current.clear();
    try {
      window.sessionStorage.removeItem(CHAT_STORAGE_KEY);
    } catch {
      /* ignore */
    }
  }, [resetSignal, stop, setMessages]);

  const buildContext = useCallback(
    (memoryOverride?: StyleMemory): ShopperContext => ({
      pathname,
      ...(viewingProduct
        ? {
            viewingProduct: {
              id: viewingProduct.id,
              name: viewingProduct.name,
              category: viewingProduct.category,
              color: viewingProduct.color,
              price: viewingProduct.price,
              tags: viewingProduct.tags,
            },
          }
        : {}),
      cart: cartLines.map((line) => ({
        id: line.product.id,
        name: line.product.name,
        category: line.product.category,
        color: line.product.color,
        size: line.size,
        price: line.product.price,
        quantity: line.quantity,
      })),
      cartSubtotal,
      wishlist: wishlistProducts.slice(0, 12).map((p) => ({
        id: p.id,
        name: p.name,
        category: p.category,
        color: p.color,
        price: p.price,
      })),
      styleMemory: memoryOverride ?? styleMemory,
    }),
    [pathname, viewingProduct, cartLines, cartSubtotal, wishlistProducts, styleMemory],
  );

  const sendWithContext = useCallback(
    (text: string) => {
      const nextMemory = extractStyleMemory(text, styleMemory);
      setStyleMemory(nextMemory);
      void sendMessage(
        { text },
        { body: { context: buildContext(nextMemory) } },
      );
    },
    [styleMemory, sendMessage, buildContext],
  );

  useEffect(() => {
    if (!open || pendingPrompt === null || busy) return;
    const text = takePendingPrompt();
    if (text === null) return;
    sendWithContext(text);
  }, [open, pendingPrompt, busy, takePendingPrompt, sendWithContext]);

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
        if (
          part.type !== "tool-update_filters" &&
          part.type !== "tool-manage_cart"
        ) {
          continue;
        }
        if (part.state !== "output-available") continue;
        if (appliedToolCalls.current.has(part.toolCallId)) continue;

        if (part.type === "tool-update_filters") {
          appliedToolCalls.current.add(part.toolCallId);
          const { category, color, minPrice, maxPrice } = part.output.filters;
          router.push(
            serializeFilters("/shop", { category, color, minPrice, maxPrice }),
          );
          onNavigate?.();
        } else if (part.type === "tool-manage_cart") {
          appliedToolCalls.current.add(part.toolCallId);
          const { action, product, size, quantity } = part.output;
          if (!product) continue;
          if (action === "add") {
            addToCart(product, quantity, size);
            toast(`Added ${product.name} to cart`, {
              description: `Size ${size}`,
            });
          } else {
            removeFromCart(cartLineKey(product.id, size));
            toast(`Removed ${product.name} from cart`);
          }
        }
      }
    }
  }, [messages, router, onNavigate, addToCart, removeFromCart]);

  useEffect(() => {
    bottomAnchor.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages]);

  const followUps = useMemo(
    () => (busy ? [] : buildFollowUps(messages)),
    [messages, busy],
  );

  function submit(text: string): void {
    const trimmed = text.trim();
    if (trimmed.length === 0 || busy) return;

    setInput("");
    sendWithContext(trimmed);
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* Subtle context + style memory strip */}
      {(viewingProduct !== null || hasStyleMemory(styleMemory)) && (
        <div className="flex flex-wrap items-center gap-1.5 border-b bg-muted/30 px-4 py-2 text-[11px] text-muted-foreground">
          {viewingProduct && (
            <span className="inline-flex items-center gap-1 rounded-md border bg-background px-2 py-0.5 text-foreground/85">
              Viewing: <strong className="font-medium">{viewingProduct.name}</strong>
            </span>
          )}
          {styleMemory.size && (
            <button
              type="button"
              onClick={() =>
                setStyleMemory((prev) => {
                  const next = { ...prev };
                  delete next.size;
                  return next;
                })
              }
              className="inline-flex items-center gap-1 rounded-md border bg-background px-2 py-0.5 transition-colors hover:text-foreground"
            >
              Size {styleMemory.size}
              <X className="size-2.5" />
            </button>
          )}
          {styleMemory.maxBudget !== undefined && (
            <button
              type="button"
              onClick={() =>
                setStyleMemory((prev) => {
                  const next = { ...prev };
                  delete next.maxBudget;
                  return next;
                })
              }
              className="inline-flex items-center gap-1 rounded-md border bg-background px-2 py-0.5 transition-colors hover:text-foreground"
            >
              Under ${styleMemory.maxBudget}
              <X className="size-2.5" />
            </button>
          )}
          {styleMemory.vibe && (
            <button
              type="button"
              onClick={() =>
                setStyleMemory((prev) => {
                  const next = { ...prev };
                  delete next.vibe;
                  return next;
                })
              }
              className="inline-flex items-center gap-1 rounded-md border bg-background px-2 py-0.5 capitalize transition-colors hover:text-foreground"
            >
              {styleMemory.vibe}
              <X className="size-2.5" />
            </button>
          )}
          {styleMemory.avoidedColors.map((color) => (
            <button
              key={color}
              type="button"
              onClick={() =>
                setStyleMemory((prev) => ({
                  ...prev,
                  avoidedColors: prev.avoidedColors.filter((c) => c !== color),
                }))
              }
              className="inline-flex items-center gap-1 rounded-md border bg-background px-2 py-0.5 capitalize transition-colors hover:text-foreground"
            >
              No {color}
              <X className="size-2.5" />
            </button>
          ))}
        </div>
      )}

      <ScrollArea className="min-h-0 flex-1">
        <div className="flex flex-col gap-5 p-4">
          {messages.length === 0 && (
            <div className="space-y-4">
              <p className="text-sm leading-relaxed text-muted-foreground">
                Describe what you need in your own words. The assistant searches
                by meaning, compares pieces, builds outfits, and can update your
                bag or shop filters.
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
                    !part.output.relaxed &&
                    (part.output.query.includes(" + ") ||
                      (pickCount >= 2 &&
                        new Set(part.output.products.map((p) => p.category))
                          .size >= 2));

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

                  const label = part.output.relaxed
                    ? `Closest matches (${part.output.relaxedReason ?? "broadened search"})`
                    : pickCount === 1 && alternatives.length > 0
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

                if (part.type === "tool-compare_products") {
                  if (part.state !== "output-available") {
                    return (
                      <p
                        key={key}
                        className="flex items-center gap-1.5 text-xs text-muted-foreground"
                      >
                        <TrailBlazes size="sm" />
                        Comparing pieces…
                      </p>
                    );
                  }

                  return (
                    <CompareCard
                      key={key}
                      products={part.output.products}
                      focus={part.output.focus}
                      onSelect={onNavigate}
                    />
                  );
                }

                if (part.type === "tool-manage_cart") {
                  if (part.state !== "output-available") return null;
                  return <CartActionCard key={key} output={part.output} />;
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

          {followUps.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {followUps.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => submit(prompt)}
                  className="rounded-full border bg-background px-3 py-1 text-xs text-muted-foreground transition-colors hover:border-foreground/40 hover:text-foreground"
                >
                  {prompt}
                </button>
              ))}
            </div>
          )}

          {status === "submitted" && (
            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <TrailBlazes size="sm" />
              Thinking…
            </p>
          )}

          {error && (
            <div
              role="alert"
              className="flex items-center justify-between gap-3 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-xs text-destructive"
            >
              <span>{error.message}</span>
              <button
                type="button"
                onClick={() => void regenerate({ body: { context: buildContext() } })}
                className="shrink-0 rounded-md border border-destructive/30 bg-background px-2.5 py-1 text-[11px] font-medium text-foreground transition-colors hover:bg-muted"
              >
                Retry
              </button>
            </div>
          )}

          <div ref={bottomAnchor} />
        </div>
      </ScrollArea>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          submit(input);
        }}
        className="flex items-end gap-2 border-t p-3"
      >
        <textarea
          value={input}
          onChange={(event) => setInput(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              submit(input);
            }
          }}
          rows={1}
          placeholder="Ask for a piece, outfit, or comparison…"
          aria-label="Message the shopping assistant"
          className="max-h-32 min-h-10 flex-1 resize-none rounded-xl border bg-background px-3.5 py-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40"
        />
        {busy ? (
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => stop()}
            className="size-10 shrink-0 rounded-xl"
            aria-label="Stop generating"
            title="Stop generating"
          >
            <Square className="size-3.5 fill-current" />
          </Button>
        ) : (
          <Button
            type="submit"
            size="icon"
            disabled={input.trim().length === 0}
            className="size-10 shrink-0 rounded-xl"
            aria-label="Send message"
          >
            <ArrowUp className="size-4" />
          </Button>
        )}
      </form>
    </div>
  );
}

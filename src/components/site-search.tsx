"use client";

import { ArrowRight, Search } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { TrailBlazes } from "@/components/trail-blazes";
import { signalBusy, signalIdle } from "@/components/trail-loader";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { serializeSearch } from "@/lib/filter-params";
import { formatPrice } from "@/lib/format";
import { toSlug } from "@/lib/slug";
import { scoredProductSchema, type ScoredProduct } from "@/lib/types";

const SUGGESTIONS = [
  "a navy blazer for the office",
  "a black dress for dinner",
  "leather sneakers for the city",
] as const;

const MIN_QUERY = 2;

export function SiteSearch() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<ScoredProduct[]>([]);
  const [status, setStatus] = useState<
    "idle" | "loading" | "ready" | "error"
  >("idle");
  const [shortcut, setShortcut] = useState("⌘K");
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const mac = /Mac|iPhone|iPad/.test(navigator.platform);
    setShortcut(mac ? "⌘K" : "Ctrl K");
  }, []);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent): void {
      if (!(event.metaKey || event.ctrlKey)) return;
      if (event.key.toLowerCase() !== "k") return;
      event.preventDefault();
      setOpen((current) => !current);
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (!open) return;
    const frame = window.requestAnimationFrame(() => inputRef.current?.focus());
    return () => window.cancelAnimationFrame(frame);
  }, [open]);

  useEffect(() => {
    const trimmed = query.trim();

    if (trimmed.length < MIN_QUERY) {
      setResults([]);
      setStatus("idle");
      signalIdle();
      return;
    }

    const controller = new AbortController();
    let requestTimeout: number | undefined;
    const timer = window.setTimeout(() => {
      setStatus("loading");
      signalBusy();

      requestTimeout = window.setTimeout(() => {
        controller.abort("timeout");
      }, 12_000);

      void fetch(`/api/search?q=${encodeURIComponent(trimmed)}`, {
        signal: controller.signal,
      })
        .then(async (response) => {
          if (requestTimeout !== undefined) window.clearTimeout(requestTimeout);
          if (!response.ok) throw new Error("Search failed");
          const body: unknown = await response.json();
          const products = scoredProductSchema
            .array()
            .parse(
              typeof body === "object" && body !== null && "products" in body
                ? (body as { products: unknown }).products
                : [],
            );
          setResults(products);
          setStatus("ready");
          signalIdle();
        })
        .catch((error: unknown) => {
          if (requestTimeout !== undefined) window.clearTimeout(requestTimeout);
          if (error instanceof DOMException && error.name === "AbortError") {
            if (controller.signal.reason !== "timeout") return;
          }
          setResults([]);
          setStatus("error");
          signalIdle();
        });
    }, 280);

    return () => {
      controller.abort();
      window.clearTimeout(timer);
      if (requestTimeout !== undefined) window.clearTimeout(requestTimeout);
    };
  }, [query]);

  function goToShop(text: string): void {
    const trimmed = text.trim();
    if (trimmed.length < MIN_QUERY) return;

    setOpen(false);
    router.push(serializeSearch("/shop", { q: trimmed }));
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button
            variant="outline"
            aria-label="Search the catalogue"
            className="h-9 w-9 justify-center px-0 font-normal text-muted-foreground lg:w-52 lg:justify-between lg:px-3 xl:w-64"
          />
        }
      >
        <span className="flex items-center gap-2">
          <Search className="size-4 lg:size-3.5" />
          <span className="hidden lg:inline">Search</span>
        </span>
        <kbd className="hidden rounded border bg-muted px-1.5 py-px font-sans text-[10px] font-medium lg:inline">
          {shortcut}
        </kbd>
      </DialogTrigger>

      <DialogContent
        showCloseButton={false}
        className="top-[min(20vh,8rem)] translate-y-0 gap-0 overflow-hidden p-0 sm:max-w-lg"
      >
        <DialogTitle className="sr-only">Search the catalogue</DialogTitle>
        <DialogDescription className="sr-only">
          Search by meaning, not keywords. Press Enter to see all matches.
        </DialogDescription>

        <form
          onSubmit={(event) => {
            event.preventDefault();
            goToShop(query);
          }}
        >
          <div className="flex items-center gap-2 border-b px-3">
            <Search className="size-4 shrink-0 text-muted-foreground" />
            <input
              ref={inputRef}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Waterproof, packable, warm…"
              aria-label="Search query"
              className="h-12 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
            />
            <button type="submit" className="sr-only">
              Search
            </button>
            {status === "loading" && <TrailBlazes size="sm" />}
          </div>
        </form>

        <div className="max-h-80 overflow-y-auto p-2">
          {query.trim().length < MIN_QUERY ? (
            <ul className="flex flex-col gap-0.5 p-1">
              {SUGGESTIONS.map((suggestion) => (
                <li key={suggestion}>
                  <button
                    type="button"
                    onClick={() => {
                      setQuery(suggestion);
                      goToShop(suggestion);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                  >
                    <Search className="size-3.5 shrink-0" />
                    {suggestion}
                  </button>
                </li>
              ))}
            </ul>
          ) : status === "error" ? (
            <p className="px-3 py-8 text-center text-sm text-muted-foreground">
              Search did not finish. Try again, or press Enter to browse the shop.
            </p>
          ) : status !== "ready" ? (
            <p className="flex flex-col items-center gap-3 px-3 py-8 text-center text-sm text-muted-foreground">
              <TrailBlazes />
              Searching the catalogue…
            </p>
          ) : results.length === 0 ? (
            <p className="px-3 py-8 text-center text-sm text-muted-foreground">
              Nothing matched “{query.trim()}”. Try a looser description.
            </p>
          ) : (
            <ul className="flex flex-col gap-0.5">
              {results.map((product) => (
                <li key={product.id}>
                  <Link
                    href={`/products/${toSlug(product.name)}`}
                    onClick={() => setOpen(false)}
                    className="flex w-full items-center gap-3 rounded-lg p-2 text-left transition-colors hover:bg-muted"
                  >
                    <span className="relative size-12 shrink-0 overflow-hidden rounded-md bg-sand">
                      <Image
                        src={product.image_url}
                        alt=""
                        fill
                        sizes="48px"
                        className="object-cover"
                      />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">
                        {product.name}
                      </span>
                      <span className="block text-xs text-muted-foreground capitalize">
                        {product.color} · {product.category}
                      </span>
                    </span>
                    <span className="text-sm tabular-nums">
                      {formatPrice(product.price)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>

        {query.trim().length >= MIN_QUERY && (
          <Link
            href={serializeSearch("/shop", { q: query.trim() })}
            onClick={() => setOpen(false)}
            className="flex w-full items-center justify-between border-t px-4 py-3 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <span>View all results for “{query.trim()}”</span>
            <ArrowRight className="size-3.5" />
          </Link>
        )}
      </DialogContent>
    </Dialog>
  );
}

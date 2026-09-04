"use client";

import { ArrowUp } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type RefObject,
} from "react";

import { useAssistant } from "@/components/chat/assistant-context";
import { Button, buttonVariants } from "@/components/ui/button";
import { formatPrice } from "@/lib/format";
import {
  DEFAULT_HERO_QUERY,
  HERO_QUERIES,
  toHeroPreview,
} from "@/lib/hero";
import { toSlug } from "@/lib/slug";
import { scoredProductSchema, type Product } from "@/lib/types";
import { cn } from "@/lib/utils";

export { HERO_QUERIES };

const SEARCH_DEBOUNCE_MS = 280;

function cssColor(name: string, fallback: string): string {
  const value = getComputedStyle(document.documentElement)
    .getPropertyValue(name)
    .trim();
  return value.length > 0 ? value : fallback;
}

function FabricField({ hostRef }: { hostRef: RefObject<HTMLElement | null> }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointer = useRef({ x: 0.52, y: 0.4, tx: 0.52, ty: 0.4 });
  const lastInteract = useRef(0);
  const reduceMotion = useRef(false);

  const paint = useCallback((time: number) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || ctx === null) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (width === 0 || height === 0) return;

    const pixelW = Math.floor(width * dpr);
    const pixelH = Math.floor(height * dpr);
    if (canvas.width !== pixelW || canvas.height !== pixelH) {
      canvas.width = pixelW;
      canvas.height = pixelH;
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const sand = cssColor("--sand", "#efe6d4");
    const primary = cssColor("--primary", "#3d5943");
    const clay = cssColor("--clay", "#c2703a");
    const background = cssColor("--background", "#faf7f0");

    ctx.fillStyle = sand;
    ctx.fillRect(0, 0, width, height);

    const t = reduceMotion.current ? 0 : time * 0.00045;
    if (!reduceMotion.current && time - lastInteract.current > 1800) {
      pointer.current.tx = 0.5 + Math.sin(t * 0.9) * 0.22;
      pointer.current.ty = 0.42 + Math.cos(t * 0.65) * 0.14;
    }

    pointer.current.x += (pointer.current.tx - pointer.current.x) * 0.06;
    pointer.current.y += (pointer.current.ty - pointer.current.y) * 0.06;
    const px = pointer.current.x * width;
    const py = pointer.current.y * height;

    const layers = [
      { y: 0.28, amp: 28, hue: primary, alpha: 0.18, speed: 0.7 },
      { y: 0.42, amp: 36, hue: primary, alpha: 0.22, speed: 1 },
      { y: 0.58, amp: 42, hue: clay, alpha: 0.12, speed: 0.85 },
      { y: 0.74, amp: 30, hue: primary, alpha: 0.28, speed: 1.15 },
      { y: 0.9, amp: 22, hue: background, alpha: 0.55, speed: 0.6 },
    ];

    for (const [index, layer] of layers.entries()) {
      ctx.beginPath();
      ctx.moveTo(0, height);
      const step = Math.max(8, Math.round(width / 80));
      for (let x = 0; x <= width + step; x += step) {
        const nx = x / width;
        const wave =
          Math.sin(nx * 4.2 + t * layer.speed + index) * layer.amp +
          Math.sin(nx * 9 + t * 0.55 + index * 1.3) * (layer.amp * 0.28);
        const dx = x - px;
        const dy = height * layer.y - py;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const pull = Math.exp(-dist / 220) * 46;
        const y = height * layer.y + wave - pull;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(width, height);
      ctx.closePath();
      ctx.fillStyle = layer.hue;
      ctx.globalAlpha = layer.alpha;
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const host = hostRef.current;
    if (!canvas || host === null) return;

    reduceMotion.current = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    let frame = 0;
    let running = true;

    const tick = (time: number) => {
      if (!running) return;
      if (!document.hidden) paint(time);
      if (!reduceMotion.current && !document.hidden) {
        frame = window.requestAnimationFrame(tick);
      }
    };

    const start = () => {
      window.cancelAnimationFrame(frame);
      paint(performance.now());
      if (!reduceMotion.current && !document.hidden) {
        frame = window.requestAnimationFrame(tick);
      }
    };

    start();

    const onMove = (event: PointerEvent) => {
      const rect = host.getBoundingClientRect();
      pointer.current.tx = (event.clientX - rect.left) / rect.width;
      pointer.current.ty = (event.clientY - rect.top) / rect.height;
      lastInteract.current = performance.now();
    };

    const onResize = () => paint(performance.now());
    const observer = new ResizeObserver(onResize);
    observer.observe(host);

    const theme = new MutationObserver(() => paint(performance.now()));
    theme.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });

    host.addEventListener("pointermove", onMove);
    document.addEventListener("visibilitychange", start);

    return () => {
      running = false;
      window.cancelAnimationFrame(frame);
      host.removeEventListener("pointermove", onMove);
      document.removeEventListener("visibilitychange", start);
      observer.disconnect();
      theme.disconnect();
    };
  }, [hostRef, paint]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  );
}

async function searchPreview(query: string, signal: AbortSignal): Promise<Product[]> {
  const response = await fetch(
    `/api/search?q=${encodeURIComponent(query)}`,
    { signal },
  );
  if (!response.ok) return [];

  const body: unknown = await response.json();
  const raw =
    typeof body === "object" && body !== null && "products" in body
      ? (body as { products: unknown }).products
      : [];

  return scoredProductSchema.array().parse(
    Array.isArray(raw) ? raw : [],
  );
}

function HeroPick({
  pick,
  alternatives,
  queryLabel,
  loading,
  onPromote,
}: {
  pick: Product;
  alternatives: readonly Product[];
  queryLabel: string;
  loading: boolean;
  onPromote: (product: Product) => void;
}) {
  return (
    <div
      className={cn(
        "w-full max-w-sm transition-opacity duration-300 lg:ml-auto",
        loading && "opacity-60",
      )}
    >
      <p className="mb-3 text-xs text-muted-foreground">
        Best match for &ldquo;{queryLabel}&rdquo;
      </p>

      <Link
        href={`/products/${toSlug(pick.name)}`}
        className="group/pick block"
      >
        <div className="relative h-72 overflow-hidden rounded-2xl bg-background/50 shadow-lg ring-1 ring-black/5 sm:h-80 lg:h-[22rem]">
          <Image
            src={pick.image_url}
            alt={pick.name}
            fill
            priority
            sizes="(min-width: 1024px) 24rem, 90vw"
            className="object-cover transition-transform duration-500 ease-out group-hover/pick:scale-[1.03]"
          />
        </div>
        <div className="mt-3 flex items-baseline justify-between gap-3">
          <p className="font-display text-lg font-semibold leading-tight">
            {pick.name}
          </p>
          <p className="shrink-0 text-sm font-medium tabular-nums">
            {formatPrice(pick.price)}
          </p>
        </div>
        <p className="text-sm capitalize text-muted-foreground">{pick.color}</p>
      </Link>

      {alternatives.length > 0 ? (
        <div className="mt-4">
          <p className="mb-2 text-xs text-muted-foreground">Also consider</p>
          <ul className="flex gap-3">
            {alternatives.map((product) => (
              <li key={product.id} className="w-24 shrink-0">
                <button
                  type="button"
                  onClick={() => onPromote(product)}
                  aria-label={`Show ${product.name} as the pick`}
                  className="group/alt w-full text-left"
                >
                  <div className="relative aspect-4/5 overflow-hidden rounded-lg bg-background/50 ring-1 ring-black/5">
                    <Image
                      src={product.image_url}
                      alt=""
                      fill
                      sizes="96px"
                      className="object-cover transition-transform duration-500 ease-out group-hover/alt:scale-[1.04]"
                    />
                  </div>
                  <p className="mt-1.5 line-clamp-2 text-xs font-medium leading-snug">
                    {product.name}
                  </p>
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}

export function HomeHero({
  initialPick,
  initialAlternatives,
}: {
  initialPick: Product | null;
  initialAlternatives: Product[];
}) {
  const { ask } = useAssistant();
  const [query, setQuery] = useState("");
  const [previewQuery, setPreviewQuery] = useState(DEFAULT_HERO_QUERY);
  const [pick, setPick] = useState<Product | null>(initialPick);
  const [alternatives, setAlternatives] = useState(initialAlternatives);
  const [loading, setLoading] = useState(false);
  const fieldRef = useRef<HTMLElement | null>(null);
  const requestId = useRef(0);

  const applyPreview = useCallback((label: string, products: Product[]) => {
    const next = toHeroPreview(products);
    if (next.pick === null) return;
    setPreviewQuery(label);
    setPick(next.pick);
    setAlternatives(next.alternatives);
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) return;

    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      const id = ++requestId.current;
      setLoading(true);
      void searchPreview(trimmed, controller.signal)
        .then((products) => {
          if (id !== requestId.current) return;
          applyPreview(trimmed, products);
        })
        .catch((error: unknown) => {
          if (error instanceof DOMException && error.name === "AbortError") {
            return;
          }
        })
        .finally(() => {
          if (id === requestId.current) setLoading(false);
        });
    }, SEARCH_DEBOUNCE_MS);

    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [query, applyPreview]);

  function loadPreview(text: string): void {
    setPreviewQuery(text);
    const id = ++requestId.current;
    setLoading(true);
    const controller = new AbortController();
    void searchPreview(text, controller.signal)
      .then((products) => {
        if (id !== requestId.current) return;
        applyPreview(text, products);
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }
      })
      .finally(() => {
        if (id === requestId.current) setLoading(false);
      });
  }

  function submit(text: string): void {
    const trimmed = text.trim();
    if (trimmed.length === 0) {
      ask();
      return;
    }
    setQuery("");
    loadPreview(trimmed);
    ask(trimmed);
  }

  function promote(product: Product): void {
    if (pick === null || product.id === pick.id) return;
    setAlternatives(
      [pick, ...alternatives.filter((item) => item.id !== product.id)].slice(
        0,
        2,
      ),
    );
    setPick(product);
  }

  return (
    <section
      ref={fieldRef}
      className="relative isolate overflow-hidden bg-sand"
    >
      <FabricField hostRef={fieldRef} />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-background/85 via-background/25 to-transparent" />

      <div className="relative z-10 mx-auto grid w-full max-w-7xl items-start gap-8 px-4 py-12 sm:px-6 sm:py-14 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:items-center lg:gap-12 lg:py-16">
        <div className="max-w-xl space-y-5">
          <p className="eyebrow text-muted-foreground">Portfolio demo</p>
          <h1 className="font-display text-4xl leading-[1.05] font-semibold sm:text-5xl lg:text-6xl">
            Clothes for the week. Ask in plain language.
          </h1>
          <p className="max-w-lg text-base leading-relaxed text-muted-foreground">
            Jackets, shirts, jeans, dresses and sneakers. Type what you need.
            The assistant picks from the catalogue. Nothing here is for sale.
          </p>

          <form
            className="flex items-center gap-2 pt-1"
            onSubmit={(event) => {
              event.preventDefault();
              submit(query);
            }}
          >
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="What are you looking for?"
              aria-label="Ask the shopping assistant"
              className="h-12 min-w-0 flex-1 rounded-full border bg-background/80 px-5 text-sm shadow-sm outline-none backdrop-blur-sm transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40"
            />
            <Button
              type="submit"
              size="icon"
              className="size-12 rounded-full"
              aria-label="Ask the assistant"
            >
              <ArrowUp className="size-4" />
            </Button>
          </form>

          <ul className="flex flex-wrap gap-2">
            {HERO_QUERIES.map((suggestion) => (
              <li key={suggestion}>
                <button
                  type="button"
                  onClick={() => submit(suggestion)}
                  className={cn(
                    "rounded-full border bg-background/70 px-3 py-1.5 text-xs backdrop-blur-sm transition-colors hover:border-primary/40 hover:bg-background hover:text-foreground",
                    previewQuery === suggestion
                      ? "border-primary/40 text-foreground"
                      : "text-muted-foreground",
                  )}
                >
                  {suggestion}
                </button>
              </li>
            ))}
          </ul>

          <div className="pt-1">
            <Link
              href="/shop"
              className={cn(
                buttonVariants({ variant: "outline" }),
                "h-11 bg-background/70 px-5 text-sm backdrop-blur-sm",
              )}
            >
              Shop the collection
            </Link>
          </div>
        </div>

        {pick ? (
          <HeroPick
            pick={pick}
            alternatives={alternatives}
            queryLabel={previewQuery}
            loading={loading}
            onPromote={promote}
          />
        ) : null}
      </div>
    </section>
  );
}

export function ExampleAskList() {
  const { ask } = useAssistant();

  return (
    <ul className="space-y-2.5">
      {HERO_QUERIES.map((query) => (
        <li key={query}>
          <button
            type="button"
            onClick={() => ask(query)}
            className="w-full rounded-xl border bg-card px-4 py-3 text-left text-sm text-muted-foreground transition-colors hover:border-primary/40 hover:bg-background hover:text-foreground"
          >
            &ldquo;{query}&rdquo;
          </button>
        </li>
      ))}
    </ul>
  );
}

"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { useFormStatus } from "react-dom";

import { TrailBlazes } from "@/components/trail-blazes";
import { cn } from "@/lib/utils";

const BUSY = "trailmark:busy";
const IDLE = "trailmark:idle";

/** Survives history-wrap remounts: nuqs overwrites pushState, we re-wrap it. */
const trail = {
  start(): void {},
  finish(): void {},
  active: false,
  locationKey: "",
};

/** Start the global trail without a navigation (search fetch, slow actions). */
export function signalBusy(): void {
  window.dispatchEvent(new Event(BUSY));
}

export function signalIdle(): void {
  window.dispatchEvent(new Event(IDLE));
}

/** Drive the global trail from a boolean (search, `useActionState` pending). */
export function useTrailBusy(busy: boolean): void {
  useEffect(() => {
    if (!busy) {
      signalIdle();
      return;
    }
    signalBusy();
    return () => signalIdle();
  }, [busy]);
}

/** Drop inside a `<form action>` so server actions show the trail until they settle. */
export function TrailFormPending() {
  const { pending } = useFormStatus();
  useTrailBusy(pending);
  return null;
}

function TrailLoaderInner() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const locationKey = `${pathname}?${searchParams.toString()}`;

  const [state, setState] = useState<"idle" | "active" | "finishing">("idle");
  const [generation, setGeneration] = useState(0);
  const active = useRef(false);
  const hideTimer = useRef<number>(0);

  trail.locationKey = locationKey;

  function start(): void {
    window.clearTimeout(hideTimer.current);
    active.current = true;
    trail.active = true;
    setGeneration((current) => current + 1);
    setState("active");
    document.documentElement.dataset.trailBusy = "";
  }

  function finish(): void {
    if (!active.current) return;
    active.current = false;
    trail.active = false;
    setState("finishing");
    document.documentElement.removeAttribute("data-trail-busy");
    hideTimer.current = window.setTimeout(() => {
      setState("idle");
    }, 280);
  }

  trail.start = start;
  trail.finish = finish;

  useEffect(() => {
    finish();
  }, [locationKey]);

  useEffect(() => {
    function sameDocumentUrl(href: string): boolean {
      let next: URL;
      try {
        next = new URL(href, window.location.href);
      } catch {
        return true;
      }
      return (
        next.origin !== window.location.origin ||
        (next.pathname === window.location.pathname &&
          next.search === window.location.search)
      );
    }

    function onClick(event: MouseEvent): void {
      if (event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
        return;
      }

      const anchor = (event.target as Element | null)?.closest("a");
      if (!anchor || anchor.hasAttribute("download") || anchor.target === "_blank") {
        return;
      }

      const href = anchor.getAttribute("href");
      if (href === null || href.startsWith("#") || href.startsWith("mailto:")) {
        return;
      }

      if (sameDocumentUrl(href)) return;
      trail.start();
    }

    function onSubmit(event: SubmitEvent): void {
      if (event.defaultPrevented) return;
      const form = event.target;
      if (!(form instanceof HTMLFormElement)) return;
      if (form.method.toLowerCase() === "dialog") return;
      trail.start();
    }

    function onBusy(): void {
      trail.start();
    }

    function onIdle(): void {
      trail.finish();
    }

    // Capture runs before Next.js Link calls preventDefault, which would hide
    // the click from a bubbling listener.
    document.addEventListener("click", onClick, true);
    document.addEventListener("submit", onSubmit);
    window.addEventListener(BUSY, onBusy);
    window.addEventListener(IDLE, onIdle);
    window.addEventListener("popstate", onBusy);

    return () => {
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("submit", onSubmit);
      window.removeEventListener(BUSY, onBusy);
      window.removeEventListener(IDLE, onIdle);
      window.removeEventListener("popstate", onBusy);
    };
  }, []);

  useEffect(() => {
    type HistoryFn = History["pushState"] & { __trail?: boolean };

    function wrapsNavigation(url: string | URL | null | undefined): boolean {
      if (url === null || url === undefined || url === "") return false;
      try {
        const next = new URL(String(url), window.location.href);
        return `${next.pathname}?${next.searchParams.toString()}` !== trail.locationKey;
      } catch {
        return false;
      }
    }

    function wrap(method: "pushState" | "replaceState"): void {
      const current = history[method] as HistoryFn;
      if (current.__trail) return;

      const wrapped: HistoryFn = (data, unused, url) => {
        if (wrapsNavigation(url) && !trail.active) trail.start();
        return current.call(history, data, unused, url);
      };
      wrapped.__trail = true;
      history[method] = wrapped;
    }

    function install(): void {
      wrap("pushState");
      wrap("replaceState");
    }

    install();
    // nuqs re-assigns history.pushState after mount; re-wrap if that happens.
    const timer = window.setInterval(install, 200);

    return () => {
      window.clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    return () => {
      window.clearTimeout(hideTimer.current);
      document.documentElement.removeAttribute("data-trail-busy");
    };
  }, []);

  if (state === "idle") return null;

  return (
    <div
      key={generation}
      className={cn("trail-loader", state === "finishing" && "trail-loader-finishing")}
      role="progressbar"
      aria-hidden={state !== "active"}
      aria-label="Loading"
    >
      <span className="trail-loader-bar" />
      <svg
        className="trail-loader-ridge"
        viewBox="0 0 120 10"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path d="M0 8.5 14 6.2 22 7.4 38 2.2 48 5.1 63 1.4 78 6.6 91 3.8 120 8.2" />
      </svg>
      <TrailBlazes className="trail-loader-marks" size="sm" />
    </div>
  );
}

/** `useSearchParams` needs a Suspense boundary in the App Router. */
export function TrailLoader() {
  return (
    <Suspense fallback={null}>
      <TrailLoaderInner />
    </Suspense>
  );
}

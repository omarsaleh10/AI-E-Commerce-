"use client";

import { Maximize2 } from "lucide-react";
import Image from "next/image";
import { useState } from "react";

import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import { toSlug } from "@/lib/slug";

export function ProductGallery({
  name,
  imageUrl,
}: {
  name: string;
  imageUrl: string;
}) {
  const [zoomed, setZoomed] = useState(false);
  const [origin, setOrigin] = useState({ x: 50, y: 50 });
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const slug = toSlug(name);

  function handlePointerMove(event: React.PointerEvent<HTMLDivElement>): void {
    if (event.pointerType !== "mouse") return;
    const rect = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 100;
    const y = ((event.clientY - rect.top) / rect.height) * 100;
    setOrigin({
      x: Math.max(0, Math.min(100, x)),
      y: Math.max(0, Math.min(100, y)),
    });
  }

  return (
    <>
      <div
        className="group/gallery relative aspect-4/5 cursor-zoom-in overflow-hidden rounded-2xl bg-sand"
        style={{ viewTransitionName: `product-img-${slug}` }}
        onPointerEnter={(e) => {
          if (e.pointerType === "mouse") setZoomed(true);
        }}
        onPointerLeave={() => setZoomed(false)}
        onPointerMove={handlePointerMove}
        onClick={() => setLightboxOpen(true)}
        role="button"
        tabIndex={0}
        aria-label={`Inspect ${name} full screen`}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            setLightboxOpen(true);
          }
        }}
      >
        <Image
          src={imageUrl}
          alt={name}
          fill
          priority
          sizes="(min-width: 1024px) 50vw, 100vw"
          style={{
            transformOrigin: `${String(origin.x)}% ${String(origin.y)}%`,
            transform: zoomed ? "scale(1.45)" : "scale(1)",
          }}
          className="object-cover transition-transform duration-300 ease-out"
        />

        <span className="pointer-events-none absolute right-3 bottom-3 flex items-center gap-1.5 rounded-full border border-foreground/10 bg-background/85 px-2.5 py-1 text-[11px] font-medium text-foreground/85 backdrop-blur-xs opacity-0 transition-opacity duration-200 group-hover/gallery:opacity-100">
          <Maximize2 className="size-3" />
          Inspect
        </span>
      </div>

      <Dialog open={lightboxOpen} onOpenChange={setLightboxOpen}>
        <DialogContent className="overflow-hidden border bg-sand p-2 sm:max-w-3xl">
          <DialogTitle className="sr-only">{name}</DialogTitle>
          <div className="relative aspect-4/5 max-h-[82vh] w-full overflow-hidden rounded-lg bg-sand">
            <Image
              src={imageUrl}
              alt={name}
              fill
              sizes="(min-width: 768px) 768px, 95vw"
              className="object-contain"
            />
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

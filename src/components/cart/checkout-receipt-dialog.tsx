"use client";

import { ArrowUpRight, Check, Copy, FileText, Mail } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { useCart } from "@/components/cart/cart-provider";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatPrice } from "@/lib/format";
import {
  CONTACT_EMAIL,
  CV_URL,
  GITHUB_URL,
  LINKEDIN_URL,
  SITE_NAME,
} from "@/lib/site";
import { cartLineKey } from "@/lib/sizes";

const FREE_SHIPPING_THRESHOLD = 150;

export function CheckoutReceiptDialog({
  open,
  onOpenChange,
  onComplete,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onComplete?: () => void;
}) {
  const { lines, subtotal, clear } = useCart();
  const [copiedEmail, setCopiedEmail] = useState(false);

  const orderRef = useMemo(() => {
    const code = Math.abs(
      lines.reduce(
        (acc, line) => acc + line.product.name.length * 31 + line.quantity * 17,
        4091,
      ),
    )
      .toString(36)
      .toUpperCase()
      .slice(0, 6);
    return `OS-${code}`;
  }, [lines]);

  const dateLabel = useMemo(
    () =>
      new Intl.DateTimeFormat("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      }).format(new Date()),
    [],
  );

  const freeShipping = subtotal >= FREE_SHIPPING_THRESHOLD;

  function handleCopyEmail(): void {
    if (!CONTACT_EMAIL) return;
    void navigator.clipboard?.writeText(CONTACT_EMAIL);
    setCopiedEmail(true);
    toast("Email copied to clipboard");
    window.setTimeout(() => setCopiedEmail(false), 1800);
  }

  function handleClearAndContinue(): void {
    clear();
    onOpenChange(false);
    onComplete?.();
    toast("Demo bag cleared");
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="overflow-hidden border bg-background p-0 sm:max-w-md">
        <div className="bg-sand/45 px-6 pt-6 pb-5 text-center">
          <p className="font-mono text-[10px] tracking-[0.22em] text-muted-foreground uppercase">
            Boutique Demo Receipt
          </p>
          <DialogTitle className="font-display mt-1.5 text-2xl font-semibold tracking-tight">
            {SITE_NAME}
          </DialogTitle>
          <DialogDescription className="mt-1 font-mono text-[11px] text-muted-foreground">
            REF {orderRef} · {dateLabel}
          </DialogDescription>
        </div>

        <div className="space-y-4 px-6 py-5">
          {/* Itemized lines */}
          <ul className="max-h-48 space-y-2.5 overflow-y-auto border-y border-dashed py-3.5 font-mono text-xs">
            {lines.map((line) => (
              <li
                key={cartLineKey(line.product.id, line.size)}
                className="flex items-baseline justify-between gap-3"
              >
                <div className="min-w-0">
                  <span className="text-foreground">
                    {line.quantity}× {line.product.name}
                  </span>
                  <span className="ml-1.5 text-[10px] text-muted-foreground uppercase">
                    [{line.size}]
                  </span>
                </div>
                <span className="shrink-0 tabular-nums text-foreground">
                  {formatPrice(line.product.price * line.quantity)}
                </span>
              </li>
            ))}
          </ul>

          {/* Totals */}
          <div className="space-y-1.5 font-mono text-xs">
            <div className="flex justify-between text-muted-foreground">
              <span>Shipping</span>
              <span>{freeShipping ? "Complimentary" : "$0 (Demo)"}</span>
            </div>
            <div className="flex items-baseline justify-between border-t border-dashed pt-2 text-sm font-semibold text-foreground">
              <span>Total</span>
              <span className="tabular-nums">{formatPrice(subtotal)}</span>
            </div>
            <div className="flex justify-between text-[11px] text-primary">
              <span>Amount charged</span>
              <span>$0.00 — nothing ships</span>
            </div>
          </div>

          {/* Technical colophon */}
          <div className="rounded-lg border bg-muted/35 px-3.5 py-2.5 text-[11px] leading-relaxed text-muted-foreground">
            <p className="font-medium text-foreground">
              Built as a portfolio showcase by {SITE_NAME}.
            </p>
            <p className="mt-0.5 font-mono text-[10px]">
              Next.js 15 RSC · pgvector Hybrid RRF · Groq · Vercel AI SDK
            </p>
          </div>

          {/* Actions */}
          <div className="space-y-2 pt-1">
            <a
              href={GITHUB_URL}
              target="_blank"
              rel="noreferrer"
              className={buttonVariants({
                className: "h-10 w-full gap-1.5 text-xs",
              })}
            >
              Inspect source on GitHub
              <ArrowUpRight className="size-3.5" />
            </a>

            {(LINKEDIN_URL || CV_URL || CONTACT_EMAIL) && (
              <div className="flex flex-wrap gap-2">
                {LINKEDIN_URL && (
                  <a
                    href={LINKEDIN_URL}
                    target="_blank"
                    rel="noreferrer"
                    className={buttonVariants({
                      variant: "outline",
                      className: "h-9 flex-1 gap-1 text-xs",
                    })}
                  >
                    LinkedIn
                    <ArrowUpRight className="size-3" />
                  </a>
                )}
                {CV_URL && (
                  <a
                    href={CV_URL}
                    target="_blank"
                    rel="noreferrer"
                    className={buttonVariants({
                      variant: "outline",
                      className: "h-9 flex-1 gap-1 text-xs",
                    })}
                  >
                    <FileText className="size-3" />
                    CV
                  </a>
                )}
                {CONTACT_EMAIL && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleCopyEmail}
                    className="h-9 flex-1 gap-1 text-xs"
                  >
                    {copiedEmail ? (
                      <>
                        <Check className="size-3 text-primary" /> Copied
                      </>
                    ) : (
                      <>
                        <Mail className="size-3" />
                        <Copy className="size-2.5" /> Email
                      </>
                    )}
                  </Button>
                )}
              </div>
            )}

            <Button
              type="button"
              variant="ghost"
              onClick={handleClearAndContinue}
              className="h-9 w-full text-xs text-muted-foreground hover:text-foreground"
            >
              Clear bag &amp; continue browsing
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

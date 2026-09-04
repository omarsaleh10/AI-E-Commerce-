"use client";

import { Menu } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { CATEGORY_LINKS, categoryHref } from "@/lib/nav";

export function MobileNav() {
  const [open, setOpen] = useState(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        render={
            <Button variant="ghost" size="icon" className="xl:hidden" aria-label="Open menu" />
        }
      >
        <Menu className="size-5" />
      </SheetTrigger>

      <SheetContent side="left" className="w-72">
        <SheetHeader>
          <SheetTitle className="font-display text-lg">Omar Saleh</SheetTitle>
        </SheetHeader>

        <nav className="flex flex-col px-2">
          <Link
            href="/shop"
            onClick={() => setOpen(false)}
            className="rounded-md px-3 py-2.5 text-sm font-medium transition-colors hover:bg-muted"
          >
            Everything
          </Link>
          {CATEGORY_LINKS.map((link) => (
            <Link
              key={link.category}
              href={categoryHref(link.category)}
              onClick={() => setOpen(false)}
              className="flex flex-col gap-0.5 rounded-md px-3 py-2.5 transition-colors hover:bg-muted"
            >
              <span className="text-sm font-medium">{link.label}</span>
              <span className="text-xs text-muted-foreground">{link.blurb}</span>
            </Link>
          ))}
        </nav>
      </SheetContent>
    </Sheet>
  );
}

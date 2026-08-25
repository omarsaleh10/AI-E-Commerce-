"use client";

import { SlidersHorizontal } from "lucide-react";
import { useState } from "react";

import { FilterRail } from "@/components/shop/filter-rail";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

export function FilterSheet({ colors }: { colors: readonly string[] }) {
  const [open, setOpen] = useState(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        render={<Button variant="outline" size="sm" className="h-9 lg:hidden" />}
      >
        <SlidersHorizontal />
        Filters
      </SheetTrigger>

      <SheetContent side="left" className="w-80 overflow-y-auto">
        <SheetHeader>
          <SheetTitle className="font-display text-lg">Filters</SheetTitle>
        </SheetHeader>
        <div className="p-4">
          <FilterRail colors={colors} />
        </div>
      </SheetContent>
    </Sheet>
  );
}

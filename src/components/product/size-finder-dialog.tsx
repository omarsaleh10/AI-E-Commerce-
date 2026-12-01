"use client";

import { Ruler } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Slider } from "@/components/ui/slider";
import { type Category } from "@/lib/types";
import { cn } from "@/lib/utils";

type FitPreference = "tailored" | "regular" | "relaxed";

const FIT_OPTIONS: ReadonlyArray<{ value: FitPreference; label: string }> = [
  { value: "tailored", label: "Tailored" },
  { value: "regular", label: "Regular" },
  { value: "relaxed", label: "Relaxed" },
];

function recommendApparelSize(
  heightCm: number,
  weightKg: number,
  fit: FitPreference,
): string {
  // Simple editorial sizing heuristic combining height & weight index + fit offset.
  let score = (heightCm - 150) * 0.45 + (weightKg - 45) * 0.85;
  if (fit === "tailored") score -= 5;
  if (fit === "relaxed") score += 6;

  if (score < 16) return "XS";
  if (score < 28) return "S";
  if (score < 42) return "M";
  if (score < 56) return "L";
  return "XL";
}

function recommendFootwearSize(footCm: number, fit: FitPreference): string {
  const adjusted = fit === "relaxed" ? footCm + 0.4 : footCm;
  if (adjusted < 25.2) return "7";
  if (adjusted < 26.0) return "8";
  if (adjusted < 26.8) return "9";
  if (adjusted < 27.6) return "10";
  if (adjusted < 28.4) return "11";
  return "12";
}

export function SizeFinderTrigger({
  category,
  onApply,
}: {
  category: Category;
  onApply: (size: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [heightCm, setHeightCm] = useState(175);
  const [weightKg, setWeightKg] = useState(72);
  const [footCm, setFootCm] = useState(26.5);
  const [fit, setFit] = useState<FitPreference>("regular");

  const isFootwear = category === "footwear";
  const recommended = isFootwear
    ? recommendFootwearSize(footCm, fit)
    : recommendApparelSize(heightCm, weightKg, fit);

  function handleApply(): void {
    onApply(recommended);
    setOpen(false);
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1 text-xs text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline"
      >
        <Ruler className="size-3" />
        Find your size
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display text-lg font-semibold">
              Fit &amp; Size Finder
            </DialogTitle>
            <DialogDescription className="text-xs">
              Dial in your measurements and preferred drape for a quick size
              estimate.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-5 pt-2">
            {isFootwear ? (
              <div className="space-y-2">
                <div className="flex items-baseline justify-between text-xs">
                  <span className="text-muted-foreground">Foot length</span>
                  <span className="font-mono font-medium tabular-nums">
                    {footCm.toFixed(1)} cm
                  </span>
                </div>
                <Slider
                  min={24}
                  max={29.5}
                  step={0.5}
                  value={[footCm]}
                  onValueChange={(val) => {
                    const next = Array.isArray(val) ? val[0] : val;
                    if (typeof next === "number") setFootCm(next);
                  }}
                />
              </div>
            ) : (
              <>
                <div className="space-y-2">
                  <div className="flex items-baseline justify-between text-xs">
                    <span className="text-muted-foreground">Height</span>
                    <span className="font-mono font-medium tabular-nums">
                      {heightCm} cm
                    </span>
                  </div>
                  <Slider
                    min={150}
                    max={200}
                    step={1}
                    value={[heightCm]}
                    onValueChange={(val) => {
                      const next = Array.isArray(val) ? val[0] : val;
                      if (typeof next === "number") setHeightCm(next);
                    }}
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex items-baseline justify-between text-xs">
                    <span className="text-muted-foreground">Weight</span>
                    <span className="font-mono font-medium tabular-nums">
                      {weightKg} kg
                    </span>
                  </div>
                  <Slider
                    min={45}
                    max={115}
                    step={1}
                    value={[weightKg]}
                    onValueChange={(val) => {
                      const next = Array.isArray(val) ? val[0] : val;
                      if (typeof next === "number") setWeightKg(next);
                    }}
                  />
                </div>
              </>
            )}

            <div className="space-y-2">
              <p className="text-xs text-muted-foreground">Fit preference</p>
              <div className="grid grid-cols-3 gap-1.5">
                {FIT_OPTIONS.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setFit(option.value)}
                    className={cn(
                      "rounded-lg border py-2 text-xs font-medium transition-colors",
                      fit === option.value
                        ? "border-foreground bg-foreground text-background"
                        : "bg-background text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between rounded-xl border bg-sand/50 px-4 py-3">
              <div>
                <p className="text-[11px] uppercase tracking-wider text-muted-foreground">
                  Suggested size
                </p>
                <p className="font-display text-2xl font-semibold">
                  {recommended}
                </p>
              </div>
              <Button type="button" onClick={handleApply} className="h-9 px-4 text-xs">
                Use size {recommended}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

import { z } from "zod";

import { KNOWN_COLORS } from "@/lib/colors";

export const STYLE_MEMORY_STORAGE_KEY = "trailmark.style-memory.v1";

export const styleMemorySchema = z.object({
  size: z.string().min(1).max(16).optional(),
  avoidedColors: z.array(z.string().min(1).max(32)).max(6).default([]),
  maxBudget: z.number().positive().max(10000).optional(),
  vibe: z.string().min(2).max(40).optional(),
});

export type StyleMemory = z.infer<typeof styleMemorySchema>;

export const EMPTY_STYLE_MEMORY: StyleMemory = {
  avoidedColors: [],
};

const VIBE_PATTERNS: ReadonlyArray<{ pattern: RegExp; label: string }> = [
  { pattern: /\bminimalist\b/i, label: "minimalist" },
  { pattern: /\btailored\b|\bsmart[- ]?casual\b|\boffice\b/i, label: "tailored" },
  { pattern: /\brelaxed\b|\boversized\b|\bcasual\b/i, label: "relaxed" },
  { pattern: /\bneutral(?:s| tones?)?\b|\bearthy\b/i, label: "neutral tones" },
  { pattern: /\bmonochrome\b|\ball[- ]?black\b/i, label: "monochrome" },
  { pattern: /\boutdoor\b|\btrail\b|\btechnical\b/i, label: "technical" },
  { pattern: /\bevening\b|\bformal\b|\bdressy\b/i, label: "evening" },
];

/**
 * Deterministically extracts persistent shopper preferences from a user message
 * so the assistant remembers them across turns without burning an extra LLM step.
 */
export function extractStyleMemory(
  text: string,
  current: StyleMemory,
): StyleMemory {
  const next: StyleMemory = {
    ...current,
    avoidedColors: [...current.avoidedColors],
  };

  // Explicit size mentions: "I wear size M", "size L", "I'm a medium", "shoe size 10"
  const sizeMatch = text.match(
    /\b(?:i\s+wear|i'm\s+a|im\s+a|my\s+size\s+is|size)\s+(xs|s|m|l|xl|extra\s+small|small|medium|large|extra\s+large|7|8|9|10|11|12)\b/i,
  );
  if (sizeMatch?.[1]) {
    const raw = sizeMatch[1].toLowerCase().replace(/\s+/g, " ");
    const mapped: Record<string, string> = {
      "extra small": "XS",
      small: "S",
      medium: "M",
      large: "L",
      "extra large": "XL",
    };
    next.size = mapped[raw] ?? raw.toUpperCase();
  }

  // Negated colours: "not red", "no black", "avoid green", "hate yellow", "nothing orange"
  for (const color of KNOWN_COLORS) {
    const escaped = color.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const negateRe = new RegExp(
      `\\b(?:not|no|never|avoid|hate|dislike|without|except|nothing)\\s+(?:anything\\s+)?${escaped}\\b`,
      "i",
    );
    if (negateRe.test(text) && !next.avoidedColors.includes(color)) {
      next.avoidedColors = [...next.avoidedColors, color].slice(0, 6);
    }
  }

  // Budget ceiling: "under $150", "below 200", "budget is $120", "max $180"
  const budgetMatch = text.match(
    /\b(?:under|below|max|maximum|budget(?:\s+is|\s+of)?|less\s+than)\s*\$?\s*(\d{2,4})\b/i,
  );
  if (budgetMatch?.[1]) {
    const parsed = Number.parseInt(budgetMatch[1], 10);
    if (Number.isFinite(parsed) && parsed >= 20 && parsed <= 5000) {
      next.maxBudget = parsed;
    }
  }

  // Style vibe
  for (const { pattern, label } of VIBE_PATTERNS) {
    if (pattern.test(text)) {
      next.vibe = label;
      break;
    }
  }

  return next;
}

export function hasStyleMemory(memory: StyleMemory): boolean {
  return (
    memory.size !== undefined ||
    memory.avoidedColors.length > 0 ||
    memory.maxBudget !== undefined ||
    memory.vibe !== undefined
  );
}

export function readStyleMemory(): StyleMemory {
  if (typeof window === "undefined") return EMPTY_STYLE_MEMORY;
  try {
    const raw = window.sessionStorage.getItem(STYLE_MEMORY_STORAGE_KEY);
    if (!raw) return EMPTY_STYLE_MEMORY;
    const parsed = styleMemorySchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : EMPTY_STYLE_MEMORY;
  } catch {
    return EMPTY_STYLE_MEMORY;
  }
}

export function writeStyleMemory(memory: StyleMemory): void {
  if (typeof window === "undefined") return;
  try {
    if (!hasStyleMemory(memory)) {
      window.sessionStorage.removeItem(STYLE_MEMORY_STORAGE_KEY);
      return;
    }
    window.sessionStorage.setItem(
      STYLE_MEMORY_STORAGE_KEY,
      JSON.stringify(memory),
    );
  } catch {
    /* private mode or quota exceeded */
  }
}

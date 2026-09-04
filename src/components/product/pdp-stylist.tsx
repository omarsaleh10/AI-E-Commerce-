"use client";

import { ArrowUp, Sparkles } from "lucide-react";
import { useId, useState } from "react";

import { useAssistant } from "@/components/chat/assistant-context";
import { Button } from "@/components/ui/button";
import { type Product } from "@/lib/types";

type StylingSuggestion = {
  label: string;
  prompt: string;
};

function buildSuggestions(product: Product): StylingSuggestion[] {
  const tags = (product.tags ?? []).map((t) => t.toLowerCase());

  const suggestions: StylingSuggestion[] = [
    {
      label: "Style a complete look around this piece",
      prompt: `Style a complete outfit around the ${product.name} in ${product.color}. Recommend pieces from the catalogue that layer and complement it naturally.`,
    },
  ];

  if (tags.some((t) => ["evening", "dinner", "formal", "date"].includes(t))) {
    suggestions.push({
      label: "Style for an evening dinner",
      prompt: `How would you dress up the ${product.name} for an evening dinner or night out? What shoes and outer layers from the store work best?`,
    });
  } else if (tags.some((t) => ["office", "work", "tailored", "commute"].includes(t))) {
    suggestions.push({
      label: "Wear to the office",
      prompt: `How would you style the ${product.name} for a modern professional office look? Suggest matching pieces.`,
    });
  } else if (tags.some((t) => ["rain", "waterproof", "storm"].includes(t))) {
    suggestions.push({
      label: "Outfit for a rainy day",
      prompt: `What pieces from our catalogue pair with the ${product.name} to create a functional, stylish rainy-day look?`,
    });
  } else if (tags.some((t) => ["cold", "winter", "wool"].includes(t))) {
    suggestions.push({
      label: "Cold weather layering",
      prompt: `How can I layer the ${product.name} for cold winter weather? Build an outfit around it.`,
    });
  } else {
    suggestions.push({
      label: "Casual weekend styling",
      prompt: `How would you style the ${product.name} for a casual weekend look? Recommend versatile pieces.`,
    });
  }

  suggestions.push({
    label: `What colors pair with ${product.color}?`,
    prompt: `What colors and fabric textures in the store pair best with the ${product.color} ${product.name}?`,
  });

  if (product.category === "footwear") {
    suggestions.push({
      label: "What pants & tops match?",
      prompt: `What pants and tops from our catalogue look best with the ${product.name}?`,
    });
  } else {
    suggestions.push({
      label: "Recommended footwear & bags",
      prompt: `What footwear and bags from our collection would complete a look with the ${product.name}?`,
    });
  }

  return suggestions;
}

export function PdpStylist({ product }: { product: Product }) {
  const { ask } = useAssistant();
  const [customQuery, setCustomQuery] = useState("");
  const inputId = useId();

  const suggestions = buildSuggestions(product);

  function handlePromptClick(prompt: string): void {
    ask(prompt);
  }

  function handleFormSubmit(event: React.FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    const trimmed = customQuery.trim();
    if (trimmed.length === 0) return;

    setCustomQuery("");
    ask(`Regarding the ${product.name} (${product.color} ${product.category}): ${trimmed}`);
  }

  return (
    <section
      aria-labelledby="pdp-stylist-heading"
      className="relative overflow-hidden rounded-2xl border border-primary/20 bg-sand/35 p-5 shadow-2xs sm:p-7"
    >
      <div className="space-y-2">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-primary uppercase tracking-wider">
          <Sparkles className="size-3.5" />
          <span>Stylist Concierge</span>
        </div>

        <h3
          id="pdp-stylist-heading"
          className="font-display text-xl font-semibold text-foreground sm:text-2xl"
        >
          How would you wear the {product.name}?
        </h3>

        <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
          Ask our AI assistant for styling ideas, occasion advice, or complete outfit
          pairings pulled straight from the store catalogue.
        </p>
      </div>

      {/* Suggestion Chips */}
      <div className="mt-5 flex flex-wrap gap-2">
        {suggestions.map((suggestion) => (
          <button
            key={suggestion.label}
            type="button"
            onClick={() => handlePromptClick(suggestion.prompt)}
            className="group flex items-center gap-1.5 rounded-full border bg-background/80 px-3.5 py-1.5 text-xs font-medium text-muted-foreground shadow-2xs transition-all hover:border-primary/50 hover:bg-background hover:text-foreground"
          >
            <Sparkles className="size-3 text-primary/70 transition-transform group-hover:scale-110" />
            <span>{suggestion.label}</span>
          </button>
        ))}
      </div>

      {/* Ask Question Form */}
      <form onSubmit={handleFormSubmit} className="mt-5 flex items-center gap-2">
        <div className="relative flex-1">
          <input
            id={inputId}
            value={customQuery}
            onChange={(event) => setCustomQuery(event.target.value)}
            placeholder={`Ask about fit, styling, or what to pair with this ${product.category}…`}
            aria-label={`Ask the stylist about ${product.name}`}
            className="h-10 w-full rounded-full border bg-background/90 px-4 text-xs outline-none transition-colors placeholder:text-muted-foreground/80 focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40"
          />
        </div>

        <Button
          type="submit"
          size="icon"
          disabled={customQuery.trim().length === 0}
          className="size-10 shrink-0 rounded-full"
          aria-label="Send question to stylist"
        >
          <ArrowUp className="size-4" />
        </Button>
      </form>
    </section>
  );
}

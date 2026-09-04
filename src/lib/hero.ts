import { type Product } from "@/lib/types";

export const HERO_QUERIES = [
  "a navy blazer for the office",
  "a black dress I can wear to dinner",
  "comfortable sneakers for walking around the city",
] as const;

export const DEFAULT_HERO_QUERY = HERO_QUERIES[0];

export type HeroPreview = {
  pick: Product | null;
  alternatives: Product[];
};

/**
 * First result is the featured pick. Alternatives prefer a different colour
 * so the hero does not show three navy jackets in a row.
 */
export function toHeroPreview(products: readonly Product[]): HeroPreview {
  const pick = products[0] ?? null;
  if (pick === null) return { pick: null, alternatives: [] };

  const rest = products.filter((product) => product.id !== pick.id);
  const pickColor = pick.color.toLowerCase();
  const differentColor = rest.filter(
    (product) => product.color.toLowerCase() !== pickColor,
  );
  const sameColor = rest.filter(
    (product) => product.color.toLowerCase() === pickColor,
  );

  return {
    pick,
    alternatives: [...differentColor, ...sameColor].slice(0, 2),
  };
}

/** First paint without waiting on an embedding round-trip. */
export function fallbackHeroPreview(
  products: readonly Product[],
): HeroPreview {
  const pick =
    products.find((product) => product.name === "Nightshift Wool Blazer") ??
    products.find(
      (product) =>
        product.category === "jackets" &&
        product.color.toLowerCase() === "navy",
    ) ??
    products.find((product) => product.category === "jackets") ??
    products[0] ??
    null;

  if (pick === null) return { pick: null, alternatives: [] };

  const siblings = products.filter(
    (product) =>
      product.id !== pick.id && product.category === pick.category,
  );

  return toHeroPreview([pick, ...siblings]);
}

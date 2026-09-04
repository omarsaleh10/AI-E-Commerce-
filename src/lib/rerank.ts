import { KNOWN_COLORS } from "@/lib/colors";
import { inferSpecificFilters } from "@/lib/intent";
import { type ProductFilters, type ScoredProduct } from "@/lib/types";

const TAG_HINTS: ReadonlyArray<readonly [RegExp, string]> = [
  [/\boffice\b|\bwork\b|\bdesk\b|\bcommute\b|\btailored\b/, "office"],
  [/\bdinner\b|\bevening\b|\bdate\b|\bwedding\b|\bformal\b/, "evening"],
  [/\brain\b|\bwet\b|\bwaterproof\b|\bstorm\b/, "rain"],
  [/\bwinter\b|\bcold\b|\bwarm(?:th)?\b|\binsulated\b|\bdown\b/, "cold"],
  [/\bhot\b|\bheat\b|\bsummer\b|\blinen\b|\bbreathable\b/, "heat"],
  [/\bweekend\b|\bcasual\b|\beveryday\b/, "casual"],
  [/\btravel\b|\bflight\b|\bpackable\b/, "travel"],
  [/\bhike\b|\bhiking\b|\btrail\b|\boutdoor\b/, "trail"],
  [/\bwool\b|\bmerino\b/, "wool"],
  [/\bleather\b/, "leather"],
  [/\bbag\b|\btote\b|\bbriefcase\b/, "bag"],
  [/\bsilk\b/, "silk"],
  [/\bdenim\b|\bjeans?\b/, "denim"],
  [/\bcotton\b/, "cotton"],
  [/\bwaterproof\b|\bhardshell\b|\bshell\b/, "waterproof"],
];

function tokensOf(query: string): string[] {
  return query
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((token) => token.length >= 2);
}

function hintedTags(query: string): string[] {
  const haystack = query.toLowerCase();
  return TAG_HINTS.filter(([pattern]) => pattern.test(haystack)).map(
    ([, tag]) => tag,
  );
}

function lexicalCoverage(product: ScoredProduct, tokens: readonly string[]): number {
  if (tokens.length === 0) return 0;
  const haystack = [
    product.name,
    product.description,
    product.color,
    product.category,
    ...(product.tags ?? []),
  ]
    .join(" ")
    .toLowerCase();

  let hits = 0;
  for (const token of tokens) {
    if (haystack.includes(token)) hits += 1;
  }
  return hits / tokens.length;
}

/**
 * Reorders a short candidate list. Colour, category, budget and tag overlap
 * beat a slightly higher MiniLM score when the shopper named those things.
 * Safe to run on 10–20 rows; do not call this on the full catalogue.
 */
export function rerankProducts({
  products,
  query,
  filters,
  limit,
}: {
  products: readonly ScoredProduct[];
  query: string;
  filters: ProductFilters;
  limit: number;
}): ScoredProduct[] {
  if (products.length <= 1) return [...products].slice(0, limit);

  const inferred = inferSpecificFilters(query, filters);
  const tokens = tokensOf(query);
  const tags = hintedTags(query);
  const namedColor =
    inferred.color ??
    KNOWN_COLORS.find((name) => tokens.includes(name)) ??
    null;

  const scored = products.map((product) => {
    let score = product.similarity;
    const productColor = product.color.toLowerCase();
    const productTags = new Set(
      (product.tags ?? []).map((tag) => tag.toLowerCase()),
    );

    if (namedColor !== null) {
      if (productColor === namedColor) score += 0.18;
      else score -= 0.22;
    }

    for (const name of KNOWN_COLORS) {
      if (
        new RegExp(`\\b(?:not|no|except|without)\\s+${name}\\b`, "i").test(query) &&
        productColor === name
      ) {
        score -= 0.3;
      }
    }

    if (inferred.category !== null) {
      if (product.category === inferred.category) score += 0.14;
      else score -= 0.2;
    }

    if (inferred.maxPrice !== null) {
      if (product.price <= inferred.maxPrice) score += 0.06;
      else score -= 0.28;
    }

    if (inferred.minPrice !== null && product.price < inferred.minPrice) {
      score -= 0.2;
    }

    score += lexicalCoverage(product, tokens) * 0.16;

    for (const tag of tags) {
      if (productTags.has(tag)) score += 0.08;
    }

    if (
      /\b(?:bag|tote|briefcase)\b/.test(query.toLowerCase()) &&
      !/\b(?:pack|hike|trail|backpack)\b/.test(query.toLowerCase())
    ) {
      if (/\bpack\b/i.test(product.name)) score -= 0.22;
      if (/\btote\b|\bbriefcase\b/i.test(product.name)) score += 0.2;
    }

    return { product, score };
  });

  scored.sort((a, b) => b.score - a.score);

  return scored.slice(0, limit).map(({ product, score }) => ({
    ...product,
    similarity: Math.max(0, Math.min(1, score)),
  }));
}

export function candidateLimit(limit: number): number {
  return Math.min(24, Math.max(limit * 4, 12));
}

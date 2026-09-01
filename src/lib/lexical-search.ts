import { type Product, type ScoredProduct } from "@/lib/types";

function tokensOf(query: string): string[] {
  return query
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((token) => token.length >= 2);
}

/**
 * Keyword ranking used when a query embedding is unavailable (Vercel without
 * Hugging Face). The catalogue is small, so scoring in process is cheaper than
 * a round-trip embedding model that may never return.
 */
export function rankByLexicalMatch(
  products: readonly Product[],
  query: string,
  limit: number,
): ScoredProduct[] {
  const needle = query.trim().toLowerCase();
  if (needle.length < 2) return [];

  const tokens = tokensOf(needle);

  const scored = products
    .map((product) => {
      const name = product.name.toLowerCase();
      const description = product.description.toLowerCase();
      const color = product.color.toLowerCase();
      const category = product.category.toLowerCase();
      const haystack = `${name} ${description} ${color} ${category}`;

      if (name.includes(needle)) {
        return { ...product, similarity: 0.92 };
      }

      if (tokens.length === 0) {
        return haystack.includes(needle)
          ? { ...product, similarity: 0.55 }
          : { ...product, similarity: 0 };
      }

      let hits = 0;
      for (const token of tokens) {
        if (haystack.includes(token)) hits += 1;
      }
      if (hits === 0) return { ...product, similarity: 0 };

      const coverage = hits / tokens.length;
      let boost = 0;
      if (tokens.some((token) => name.includes(token))) boost += 0.18;
      if (tokens.some((token) => color.includes(token) || category.includes(token))) {
        boost += 0.1;
      }

      return {
        ...product,
        similarity: Math.min(0.88, 0.32 + coverage * 0.4 + boost),
      };
    })
    .filter((product) => product.similarity > 0)
    .sort((a, b) => b.similarity - a.similarity);

  return scored.slice(0, limit);
}

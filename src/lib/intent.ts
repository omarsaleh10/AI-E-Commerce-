import { KNOWN_COLORS } from "@/lib/colors";
import { type Category, type ProductFilters } from "@/lib/types";

export const CATEGORY_WORDS: ReadonlyArray<readonly [RegExp, Category]> = [
  [/\bdresses?\b|\bslips?\b/, "dresses"],
  [/\bjackets?\b|\bcoats?\b|\bparkas?\b|\bshells?\b|\bblazers?\b|\btrench(?:es)?\b/, "jackets"],
  [/\bshirts?\b|\btees?\b|\bblouses?\b|\bhoodies?\b|\bpolos?\b|\bcrewnecks?\b|\bsweaters?\b|\bknitwear\b/, "tops"],
  [/\bpants?\b|\btrousers?\b|\bjeans?\b|\bshorts?\b|\bchinos?\b|\bjoggers?\b/, "pants"],
  [/\bshoes?\b|\bsneakers?\b|\bboots?\b|\bloafers?\b|\bflats?\b|\btrainers?\b/, "footwear"],
  [/\bbelts?\b|\bscar(?:f|ves)\b|\bsocks?\b|\bbeanies?\b/, "accessories"],
  [/\bpacks?\b|\bbackpacks?\b|\bweekenders?\b/, "gear"],
];

/** Fills colour/category/budget the model (or a raw search box) left blank. */
export function inferSpecificFilters(
  query: string,
  filters: ProductFilters,
): ProductFilters {
  const haystack = query.toLowerCase();
  let { category, color, maxPrice } = filters;

  if (color === null) {
    const named = KNOWN_COLORS.find((name) => {
      if (!new RegExp(`\\b${name}\\b`, "i").test(haystack)) return false;
      return !new RegExp(`\\b(?:not|no|except|without)\\s+${name}\\b`, "i").test(
        haystack,
      );
    });
    if (named !== undefined) color = named;
  }

  if (category === null) {
    const named = CATEGORY_WORDS.find(([pattern]) => pattern.test(haystack));
    if (named !== undefined) category = named[1];
  }

  if (maxPrice === null) {
    const ceiling =
      haystack.match(
        /\b(?:under|below|beneath|max(?:imum)?|up to|less than|cheaper than|within)\s*\$?\s*(\d{2,4})\b/,
      ) ?? haystack.match(/\$\s*(\d{2,4})\s*(?:or less|and under)\b/);
    if (ceiling?.[1] !== undefined) {
      const parsed = Number(ceiling[1]);
      if (Number.isFinite(parsed) && parsed > 0) maxPrice = parsed;
    }
  }

  return { ...filters, category, color, maxPrice };
}

/** Browse phrasing should not collapse to a single featured pick. */
export function isBrowseQuery(query: string): boolean {
  return /\b(what|which|show me what|anything you (?:have|got)|have you got|options|selection)\b/i.test(
    query,
  );
}

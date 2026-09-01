import { type MetadataRoute } from "next";

import { CATALOGUE } from "@/lib/catalogue";
import { CATEGORY_LINKS, categoryHref } from "@/lib/nav";
import { getSiteUrl } from "@/lib/site-url";
import { toSlug } from "@/lib/slug";

/**
 * Built from the bundled catalogue rather than the database, so generating the
 * sitemap never depends on Supabase being reachable at build time.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const origin = getSiteUrl();

  return [
    { url: origin, changeFrequency: "weekly", priority: 1 },
    { url: `${origin}/shop`, changeFrequency: "daily", priority: 0.9 },
    ...CATEGORY_LINKS.map((link) => ({
      url: `${origin}${categoryHref(link.category)}`,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
    ...CATALOGUE.map((product) => ({
      url: `${origin}/products/${toSlug(product.name)}`,
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
  ];
}

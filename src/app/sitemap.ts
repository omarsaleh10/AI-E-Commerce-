import { type MetadataRoute } from "next";

import { CATALOGUE } from "@/lib/catalogue";
import { CATEGORY_LINKS, categoryHref } from "@/lib/nav";
import { toSlug } from "@/lib/slug";

const BASE_URL = "http://localhost:3000";

/**
 * Built from the bundled catalogue rather than the database, so generating the
 * sitemap never depends on Supabase being reachable at build time.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: BASE_URL, changeFrequency: "weekly", priority: 1 },
    { url: `${BASE_URL}/shop`, changeFrequency: "daily", priority: 0.9 },
    ...CATEGORY_LINKS.map((link) => ({
      url: `${BASE_URL}${categoryHref(link.category)}`,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
    ...CATALOGUE.map((product) => ({
      url: `${BASE_URL}/products/${toSlug(product.name)}`,
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
  ];
}

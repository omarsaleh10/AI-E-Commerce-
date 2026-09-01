import { type MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/api/", "/admin", "/account", "/auth/"],
    },
    sitemap: "http://localhost:3000/sitemap.xml",
  };
}

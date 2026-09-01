import type { NextConfig } from "next";

function actionOrigins(): string[] {
  const hosts = new Set<string>(["localhost:3000"]);

  const site = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (site !== undefined && site.length > 0) {
    try {
      const href = site.includes("://") ? site : `https://${site}`;
      hosts.add(new URL(href).host);
    } catch {
      /* ignore malformed SITE_URL at build */
    }
  }

  const vercel = process.env.VERCEL_URL?.trim();
  if (vercel !== undefined && vercel.length > 0) {
    hosts.add(vercel.replace(/^https?:\/\//, ""));
  }

  return [...hosts];
}

const nextConfig: NextConfig = {
  // Persistent Node (`next start` / Docker) keeps the embedding model warm.
  output: "standalone",
  poweredByHeader: false,
  // An unrelated lockfile in the user's home directory makes Next infer the
  // wrong workspace root, which mistraces server files at build time.
  outputFileTracingRoot: process.cwd(),
  // Transformers.js loads onnxruntime-node, a native addon that must stay
  // outside the bundler graph or the .node binaries fail to resolve at runtime.
  serverExternalPackages: ["@huggingface/transformers", "onnxruntime-node"],
  experimental: {
    serverActions: {
      allowedOrigins: actionOrigins(),
    },
  },
  images: {
    // Product art already ships as WebP. Asking the optimiser to also emit
    // AVIF produced corrupt files for some sources (Alpine Shell at w=640,
    // Basalt Softshell at w=384), which show as a broken image on refresh.
    formats: ["image/webp"],
    // /admin accepts an arbitrary https image URL, so the host cannot be known
    // ahead of time. The trade-off is that the optimiser will fetch any https
    // image on request; narrow this to the hosts you actually use if the app is
    // ever exposed publicly.
    remotePatterns: [{ protocol: "https", hostname: "**" }],
  },
  async headers() {
    const security = [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "X-Frame-Options", value: "DENY" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      {
        key: "Permissions-Policy",
        value: "camera=(), microphone=(), geolocation=()",
      },
    ];

    if (process.env.NODE_ENV === "production") {
      security.push({
        key: "Strict-Transport-Security",
        value: "max-age=63072000; includeSubDomains; preload",
      });
    }

    return [{ source: "/:path*", headers: security }];
  },
};

export default nextConfig;

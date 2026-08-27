import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // An unrelated lockfile in the user's home directory makes Next infer the
  // wrong workspace root, which mistraces server files at build time.
  outputFileTracingRoot: process.cwd(),
  // Transformers.js loads onnxruntime-node, a native addon that must stay
  // outside the bundler graph or the .node binaries fail to resolve at runtime.
  serverExternalPackages: ["@huggingface/transformers", "onnxruntime-node"],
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
};

export default nextConfig;

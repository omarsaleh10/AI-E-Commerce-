import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // An unrelated lockfile in the user's home directory makes Next infer the
  // wrong workspace root, which mistraces server files at build time.
  outputFileTracingRoot: process.cwd(),
  // Transformers.js loads onnxruntime-node, a native addon that must stay
  // outside the bundler graph or the .node binaries fail to resolve at runtime.
  serverExternalPackages: ["@huggingface/transformers", "onnxruntime-node"],
  images: {
    // Product art ships from public/, so no remote patterns are needed.
    formats: ["image/avif", "image/webp"],
  },
};

export default nextConfig;

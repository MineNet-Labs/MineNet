import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Self-contained server bundle (.next/standalone) for the Docker image.
  output: "standalone",
  cacheComponents: true,
  partialPrefetching: true,
  // Photos come from Unsplash's CDN already sized and compressed (w=, q=,
  // auto=format), so the browser loads them directly instead of through the
  // Next.js image optimizer, whose server-side fetch times out on slow links.
  images: { unoptimized: true, remotePatterns: [{ protocol: "https", hostname: "images.unsplash.com" }] },
  turbopack: {
    // RainbowKit's Base Account connector imports the Coinbase CDP server SDK
    // (subscriptions, x402 payments), whose optional deps aren't installed.
    // MineNet never uses it, so it resolves to a stub.
    resolveAlias: { "@coinbase/cdp-sdk": "./src/lib/cdp-stub.ts" },
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;

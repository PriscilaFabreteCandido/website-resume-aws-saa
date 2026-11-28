import type { NextConfig } from "next";

// Site 100% estático para S3 + CloudFront: sem servidor, sem API routes,
// sem Server Actions, sem middleware/proxy e sem ISR.
const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;

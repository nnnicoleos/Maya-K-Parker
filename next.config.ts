import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["@electric-sql/pglite", "pg"],
  outputFileTracingIncludes: {
    "/*": ["./migrations/**/*"],
  },
  images: {
    unoptimized: true,
  },
  agentRules: false,
};

export default nextConfig;

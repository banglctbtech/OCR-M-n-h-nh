import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["pg", "better-sqlite3"],
  // Allow ~80 MB video uploads through the proxy body buffer (default is 10 MB).
  // See node_modules/next/dist/docs/.../proxyClientMaxBodySize.md
  experimental: {
    proxyClientMaxBodySize: "85mb",
  },
  // Lean image for Docker only — Cursor publish-app / local builds stay default.
  ...(process.env.DOCKER_BUILD === "1" ? { output: "standalone" as const } : {}),
};

export default nextConfig;

import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Pin the trace root to this project. Without it Next walks up and finds an
  // unrelated lockfile in the home directory.
  outputFileTracingRoot: __dirname,
};

export default nextConfig;

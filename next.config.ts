import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Static HTML export into out/, served by GitHub Pages (no Node server there).
  // The repo is PiwPiyolett.github.io, so the site lives at the domain root and needs no basePath.
  output: "export",
  // GitHub Pages has no image optimizer; the site uses plain <img> anyway.
  images: { unoptimized: true },
};

export default nextConfig;

import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Sembunyikan logo Next.js di pojok layar saat npm run dev. Error tetap ditampilkan.
  devIndicators: false,
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async redirects() {
    return [
      {
        // Dashboard sekarang ada di "/". Alamat lama tetap bisa dibuka.
        source: "/dashboard",
        destination: "/",
        permanent: false,
      },
      {
        source: "/categories",
        destination: "/books",
        permanent: false,
      },
    ];
  },
};

export default nextConfig;

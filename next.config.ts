import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,

  allowedDevOrigins: [
    "192.168.1.14",
    "*.trycloudflare.com",
  ],

  experimental: {
    serverActions: {
      bodySizeLimit: "110mb",

      allowedOrigins: [
        "localhost:3000",
        "192.168.1.14:3000",
        "192.168.1.14",
        "*.trycloudflare.com",
      ],
    },

    // Augmente la limite de taille des requêtes passant par proxy.ts.
    // La valeur par défaut de Next.js est de 10 Mo.
    proxyClientMaxBodySize: "110mb",
  },

  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "*.supabase.co",
        pathname: "/storage/v1/object/public/**",
      },
    ],
  },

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
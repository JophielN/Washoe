import type { NextConfig } from "next";

const isVercel = Boolean(process.env.VERCEL);

const nextConfig: NextConfig = {
  // Local monorepo only — avoid breaking Vercel when apps/web is the root
  ...(process.env.VERCEL
    ? {}
    : {
        turbopack: {
          root: "../..",
        },
      }),
  // Allow Cloudflare quick tunnels to load Next.js assets in dev
  allowedDevOrigins: ["*.trycloudflare.com"],
  // Halaman lacak sudah digabung ke riwayat order
  async redirects() {
    return [
      { source: "/lacak", destination: "/akun/riwayat", permanent: false },
    ];
  },
  async rewrites() {
    // On Vercel, clients hit the API via NEXT_PUBLIC_API_URL (see public-url.ts).
    // Local proxy only for tunnel/dev: /backend → Nest.
    if (isVercel) return [];

    return [
      {
        source: "/backend/:path*",
        destination: "http://127.0.0.1:3001/:path*",
      },
    ];
  },
};

export default nextConfig;

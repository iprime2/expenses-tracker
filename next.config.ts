import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Going back to a tab within 30 seconds shows it at once. Every save clears this, so only a change
  // made on another device can show up that much later.
  experimental: { staleTimes: { dynamic: 30 } },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ];
  },
};

export default nextConfig;

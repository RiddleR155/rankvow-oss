import type { NextConfig } from "next";

/**
 * Avatars live in a public Supabase Storage bucket. Allow that host through
 * the image optimiser — most of this app's traffic is phones on mobile data,
 * so unoptimised user uploads are not an option.
 */
function supabaseImagePattern() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const hostname = url ? new URL(url).hostname : "**.supabase.co";
  return {
    protocol: "https" as const,
    hostname,
    pathname: "/storage/v1/**",
  };
}

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [supabaseImagePattern()],
  },
  async headers() {
    return [
      {
        source: "/sw.js",
        headers: [
          { key: "Cache-Control", value: "public, max-age=0, must-revalidate" },
          { key: "Service-Worker-Allowed", value: "/" },
        ],
      },
    ];
  },
};

export default nextConfig;

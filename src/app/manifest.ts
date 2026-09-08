import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Rankvow — Verified rank. Real matches.",
    short_name: "Rankvow",
    description:
      "Find verified, rank-appropriate Tekken 8 opponents and Valorant teammates. Verified rank. Real matches.",
    start_url: "/browse",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#08080C",
    theme_color: "#08080C",
    categories: ["games", "social"],
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
    shortcuts: [
      { name: "Browse squads", url: "/browse" },
      { name: "Post a listing", url: "/create" },
    ],
  };
}

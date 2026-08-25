"use client";

import { useEffect, useRef, useState } from "react";

import { clsx } from "@/lib/clsx";

/**
 * Looping hero background for the marketing surfaces.
 *
 * The footage is ours: `scripts/generate-hero-video.mjs` renders it from
 * scratch — radar sweep, ping rings, HUD grid, particle field — in the ink
 * and violet of the token layer. No game capture, no stock licence, nothing
 * anyone can send a takedown for.
 *
 * Degrades in the order you'd want: reduced-motion visitors and any browser
 * that can't play it get the poster frame, which is the same artwork.
 */
export function HeroVideo({ className }: { className?: string }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    // Autoplay can still be refused; the poster underneath covers that case.
    video.play().then(
      () => setPlaying(true),
      () => setPlaying(false),
    );

    function onVisibility() {
      if (!video) return;
      if (document.hidden) video.pause();
      else void video.play().catch(() => {});
    }

    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  return (
    <div className={clsx("overflow-hidden", className)} aria-hidden="true">
      <video
        ref={videoRef}
        className={clsx(
          "absolute inset-0 size-full object-cover transition-opacity duration-1000",
          playing ? "opacity-100" : "opacity-0",
        )}
        poster="/media/hero-poster.jpg"
        muted
        loop
        playsInline
        preload="metadata"
      >
        <source src="/media/hero-loop.webm" type="video/webm" />
        <source src="/media/hero-loop.mp4" type="video/mp4" />
      </video>

      {/* Poster sits underneath so there is never an empty rectangle. */}
      <div
        className="absolute inset-0 -z-10 bg-cover bg-center"
        style={{ backgroundImage: "url(/media/hero-poster.jpg)" }}
      />

      {/* Violet bloom, then a wash that pulls contrast back for the hero text. */}
      <div className="drift pointer-events-none absolute top-1/3 -left-1/4 size-[44rem] rounded-full bg-accent/14 blur-[130px]" />
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(8,8,12,0.66),rgba(8,8,12,0.86)_58%,var(--color-ink))]" />
    </div>
  );
}

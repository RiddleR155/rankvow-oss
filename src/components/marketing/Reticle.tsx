"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Reticle cursor for marketing surfaces only.
 *
 * Never mounted inside the app shell: the verification upload and chat are
 * precision, form-heavy work where a replaced cursor is a liability rather
 * than a flourish.
 *
 * Degrades to the native cursor whenever it can't be justified — coarse
 * pointers, reduced-motion preferences, or no JavaScript at all.
 */
export function Reticle() {
  const [enabled, setEnabled] = useState(false);
  const [pressed, setPressed] = useState(false);
  const [hot, setHot] = useState(false);
  const ringRef = useRef<HTMLDivElement>(null);
  const dotRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    function evaluate() {
      setEnabled(fine.matches && !reduceMotion.matches);
    }

    evaluate();
    fine.addEventListener("change", evaluate);
    reduceMotion.addEventListener("change", evaluate);

    return () => {
      fine.removeEventListener("change", evaluate);
      reduceMotion.removeEventListener("change", evaluate);
    };
  }, []);

  useEffect(() => {
    if (!enabled) {
      document.documentElement.classList.remove("rv-reticle-active");
      return;
    }

    document.documentElement.classList.add("rv-reticle-active");

    let x = window.innerWidth / 2;
    let y = window.innerHeight / 2;
    let ringX = x;
    let ringY = y;
    let frame = 0;

    function onMove(event: PointerEvent) {
      x = event.clientX;
      y = event.clientY;

      const target = event.target as HTMLElement | null;
      setHot(
        Boolean(target?.closest("a, button, input, select, textarea, label")),
      );

      if (dotRef.current) {
        dotRef.current.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      }
    }

    // The ring lags the dot slightly — reads as a scope settling on target.
    function loop() {
      ringX += (x - ringX) * 0.22;
      ringY += (y - ringY) * 0.22;
      if (ringRef.current) {
        ringRef.current.style.transform = `translate3d(${ringX}px, ${ringY}px, 0)`;
      }
      frame = requestAnimationFrame(loop);
    }

    const down = () => setPressed(true);
    const up = () => setPressed(false);

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", down);
    window.addEventListener("pointerup", up);
    frame = requestAnimationFrame(loop);

    return () => {
      document.documentElement.classList.remove("rv-reticle-active");
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", down);
      window.removeEventListener("pointerup", up);
      cancelAnimationFrame(frame);
    };
  }, [enabled]);

  if (!enabled) return null;

  const scale = pressed ? 0.82 : hot ? 1.35 : 1;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[100]"
    >
      <div
        ref={ringRef}
        className="absolute left-0 top-0 will-change-transform"
        style={{ transition: "opacity 200ms" }}
      >
        <svg
          width="44"
          height="44"
          viewBox="0 0 44 44"
          fill="none"
          className="-translate-x-1/2 -translate-y-1/2 transition-transform duration-200 ease-out"
          style={{ transform: `translate(-50%, -50%) scale(${scale})` }}
        >
          <circle
            cx="22"
            cy="22"
            r="13"
            stroke="var(--color-accent)"
            strokeOpacity={hot ? 0.9 : 0.55}
            strokeWidth="1.2"
            strokeDasharray="5 4"
          />
          <path
            d="M22 3v6M22 35v6M3 22h6M35 22h6"
            stroke="var(--color-accent)"
            strokeOpacity={hot ? 0.9 : 0.5}
            strokeWidth="1.4"
            strokeLinecap="round"
          />
        </svg>
      </div>

      <div ref={dotRef} className="absolute left-0 top-0 will-change-transform">
        <span className="block size-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent" />
      </div>
    </div>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";

/**
 * A number that arrives rather than appears.
 *
 * Used only on figures that mean "how many people" — online, going, waiting.
 * Those are the numbers somebody is actually looking for, and a count that
 * ticks up reads as live where a static one reads as a screenshot.
 *
 * Animates on mount and whenever the value changes, so a presence update moves
 * the figure instead of swapping it.
 */
export function CountUp({
  value,
  duration = 600,
  className,
}: {
  value: number;
  duration?: number;
  className?: string;
}) {
  const [shown, setShown] = useState(value);
  const fromRef = useRef(value);
  const frameRef = useRef<number | undefined>(undefined);

  useEffect(() => {
    const from = fromRef.current;
    const delta = value - from;
    if (delta === 0) return;

    // Reduced motion still lands on the right figure — it just gets there in
    // one frame instead of over half a second.
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const start = performance.now();

    const step = (now: number) => {
      const t = reduced ? 1 : Math.min(1, (now - start) / duration);
      // Ease-out: fast off the mark, settles gently on the final figure.
      const eased = 1 - Math.pow(1 - t, 3);
      setShown(Math.round(from + delta * eased));
      if (t < 1) frameRef.current = requestAnimationFrame(step);
      else fromRef.current = value;
    };

    frameRef.current = requestAnimationFrame(step);
    return () => {
      if (frameRef.current) cancelAnimationFrame(frameRef.current);
      fromRef.current = value;
    };
  }, [value, duration]);

  return (
    <span className={className} suppressHydrationWarning>
      {shown}
    </span>
  );
}

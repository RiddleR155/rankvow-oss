"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { ReactNode } from "react";

import { clsx } from "@/lib/clsx";

export type TabOption = {
  value: string;
  label: string;
  icon?: ReactNode;
};

/**
 * Tabs whose highlight physically travels between positions.
 *
 * One absolutely-positioned marker is measured against the active button and
 * moved with a transform, so switching slides and resizes it rather than
 * snapping a class from one button to another. Re-measured on resize.
 */
export function SlidingTabs({
  options,
  value,
  onChange,
  ariaLabel,
  className,
}: {
  options: TabOption[];
  value: string;
  onChange: (value: string) => void;
  ariaLabel: string;
  className?: string;
}) {
  const listRef = useRef<HTMLDivElement>(null);
  const buttonsRef = useRef<Record<string, HTMLButtonElement | null>>({});
  const [marker, setMarker] = useState<{ left: number; width: number } | null>(
    null,
  );

  const measure = () => {
    const list = listRef.current;
    const active = buttonsRef.current[value];
    if (!list || !active) return;
    const listBox = list.getBoundingClientRect();
    const activeBox = active.getBoundingClientRect();
    setMarker({ left: activeBox.left - listBox.left, width: activeBox.width });
  };

  // Layout effect so the marker is in place on first paint.
  useLayoutEffect(measure, [value, options.length]);

  useEffect(() => {
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  });

  return (
    <div
      ref={listRef}
      role="tablist"
      aria-label={ariaLabel}
      className={clsx("relative flex border border-line bg-ink/60", className)}
    >
      {/* The travelling marker: a filled block with a bright top rule. */}
      <span
        aria-hidden="true"
        className={clsx(
          "absolute inset-y-0 bg-accent/16",
          "transition-[transform,width] duration-[340ms] ease-[cubic-bezier(0.32,0.72,0,1)]",
          marker ? "opacity-100" : "opacity-0",
        )}
        style={
          marker
            ? { transform: `translateX(${marker.left}px)`, width: marker.width }
            : undefined
        }
      >
        <span className="absolute inset-x-0 top-0 h-0.5 bg-accent shadow-[0_0_14px_var(--color-accent)]" />
      </span>

      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            ref={(node) => {
              buttonsRef.current[option.value] = node;
            }}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(option.value)}
            className={clsx(
              "relative z-10 flex flex-1 items-center justify-center gap-2 px-3 py-3",
              "font-mono text-micro font-semibold tracking-[0.16em] uppercase",
              "transition-colors duration-200",
              active ? "text-accent-lite" : "text-faint hover:text-paper",
            )}
          >
            {option.icon}
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

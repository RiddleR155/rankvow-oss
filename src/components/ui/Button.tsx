import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

import { clsx } from "@/lib/clsx";

type Variant = "primary" | "secondary" | "ghost" | "danger";
type Size = "md" | "sm" | "lg";

/**
 * Buttons match the record language: a clipped corner, monospace label in
 * caps, and a diagonal light sweep that crosses the face on hover. They grow
 * a touch under the pointer and compress when pressed.
 */
const base = clsx(
  "sheen relative inline-flex items-center justify-center gap-2",
  "font-mono font-semibold tracking-[0.14em] uppercase",
  "[clip-path:polygon(0_0,calc(100%-10px)_0,100%_10px,100%_100%,10px_100%,0_calc(100%-10px))]",
  "transition-[transform,scale,box-shadow,background,border-color,color,filter] duration-200 ease-out",
  "hover:scale-[1.025] active:scale-[0.975]",
  "disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:scale-100 disabled:active:scale-100",
  "focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-accent-lite",
);

const variants: Record<Variant, string> = {
  primary: clsx(
    "bg-[linear-gradient(135deg,var(--color-accent-lite),var(--color-accent)_55%,var(--color-accent-deep))]",
    "text-white",
    "shadow-[0_10px_28px_-12px_rgba(139,92,246,0.9),inset_0_1px_0_rgba(255,255,255,0.35)]",
    "hover:shadow-[0_16px_40px_-12px_rgba(139,92,246,1),inset_0_1px_0_rgba(255,255,255,0.5)]",
    "hover:brightness-110",
  ),
  secondary: clsx(
    "border border-line bg-ink-700/70 text-paper backdrop-blur-sm",
    "hover:border-accent/60 hover:text-accent-lite",
    "hover:shadow-[0_12px_30px_-16px_rgba(139,92,246,0.9)]",
  ),
  ghost: clsx(
    "text-muted hover:bg-accent/10 hover:text-accent-lite",
    "hover:shadow-[inset_0_0_0_1px_rgba(139,92,246,0.4),0_0_16px_-6px_var(--color-accent)]",
  ),
  danger: clsx(
    "border border-danger/50 bg-danger/10 text-danger",
    "hover:border-danger/80 hover:bg-danger/18",
  ),
};

const sizes: Record<Size, string> = {
  lg: "min-h-13 px-7 text-caption",
  md: "min-h-11 px-5 text-micro",
  sm: "min-h-9 px-3.5 text-micro",
};

export function buttonClass(
  variant: Variant = "primary",
  size: Size = "md",
  className?: string,
) {
  return clsx(base, variants[variant], sizes[size], className);
}

export function Button({
  variant = "primary",
  size = "md",
  className,
  children,
  ...props
}: ComponentProps<"button"> & { variant?: Variant; size?: Size }) {
  return (
    <button {...props} className={buttonClass(variant, size, className)}>
      {children}
    </button>
  );
}

export function ButtonLink({
  variant = "primary",
  size = "md",
  className,
  children,
  ...props
}: ComponentProps<typeof Link> & {
  variant?: Variant;
  size?: Size;
  children: ReactNode;
}) {
  return (
    <Link {...props} className={buttonClass(variant, size, className)}>
      {children}
    </Link>
  );
}

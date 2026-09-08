import type { ComponentProps, ReactNode } from "react";

import { clsx } from "@/lib/clsx";

/**
 * Fields are form lines on a printed sheet: a monospace label above a flat
 * well with a violet underscore that lights up on focus. No rounded pills —
 * the underline is the affordance.
 */
const controlClass = clsx(
  "w-full bg-ink/70 px-3.5 py-2.5 text-body text-paper",
  "border border-line border-b-2 border-b-line",
  "placeholder:text-faint transition-[border-color,background,box-shadow] duration-150",
  "hover:border-line/80 hover:bg-ink/90",
  "focus:border-b-accent focus:bg-ink focus:shadow-[0_6px_20px_-14px_rgba(139,92,246,0.9)]",
  "focus-visible:outline-none disabled:opacity-50",
);

export function Field({
  label,
  hint,
  htmlFor,
  children,
  optional,
}: {
  label: ReactNode;
  hint?: ReactNode;
  htmlFor?: string;
  children: ReactNode;
  optional?: boolean;
}) {
  return (
    <div className="space-y-2">
      <label
        htmlFor={htmlFor}
        className="flex items-baseline gap-2 font-mono text-micro tracking-[0.2em] text-faint uppercase"
      >
        {label}
        {optional && (
          <span className="normal-case tracking-normal">— optional</span>
        )}
      </label>
      {children}
      {hint && <p className="text-caption text-muted">{hint}</p>}
    </div>
  );
}

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input {...props} className={clsx(controlClass, className)} />;
}

export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return (
    <textarea
      {...props}
      className={clsx(controlClass, "resize-y", className)}
    />
  );
}

export function Select({
  className,
  children,
  ...props
}: ComponentProps<"select">) {
  return (
    <select
      {...props}
      className={clsx(
        controlClass,
        "appearance-none bg-[image:var(--caret)] bg-[length:10px] bg-[position:right_0.9rem_center] bg-no-repeat pr-9",
        '[--caret:url(\'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 6"><path d="M1 1l4 4 4-4" stroke="%239A9AAE" stroke-width="1.6" fill="none" stroke-linecap="round"/></svg>\')]',
        className,
      )}
    >
      {children}
    </select>
  );
}

/** A checkbox as a full-width record row. */
export function CheckRow({
  label,
  description,
  className,
  ...props
}: ComponentProps<"input"> & { label: string; description?: string }) {
  return (
    <label
      className={clsx(
        "group flex cursor-pointer items-start gap-3 border border-line bg-ink-700/60 px-3.5 py-3",
        "transition-[border-color,background] duration-150 hover:border-accent/40",
        "has-checked:border-accent/60 has-checked:bg-accent/10",
        className,
      )}
    >
      <input
        type="checkbox"
        {...props}
        className="mt-0.5 size-4 shrink-0 accent-[var(--color-accent)]"
      />
      <span>
        <span className="block font-display text-body font-medium text-paper">
          {label}
        </span>
        {description && (
          <span className="mt-0.5 block text-caption text-muted">
            {description}
          </span>
        )}
      </span>
    </label>
  );
}

/**
 * Multi-select chips. Selected chips take the clipped-corner treatment and a
 * violet fill so a set of selections reads at a glance.
 */
export function ChipCheck({
  label,
  className,
  ...props
}: ComponentProps<"input"> & { label: string }) {
  return (
    <label className={clsx("cursor-pointer", className)}>
      <input type="checkbox" {...props} className="peer sr-only" />
      <span
        className={clsx(
          "inline-flex min-h-9 items-center border border-line bg-ink-700/60 px-3.5",
          "font-mono text-micro tracking-[0.12em] text-muted uppercase",
          "[clip-path:polygon(0_0,calc(100%-8px)_0,100%_8px,100%_100%,8px_100%,0_calc(100%-8px))]",
          "transition-[transform,translate,background,border-color,color,box-shadow] duration-150",
          "hover:-translate-y-px hover:border-accent/45 hover:text-paper",
          "peer-checked:border-accent peer-checked:bg-accent/20 peer-checked:text-accent-lite",
          "peer-checked:shadow-[0_8px_20px_-12px_rgba(139,92,246,1)]",
          "peer-focus-visible:outline-2 peer-focus-visible:outline-offset-3 peer-focus-visible:outline-accent-lite",
        )}
      >
        {label}
      </span>
    </label>
  );
}

export function FormError({ children }: { children?: ReactNode }) {
  if (!children) return null;
  return (
    <p
      role="alert"
      className="rise border border-danger/50 border-l-2 border-l-danger bg-danger/10 px-3.5 py-2.5 font-mono text-micro tracking-wide text-danger"
    >
      {children}
    </p>
  );
}

export function FormNotice({ children }: { children?: ReactNode }) {
  if (!children) return null;
  return (
    <p className="rise border border-accent/40 border-l-2 border-l-accent bg-accent/10 px-3.5 py-2.5 text-caption text-paper">
      {children}
    </p>
  );
}

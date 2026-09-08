import type { CSSProperties, ReactNode } from "react";

import { clsx } from "@/lib/clsx";

/**
 * The signature surface of the app: a printed record.
 *
 * Top-right corner cut away like an ID card, a coloured rank spine down the
 * left edge, and a hairline along the cut so the notch reads as deliberate
 * rather than as a rendering accident.
 */
export function Record({
  children,
  className,
  spineColor,
  hover = false,
  deal,
  as: Tag = "div",
}: {
  children: ReactNode;
  className?: string;
  /** Tier colour for the left spine. Omit for the default violet. */
  spineColor?: string;
  hover?: boolean;
  /** Stagger offset in ms — records deal in from the left. */
  deal?: number;
  as?: "div" | "li" | "article";
}) {
  return (
    <Tag
      className={clsx(
        "record relative overflow-hidden",
        hover && "record-hover",
        deal !== undefined && "deal",
        className,
      )}
      style={
        {
          ...(deal !== undefined ? { "--d": `${deal}ms` } : {}),
          ...(spineColor ? { "--spine-color": spineColor } : {}),
        } as CSSProperties
      }
    >
      <span aria-hidden="true" className="spine" />
      {children}
    </Tag>
  );
}

/** A single monospace datasheet row with dotted leaders. */
export function Spec({
  label,
  children,
  className,
}: {
  label: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={clsx("spec", className)}>
      <span className="spec-key">{label}</span>
      <span aria-hidden="true" className="spec-dots" />
      <span className="spec-val">{children}</span>
    </div>
  );
}

/** Inset slab for grouped requirements inside a record. */
export function Slab({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return <div className={clsx("slab px-3 py-2.5", className)}>{children}</div>;
}

/**
 * Screen header. The title is oversized display type with a monospace kicker
 * above it — the record-sheet voice, not a generic dashboard heading.
 */
export function ScreenHeader({
  kicker,
  title,
  subtitle,
  action,
}: {
  kicker?: string;
  title: string;
  subtitle?: string;
  action?: ReactNode;
}) {
  return (
    <header className="rise mb-7 flex items-end justify-between gap-4">
      <div className="min-w-0">
        {kicker && (
          <p className="font-mono text-micro tracking-[0.28em] text-accent uppercase">
            {kicker}
          </p>
        )}
        <h1 className="mt-1.5 font-display text-display leading-none font-bold tracking-tight text-paper">
          {title}
        </h1>
        {subtitle && <p className="mt-2 text-body text-muted">{subtitle}</p>}
      </div>
      {action && <div className="shrink-0 pb-1">{action}</div>}
    </header>
  );
}

/** Section divider with a monospace label and a rule. */
export function Divider({ children }: { children: ReactNode }) {
  return (
    <div className="rise mb-4 flex items-center gap-3">
      <span className="font-mono text-micro tracking-[0.22em] text-faint uppercase">
        {children}
      </span>
      <span className="h-px flex-1 bg-[linear-gradient(90deg,var(--color-line),transparent)]" />
    </div>
  );
}

/** Empty state, styled as a blank record rather than a blank page. */
export function BlankRecord({
  title,
  body,
  action,
}: {
  title: string;
  body: string;
  action?: ReactNode;
}) {
  return (
    <div className="record rise relative overflow-hidden px-6 py-14 text-center">
      <span aria-hidden="true" className="spine opacity-40" />
      <p className="font-mono text-micro tracking-[0.24em] text-faint uppercase">
        No records
      </p>
      <p className="mt-3 font-display text-title font-bold text-paper">
        {title}
      </p>
      <p className="mx-auto mt-2 max-w-sm text-body text-muted">{body}</p>
      {action && <div className="mt-6 flex justify-center">{action}</div>}
    </div>
  );
}

/** Small monospace tag for secondary facts. */
export function Tag({
  icon,
  children,
  tone = "default",
}: {
  icon?: ReactNode;
  children: ReactNode;
  tone?: "default" | "accent";
}) {
  return (
    <span
      className={clsx(
        "inline-flex items-center gap-1.5 border px-2 py-0.5 font-mono text-micro tracking-wide uppercase",
        "transition-[border-color,color] duration-200",
        tone === "accent"
          ? "border-accent/45 bg-accent/12 text-accent-lite"
          : "border-line bg-white/[0.02] text-muted group-hover:border-line",
      )}
    >
      {icon}
      {children}
    </span>
  );
}

export function Skeleton({
  className,
  style,
}: {
  className?: string;
  style?: CSSProperties;
}) {
  return <div className={clsx("skeleton", className)} style={style} />;
}

/** A skeleton in the shape of a record. */
export function SkeletonRecord({ deal = 0 }: { deal?: number }) {
  return (
    <div
      className="record deal relative overflow-hidden p-4"
      style={{ "--d": `${deal}ms` } as CSSProperties}
    >
      <span aria-hidden="true" className="spine opacity-40" />
      <div className="flex items-center gap-3 pl-2">
        <Skeleton className="size-10 rounded-full" />
        <Skeleton className="h-3.5 w-28" />
        <Skeleton className="ml-auto h-3 w-14" />
      </div>
      <Skeleton className="mt-5 ml-2 h-9 w-52" />
      <Skeleton className="mt-4 ml-2 h-16 w-full" />
      <div className="mt-3 ml-2 flex gap-2">
        <Skeleton className="h-5 w-20" />
        <Skeleton className="h-5 w-24" />
      </div>
    </div>
  );
}

export function SkeletonScreen({ count = 3 }: { count?: number }) {
  return (
    <div>
      <Skeleton className="h-3 w-24" />
      <Skeleton className="mt-3 h-9 w-56" />
      <div className="mt-8 grid gap-4 lg:grid-cols-2 2xl:grid-cols-3">
        {Array.from({ length: count }, (_, i) => (
          <SkeletonRecord key={i} deal={i * 80} />
        ))}
      </div>
    </div>
  );
}

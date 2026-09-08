import { clsx } from "@/lib/clsx";

/**
 * The mark: a clipped plate with a chevron cut into it — the same corner
 * language as every record in the app, at brand scale.
 */
export function PingMark({
  size = 24,
  className,
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M2.5 2.5h13.5L21.5 8v13.5H8L2.5 16z"
        stroke="var(--color-accent)"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M7.5 9.5 12 14l4.5-4.5"
        stroke="var(--color-accent-lite)"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Logo({
  className,
  showTagline = false,
}: {
  className?: string;
  showTagline?: boolean;
}) {
  return (
    <span className={clsx("inline-flex items-center gap-2.5", className)}>
      <PingMark />
      <span className="leading-none">
        <span className="block font-display text-lead font-bold tracking-[-0.02em] text-paper">
          RANKVOW
        </span>
        {showTagline && (
          <span className="mt-1.5 block font-mono text-micro tracking-[0.22em] text-accent uppercase">
            Verified rank. Real matches.
          </span>
        )}
      </span>
    </span>
  );
}

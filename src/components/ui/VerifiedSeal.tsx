import { clsx } from "@/lib/clsx";

/**
 * The verified stamp.
 *
 * Everything interactive in this app is violet; the stamp is gold, so trust
 * never blends into the UI. It is also the only shape drawn as a rotated
 * square-in-a-ring — an inked approval stamp pressed onto the record, rather
 * than a tick in a bubble.
 */
export function VerifiedSeal({
  size = 22,
  className,
  hit = false,
  breathe = true,
}: {
  size?: number;
  className?: string;
  /** The stamp landing, for the moment a verification is approved. */
  hit?: boolean;
  breathe?: boolean;
}) {
  const uid = `stamp${size}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
      className={clsx(
        "shrink-0",
        breathe && "stamp-breathe",
        hit && "stamp-hit",
        className,
      )}
    >
      <defs>
        <linearGradient id={`${uid}-metal`} x1="6" y1="4" x2="34" y2="36">
          <stop offset="0%" stopColor="#FFE9AE" />
          <stop offset="34%" stopColor="#FFC53D" />
          <stop offset="70%" stopColor="#D9A72F" />
          <stop offset="100%" stopColor="#C99A2E" />
        </linearGradient>
      </defs>

      {/* Outer ring, broken at the corners like a rubber stamp impression. */}
      <circle
        cx="20"
        cy="20"
        r="18"
        stroke={`url(#${uid}-metal)`}
        strokeWidth="2"
        strokeDasharray="21 5"
        strokeLinecap="round"
      />
      {/* Rotated inner plate. */}
      <rect
        x="9.5"
        y="9.5"
        width="21"
        height="21"
        rx="3"
        transform="rotate(45 20 20)"
        fill={`url(#${uid}-metal)`}
        fillOpacity="0.18"
        stroke={`url(#${uid}-metal)`}
        strokeWidth="1.6"
      />
      {/* The mark. */}
      <path
        d="m13.4 20.4 4.4 4.4 8.8-9.2"
        stroke={`url(#${uid}-metal)`}
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Stamp plus wordmark, for use beside a rank. */
export function VerifiedBadge({
  hit = false,
  className,
}: {
  hit?: boolean;
  className?: string;
}) {
  return (
    <span
      className={clsx(
        "inline-flex items-center gap-1.5 border border-seal-deep/60 bg-seal/10 py-0.5 pr-2.5 pl-1",
        "[clip-path:polygon(0_0,calc(100%-7px)_0,100%_7px,100%_100%,7px_100%,0_calc(100%-7px))]",
        className,
      )}
    >
      <VerifiedSeal size={16} hit={hit} />
      <span className="font-mono text-micro font-bold tracking-[0.18em] text-seal uppercase">
        Verified
      </span>
    </span>
  );
}

export function UnverifiedBadge({ className }: { className?: string }) {
  return (
    <span
      className={clsx(
        "inline-flex items-center gap-1.5 border border-dashed border-line px-2 py-0.5",
        className,
      )}
    >
      <span className="font-mono text-micro tracking-[0.18em] text-faint uppercase">
        Unverified
      </span>
    </span>
  );
}

import { clsx } from "@/lib/clsx";
import { rankIntensityClass, tierColor } from "@/lib/ranks";
import { UnverifiedBadge, VerifiedBadge } from "@/components/ui/VerifiedSeal";

/**
 * The rank readout — the single most important thing on any record.
 *
 * Set as oversized display type with a monospace "RANK" kicker above it, so
 * it reads like a figure on a datasheet rather than a label in a list. The
 * higher the rank, the richer the treatment: plain, then glow, then a moving
 * foil at the very top of each ladder.
 */
export function RankReadout({
  game,
  rank,
  verified,
  size = "md",
  hit = false,
  className,
}: {
  game: string | null | undefined;
  rank: string | null;
  verified: boolean;
  size?: "md" | "lg";
  hit?: boolean;
  className?: string;
}) {
  const color = tierColor(game, rank);

  return (
    <div className={clsx("min-w-0", className)}>
      <div className="flex items-center gap-2">
        <span
          aria-hidden="true"
          className="h-2.5 w-0.5"
          style={{ backgroundColor: color, boxShadow: `0 0 12px ${color}` }}
        />
        <span className="font-mono text-micro tracking-[0.28em] text-faint uppercase">
          Rank
        </span>
      </div>

      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-2">
        <span
          className={clsx(
            "font-display leading-none font-bold tracking-tight tabular",
            rankIntensityClass(game, rank),
            size === "lg" ? "text-mega" : "text-display",
          )}
        >
          {rank ?? "Unranked"}
        </span>
        {verified ? <VerifiedBadge hit={hit} /> : <UnverifiedBadge />}
      </div>
    </div>
  );
}

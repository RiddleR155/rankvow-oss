import { clsx } from "@/lib/clsx";
import { GAME_SHORT } from "@/lib/ranks";

/**
 * One silhouette per game. Kept monochrome and small — a game marker is
 * orientation, not decoration, so it never competes with rank or the seal.
 */
export function GameGlyph({
  game,
  size = 14,
  className,
}: {
  game: string | null | undefined;
  size?: number;
  className?: string;
}) {
  const common = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.7,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
    className,
  };

  // Tekken: a fist. Valorant: the angled V. Apex: a squad triangle of three.
  if (game === "Tekken 8") {
    return (
      <svg {...common}>
        <path d="M6 11V8.5a1.6 1.6 0 0 1 3.2 0V11m0-1.2V7.6a1.6 1.6 0 0 1 3.2 0v2.2m0-.6a1.6 1.6 0 0 1 3.2 0V11" />
        <path d="M18.4 11v3.4A5.6 5.6 0 0 1 12.8 20h-1.6A5.6 5.6 0 0 1 5.6 14.4V11" />
      </svg>
    );
  }

  if (game === "Valorant") {
    return (
      <svg {...common}>
        <path d="M3.4 4.6v5.1L13.1 20h5.2" />
        <path d="M20.6 4.6v5.1L18.3 12" />
      </svg>
    );
  }

  return (
    <svg {...common}>
      <circle cx="12" cy="5.6" r="2.2" />
      <circle cx="5.8" cy="16.4" r="2.2" />
      <circle cx="18.2" cy="16.4" r="2.2" />
      <path d="M10.6 7.6 7.2 14.4M13.4 7.6l3.4 6.8M8 16.4h8" />
    </svg>
  );
}

/** Inline "which game is this" marker for cards and rows. */
export function GameChip({
  game,
  className,
}: {
  game: string | null | undefined;
  className?: string;
}) {
  const label = GAME_SHORT[game ?? ""] ?? game;

  return (
    <span
      className={clsx(
        "inline-flex items-center gap-1.5 rounded-md border border-line px-2 py-0.5",
        "font-display text-caption text-muted",
        className,
      )}
    >
      <GameGlyph game={game} size={13} />
      {label}
    </span>
  );
}

"use client";

import Link from "next/link";

import { HANDLE_FIELDS, type Handles } from "@/lib/handles";
import { isSquadGame } from "@/lib/ranks";
import { clsx } from "@/lib/clsx";

/**
 * One-tap openers.
 *
 * The reason LFG channels die is that nobody wants to type the first message,
 * and then nobody wants to type their Discord for the fifth time today. These
 * chips fill the composer rather than sending, so the wording is still yours —
 * it just costs one tap instead of a sentence.
 */
export function QuickReplies({
  onPick,
  handles,
  game,
  className,
}: {
  onPick: (text: string) => void;
  /** The viewer's own handles, for the sharing chips. */
  handles: Handles;
  game?: string | null;
  className?: string;
}) {
  const squad = isSquadGame(game);

  const openers = [
    "Playing now?",
    squad ? "Lobby up in 5" : "Ready when you are",
    "What time works?",
    squad ? "GG — run it back?" : "GG — another set?",
    "Sorry, already filled",
  ];

  // Only offer to share what they have actually filled in.
  const shares = HANDLE_FIELDS.filter((field) => handles[field.key]).map(
    (field) => ({
      label: field.label,
      text: `${field.share} ${handles[field.key]}`,
    }),
  );

  const chip = clsx(
    "inline-flex min-h-8 items-center border border-line bg-ink-700/60 px-3",
    "font-mono text-micro tracking-[0.1em] text-muted uppercase",
    "[clip-path:polygon(0_0,calc(100%-7px)_0,100%_7px,100%_100%,7px_100%,0_calc(100%-7px))]",
    "transition-[background,border-color,color,box-shadow] duration-150",
    "hover:border-accent/50 hover:bg-accent/10 hover:text-accent-lite",
    "hover:shadow-[0_0_14px_-6px_var(--color-accent)]",
  );

  return (
    <div className={clsx("space-y-2", className)}>
      <div className="flex flex-wrap gap-2">
        {openers.map((text) => (
          <button
            key={text}
            type="button"
            onClick={() => onPick(text)}
            className={chip}
          >
            {text}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {shares.map((share) => (
          <button
            key={share.label}
            type="button"
            onClick={() => onPick(share.text)}
            className={clsx(chip, "border-accent/40 text-accent-lite")}
          >
            Share my {share.label}
          </button>
        ))}

        {shares.length === 0 && (
          <p className="font-mono text-micro tracking-wide text-faint uppercase">
            <Link
              href="/profile/edit"
              className="text-accent-lite hover:underline"
            >
              Add your Discord / IGN
            </Link>{" "}
            to share it in one tap
          </p>
        )}
      </div>
    </div>
  );
}

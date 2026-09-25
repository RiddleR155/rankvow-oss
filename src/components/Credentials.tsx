import type { Credential } from "@/lib/credentials";
import { rankIntensityClass, tierColor } from "@/lib/ranks";
import { clsx } from "@/lib/clsx";
import { timeAgo } from "@/lib/time";
import { GameGlyph } from "@/components/GameMark";
import { VerifiedSeal } from "@/components/ui/VerifiedSeal";

/**
 * The credibility ledger: one line per game a human has confirmed.
 *
 * Switching your current game does not erase what you already proved, so this
 * lists every verified credential a player holds, with the one they are
 * playing right now marked.
 */
export function Credentials({
  credentials,
  currentGame,
  currentRank,
  className,
}: {
  credentials: Credential[];
  currentGame?: string | null;
  currentRank?: string | null;
  className?: string;
}) {
  if (credentials.length === 0) return null;

  return (
    <div className={clsx(className)}>
      <p className="font-mono text-micro tracking-[0.28em] text-faint uppercase">
        Verified in {credentials.length}{" "}
        {credentials.length === 1 ? "game" : "games"}
      </p>

      <ul className="mt-3 space-y-2">
        {credentials.map((credential) => {
          const current = credential.game === currentGame;
          return (
            <li
              key={credential.game}
              className={clsx(
                "flex flex-wrap items-center gap-x-3 gap-y-1 border border-line bg-ink/50 px-3 py-2.5",
                "border-l-2",
              )}
              style={{
                borderLeftColor: tierColor(credential.game, credential.rank),
              }}
            >
              <GameGlyph
                game={credential.game}
                size={14}
                className="text-faint"
              />
              <span className="font-mono text-micro tracking-[0.14em] text-muted uppercase">
                {credential.game}
              </span>

              <span
                className={clsx(
                  "ml-auto font-display text-body font-bold tabular",
                  rankIntensityClass(credential.game, credential.rank),
                )}
              >
                {credential.rank}
              </span>

              <VerifiedSeal size={15} breathe={false} />

              <span className="w-full font-mono text-[0.625rem] tracking-wide text-faint uppercase sm:w-auto">
                {current && currentRank && currentRank !== credential.rank ? (
                  <span className="text-accent-lite">Last approved rank</span>
                ) : current ? (
                  <span className="text-accent-lite">Main game</span>
                ) : credential.verifiedAt ? (
                  <span suppressHydrationWarning>
                    {timeAgo(credential.verifiedAt)}
                  </span>
                ) : null}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

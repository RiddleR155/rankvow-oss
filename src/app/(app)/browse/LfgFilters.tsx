"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";

import { GAMES, isSquadGame, ranksDescending } from "@/lib/ranks";
import { LANGUAGES } from "@/lib/constants";
import { Select } from "@/components/ui/Field";
import { GameGlyph } from "@/components/GameMark";
import { SlidingTabs } from "@/components/ui/SlidingTabs";
import { clsx } from "@/lib/clsx";

const selectClass = "min-h-10 py-1.5 text-caption";

/**
 * A plain GET form, so filtering still works with JavaScript off, upgraded to
 * a client-side navigation when it is on.
 */
export function LfgFilters({
  game,
  myRank,
}: {
  game: string;
  myRank: string | null;
}) {
  const router = useRouter();
  const params = useSearchParams();
  const [, startTransition] = useTransition();

  function navigate(next: URLSearchParams) {
    startTransition(() => {
      router.replace(next.size ? `/browse?${next}` : "/browse", {
        scroll: false,
      });
    });
  }

  function set(key: string, value: string) {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    navigate(next);
  }

  function setGame(nextGame: string) {
    // Rank filters don't survive a game switch — the ladders are different.
    const next = new URLSearchParams(params.toString());
    next.set("game", nextGame);
    next.delete("rank");
    if (!isSquadGame(nextGame)) next.delete("mic");
    navigate(next);
  }

  const squad = isSquadGame(game);
  const hasFilters = ["rank", "when", "mic", "language"].some((key) =>
    params.get(key),
  );

  return (
    <div className="rv-in mb-5 space-y-3">
      <SlidingTabs
        ariaLabel="Game"
        value={game}
        onChange={setGame}
        options={GAMES.map((option) => ({
          value: option,
          label: option,
          icon: <GameGlyph game={option} size={15} />,
        }))}
      />

      <form method="get" action="/browse">
        <input type="hidden" name="game" value={game} />

        <div
          className={clsx(
            "grid gap-2",
            squad ? "grid-cols-2 sm:grid-cols-4" : "grid-cols-3",
          )}
        >
          <Select
            name="rank"
            aria-label="Rank range includes"
            className={selectClass}
            value={params.get("rank") ?? ""}
            onChange={(event) => set("rank", event.target.value)}
          >
            <option value="">Any rank</option>
            {myRank && <option value={myRank}>Fits my rank ({myRank})</option>}
            {ranksDescending(game).map((rank) => (
              <option key={rank} value={rank}>
                Accepts {rank}
              </option>
            ))}
          </Select>

          <Select
            name="when"
            aria-label="Availability"
            className={selectClass}
            value={params.get("when") ?? ""}
            onChange={(event) => set("when", event.target.value)}
          >
            <option value="">Any time</option>
            <option value="now">Playing now</option>
            <option value="scheduled">Scheduled</option>
          </Select>

          {/* Mic matters mid-match in a squad game; in 1v1 it is noise. */}
          {squad && (
            <Select
              name="mic"
              aria-label="Mic"
              className={selectClass}
              value={params.get("mic") ?? ""}
              onChange={(event) => set("mic", event.target.value)}
            >
              <option value="">Mic: any</option>
              <option value="1">Mic required</option>
              <option value="0">No mic needed</option>
            </Select>
          )}

          <Select
            name="language"
            aria-label="Language"
            className={selectClass}
            value={params.get("language") ?? ""}
            onChange={(event) => set("language", event.target.value)}
          >
            <option value="">Any language</option>
            {LANGUAGES.map((language) => (
              <option key={language} value={language}>
                {language}
              </option>
            ))}
          </Select>
        </div>

        <noscript>
          <button
            type="submit"
            className="mt-2 rounded-lg border border-line px-3 py-1.5 text-caption"
          >
            Apply filters
          </button>
        </noscript>

        {hasFilters && (
          <button
            type="button"
            onClick={() => {
              const next = new URLSearchParams();
              next.set("game", game);
              navigate(next);
            }}
            className="mt-2 rounded font-display text-caption text-accent hover:underline"
          >
            Clear filters
          </button>
        )}
      </form>
    </div>
  );
}

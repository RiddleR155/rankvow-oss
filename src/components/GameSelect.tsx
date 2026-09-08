"use client";

import type { CSSProperties } from "react";

import { clsx } from "@/lib/clsx";
import { GAMES, isSquadGame } from "@/lib/ranks";
import { GameGlyph } from "@/components/GameMark";

/**
 * Choosing a game is the first real decision in onboarding and on the create
 * form, so it gets two full records rather than a dropdown — the mechanic
 * differs between them and the card says so.
 */
export function GameSelect({
  name = "game",
  value,
  onChange,
  disabledGames = [],
}: {
  name?: string;
  value: string;
  onChange: (game: string) => void;
  disabledGames?: string[];
}) {
  return (
    <div className="grid grid-cols-2 gap-3">
      {GAMES.map((game) => {
        const selected = value === game;
        const disabled = disabledGames.includes(game);

        return (
          <label
            key={game}
            className={clsx(
              "block",
              disabled ? "cursor-not-allowed" : "cursor-pointer",
            )}
          >
            <input
              type="radio"
              name={name}
              value={game}
              checked={selected}
              disabled={disabled}
              onChange={() => onChange(game)}
              className="peer sr-only"
            />
            <span
              className={clsx(
                "record relative flex h-full flex-col gap-2 p-3.5 pl-4",
                "transition-[transform,border-color,box-shadow] duration-200",
                "peer-focus-visible:outline-2 peer-focus-visible:outline-offset-3 peer-focus-visible:outline-accent-lite",
                selected
                  ? "border-accent/70 shadow-[0_14px_36px_-18px_rgba(139,92,246,1)]"
                  : "hover:-translate-y-0.5 hover:border-accent/40",
                disabled && "opacity-40",
              )}
              style={
                selected
                  ? ({
                      "--spine-color": "var(--color-accent)",
                    } as CSSProperties)
                  : undefined
              }
            >
              <span
                aria-hidden="true"
                className={clsx("spine", !selected && "opacity-40")}
              />

              <GameGlyph
                game={game}
                size={20}
                className={selected ? "text-accent-lite" : "text-faint"}
              />
              <span
                className={clsx(
                  "font-display text-body font-bold",
                  selected ? "text-paper" : "text-muted",
                )}
              >
                {game}
              </span>
              <span className="font-mono text-micro tracking-wide text-faint uppercase">
                {isSquadGame(game) ? "3-player squads" : "1v1 matches"}
              </span>
            </span>
          </label>
        );
      })}
    </div>
  );
}

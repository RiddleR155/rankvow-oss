"use client";

import Link from "next/link";

import { usePresence } from "@/components/presence/PresenceProvider";
import { tierColor } from "@/lib/ranks";
import { Avatar } from "@/components/Avatar";
import { GameGlyph } from "@/components/GameMark";
import { VerifiedSeal } from "@/components/ui/VerifiedSeal";
import { Record } from "@/components/ui/Record";
import { ButtonLink } from "@/components/ui/Button";
import { CountUp } from "@/components/ui/CountUp";

/**
 * Who is around, right now, in this game.
 *
 * The single most useful thing an LFG board can say. A listing tells you
 * somebody wanted a squad at some point; this tells you they are at their desk.
 */
export function OnlineNow({ game }: { game: string }) {
  const { others } = usePresence();
  const here = others.filter((player) => player.game === game);

  if (here.length === 0) return null;

  const verified = here.filter((player) => player.verified).length;

  return (
    <Record className="rise mb-6 p-4 pl-5" spineColor="var(--color-positive)">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <span className="inline-flex items-center gap-2 font-mono text-micro font-bold tracking-[0.2em] text-positive uppercase">
          <span className="size-1.5 rounded-full bg-positive shadow-[0_0_10px_var(--color-positive)]" />
          Online now
        </span>
        <span className="font-mono text-micro tracking-[0.14em] text-faint uppercase">
          <GameGlyph game={game} size={12} className="mr-1.5 inline" />
          {game}
        </span>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-3">
        <span className="flex items-center gap-2">
          <CountUp
            value={here.length}
            className="font-display text-display leading-none font-bold text-paper tabular"
          />
          <span className="font-mono text-micro tracking-[0.14em] text-faint uppercase">
            {here.length === 1 ? "player" : "players"}
          </span>
        </span>

        {verified > 0 && (
          <span className="flex items-center gap-1.5">
            <VerifiedSeal size={16} breathe={false} />
            <span className="font-mono text-micro tracking-[0.14em] text-seal uppercase">
              <CountUp value={verified} /> verified
            </span>
          </span>
        )}

        <span className="flex flex-wrap gap-2">
          {here.slice(0, 8).map((player) => (
            <Link
              key={player.id}
              href={`/u/${player.username ?? ""}`}
              title={`${player.username ?? "unknown"} · ${player.rank ?? "Unranked"}`}
              className="transition-transform hover:-translate-y-0.5"
            >
              <span
                className="block rounded-full"
                style={{
                  boxShadow: `0 0 0 2px ${tierColor(game, player.rank)}`,
                }}
              >
                <Avatar
                  url={player.avatarUrl}
                  username={player.username}
                  size={30}
                />
              </span>
            </Link>
          ))}
          {here.length > 8 && (
            <span className="flex size-[30px] items-center justify-center rounded-full border border-line bg-ink-700 font-mono text-[0.625rem] text-muted tabular">
              +{here.length - 8}
            </span>
          )}
        </span>

        <span className="ml-auto">
          <ButtonLink href="/create" size="sm">
            Post now
          </ButtonLink>
        </span>
      </div>

      <p className="mt-3 text-caption text-muted">
        These players have Rankvow open right now — a listing posted this minute
        is the one that gets answered.
      </p>
    </Record>
  );
}

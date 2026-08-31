"use client";

import {
  formatRankRange,
  isSquadGame,
  rankIntensityClass,
  tierColor,
} from "@/lib/ranks";
import { clsx } from "@/lib/clsx";
import { Avatar } from "@/components/Avatar";
import { GameGlyph } from "@/components/GameMark";
import { VerifiedSeal, UnverifiedBadge } from "@/components/ui/VerifiedSeal";
import { Record, Slab, Spec, Tag } from "@/components/ui/Record";

/**
 * The listing as other people will see it, updating as the form is filled in.
 *
 * Create was the flattest screen in the app — a column of inputs and nothing
 * else. This gives it the thing every other screen has: one object that is
 * clearly the point. It also quietly teaches the format, since a vague post is
 * visibly vague here before it is posted.
 *
 * Rebuilt rather than reusing LfgCard, which carries the join action and a
 * poster's live credential — neither of which belongs in a preview.
 */
export function LivePreview({
  game,
  mode,
  minRank,
  maxRank,
  players,
  availability,
  language,
  micRequired,
  note,
  username,
  avatarUrl,
  rank,
  verified,
  city,
}: {
  game: string;
  mode: string;
  minRank: string;
  maxRank: string;
  players: number;
  availability: string;
  language: string;
  micRequired: boolean;
  note: string;
  username: string | null;
  avatarUrl: string | null;
  rank: string | null;
  verified: boolean;
  city: string | null;
}) {
  const squad = isSquadGame(game);

  return (
    <div>
      <p className="mb-3 font-mono text-micro tracking-[0.28em] text-accent uppercase">
        How it will look
      </p>

      <Record className="p-4 pl-5" spineColor={tierColor(game, rank)}>
        <div className="flex items-center gap-2.5">
          <Avatar url={avatarUrl} username={username} size={34} />
          <div className="min-w-0">
            <p className="truncate font-display text-body font-semibold text-paper">
              {username ?? "you"}
            </p>
            <p className="font-mono text-micro tracking-wide text-faint uppercase">
              {city ?? "—"}
            </p>
          </div>
          <span className="ml-auto shrink-0 font-mono text-micro text-faint">
            just now
          </span>
        </div>

        <div className="mt-4">
          <div className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="h-2.5 w-0.5"
              style={{
                backgroundColor: tierColor(game, rank),
                boxShadow: `0 0 12px ${tierColor(game, rank)}`,
              }}
            />
            <span className="font-mono text-micro tracking-[0.28em] text-faint uppercase">
              Rank
            </span>
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-2">
            <span
              className={clsx(
                "font-display text-display leading-none font-bold tracking-tight tabular",
                rankIntensityClass(game, rank),
              )}
            >
              {rank ?? "Unranked"}
            </span>
            {verified ? (
              <span className="inline-flex items-center gap-1.5 border border-seal-deep/60 bg-seal/10 py-0.5 pr-2.5 pl-1">
                <VerifiedSeal size={16} breathe={false} />
                <span className="font-mono text-micro font-bold tracking-[0.18em] text-seal uppercase">
                  Verified
                </span>
              </span>
            ) : (
              <UnverifiedBadge />
            )}
          </div>
        </div>

        <Slab className="mt-4 space-y-1.5">
          <Spec label={squad ? "Needs" : "Format"}>
            {squad ? `${players} player${players > 1 ? "s" : ""}` : "1v1"}
          </Spec>
          <Spec label="Range">{formatRankRange(minRank, maxRank)}</Spec>
          <Spec label="When">{availability || "—"}</Spec>
          <Spec label="Voice">
            {micRequired ? (squad ? "Required" : "Pre-match") : "Not needed"}
          </Spec>
          <Spec label="Lang">{language}</Spec>
        </Slab>

        <div className="mt-3 flex flex-wrap gap-2">
          <Tag icon={<GameGlyph game={game} size={12} />} tone="accent">
            {game}
          </Tag>
          <Tag>{mode}</Tag>
        </div>

        {note.trim() ? (
          <p className="mt-3 border-l-2 border-accent/50 pl-3 text-body whitespace-pre-line text-muted italic">
            {note}
          </p>
        ) : (
          <p className="mt-3 border-l-2 border-line pl-3 text-body text-faint italic">
            A line about how you play goes here — it is the part people read.
          </p>
        )}
      </Record>
    </div>
  );
}

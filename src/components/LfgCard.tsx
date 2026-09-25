import Link from "next/link";

import type {
  LfgPostRow,
  ProfileRow,
  ResponseStatus,
} from "@/lib/database.types";
import {
  formatRankRange,
  isSquadGame,
  rankIntensityClass,
  tierColor,
} from "@/lib/ranks";
import { clsx } from "@/lib/clsx";
import { timeAgo } from "@/lib/time";
import { Avatar } from "@/components/Avatar";
import { WithOnlineDot } from "@/components/presence/OnlineDot";
import { RankReadout } from "@/components/RankReadout";
import { GameGlyph } from "@/components/GameMark";
import { Record, Slab, Spec, Tag } from "@/components/ui/Record";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { requestToJoin } from "@/app/(app)/browse/actions";

export type LfgPostWithProfile = LfgPostRow & {
  profile: Pick<
    ProfileRow,
    | "id"
    | "username"
    | "avatar_url"
    | "rank"
    | "is_verified"
    | "city"
    | "mic_available"
    | "main_game"
  > | null;
};

export function LfgCard({
  post,
  isOwn,
  myResponse,
  deal,
  verifiedRank,
}: {
  post: LfgPostWithProfile;
  isOwn: boolean;
  myResponse?: ResponseStatus;
  deal?: number;
  /**
   * The poster's verified rank for THIS post's game, if they hold one. Lets a
   * listing keep showing proven credibility even after its author has moved
   * their profile to another game.
   */
  verifiedRank?: string | null;
}) {
  const poster = post.profile;
  const squad = isSquadGame(post.game);

  /*
   * Two data sources, never blended:
   *   post.*     frozen at creation, always right for this listing
   *   poster.*   live, and tied to whatever game they play right now
   * A poster who has since switched games has no rank on this ladder, so the
   * listing speaks for itself instead of borrowing their current rank.
   */
  const posterOnThisGame = Boolean(poster && poster.main_game === post.game);

  // Live profile rank only counts while they still play this game. Otherwise
  // fall back to what a human actually confirmed for this game — credibility
  // is not lost by switching games.
  const posterRank = posterOnThisGame
    ? (poster?.rank ?? null)
    : (verifiedRank ?? null);
  const posterVerified = posterOnThisGame
    ? Boolean(poster?.is_verified && posterRank && verifiedRank === posterRank)
    : Boolean(verifiedRank);

  const showRank = Boolean(posterRank);

  const spine = showRank
    ? tierColor(post.game, posterRank)
    : tierColor(post.game, post.max_rank);

  return (
    <Record
      as="article"
      hover
      deal={deal}
      spineColor={spine}
      className="p-4 pl-5"
    >
      {/* Identity strip */}
      <div className="flex items-center gap-2.5">
        <WithOnlineDot userId={poster?.id}>
          <Avatar
            url={poster?.avatar_url}
            username={poster?.username}
            size={34}
          />
        </WithOnlineDot>
        <div className="min-w-0">
          <Link
            href={`/u/${poster?.username ?? ""}`}
            className="block truncate font-display text-body font-semibold text-paper transition-colors hover:text-accent-lite"
          >
            {poster?.username ?? "unknown"}
          </Link>
          <p className="font-mono text-micro tracking-wide text-faint uppercase">
            {posterOnThisGame
              ? (poster?.city ?? "—")
              : `now on ${poster?.main_game ?? "another game"}`}
          </p>
        </div>
        {/* Relative time is computed from the clock, so server and client
            legitimately differ. Suppressing here is the documented use. */}
        <span
          suppressHydrationWarning
          className="ml-auto shrink-0 font-mono text-micro text-faint"
        >
          {timeAgo(post.created_at)}
        </span>
      </div>

      {/* The headline figure */}
      <div className="mt-4">
        {showRank ? (
          <RankReadout
            game={post.game}
            rank={posterRank}
            verified={posterVerified}
          />
        ) : (
          <div>
            <span className="font-mono text-micro tracking-[0.28em] text-faint uppercase">
              Range
            </span>
            <p
              className={clsx(
                "mt-1 font-display text-display leading-none font-bold tracking-tight tabular",
                rankIntensityClass(post.game, post.max_rank),
              )}
            >
              {formatRankRange(post.min_rank, post.max_rank)}
            </p>
          </div>
        )}
      </div>

      {/* Datasheet */}
      <Slab className="mt-4 space-y-1.5">
        <Spec label={squad ? "Needs" : "Format"}>
          {squad
            ? `${post.players_needed} player${post.players_needed > 1 ? "s" : ""}`
            : "1v1"}
        </Spec>
        <Spec label="Range">
          {formatRankRange(post.min_rank, post.max_rank)}
        </Spec>
        <Spec label="When">{post.availability}</Spec>
        <Spec label="Voice">
          {post.mic_required
            ? squad
              ? "Required"
              : "Pre-match"
            : "Not needed"}
        </Spec>
        <Spec label="Lang">{post.language_pref}</Spec>
      </Slab>

      <div className="mt-3 flex flex-wrap gap-2">
        <Tag icon={<GameGlyph game={post.game} size={12} />} tone="accent">
          {post.game}
        </Tag>
        <Tag>{post.mode}</Tag>
      </div>

      {post.note && (
        <p className="mt-3 border-l-2 border-accent/50 pl-3 text-body whitespace-pre-line text-muted italic">
          {post.note}
        </p>
      )}

      <div className="mt-4 border-t border-line pt-3.5">
        {isOwn ? (
          <p className="font-mono text-micro tracking-wide text-faint uppercase">
            Your listing —{" "}
            <Link href="/requests" className="text-accent-lite hover:underline">
              see responses
            </Link>
          </p>
        ) : myResponse === "pending" ? (
          <p className="font-mono text-micro tracking-[0.18em] text-muted uppercase">
            ▸ Request sent
          </p>
        ) : myResponse === "accepted" ? (
          <p className="font-mono text-micro tracking-[0.18em] text-positive uppercase">
            ▸ {squad ? "In this squad" : "Match on"} —{" "}
            <Link href="/chat" className="text-accent-lite hover:underline">
              open chat
            </Link>
          </p>
        ) : myResponse === "declined" ? (
          <p className="font-mono text-micro tracking-[0.18em] text-faint uppercase">
            ▸ Declined
          </p>
        ) : (
          <form action={requestToJoin}>
            <input type="hidden" name="post_id" value={post.id} />
            <SubmitButton size="sm" pendingLabel="Sending">
              {squad ? "Request to join" : "Challenge"}
            </SubmitButton>
          </form>
        )}
      </div>
    </Record>
  );
}

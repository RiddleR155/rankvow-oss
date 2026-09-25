import type { ReactNode } from "react";

import type { Credential } from "@/lib/credentials";

import type { ProfileRow } from "@/lib/database.types";
import { isSquadGame, tierColor } from "@/lib/ranks";
import { Avatar } from "@/components/Avatar";
import { RankReadout } from "@/components/RankReadout";
import { GameGlyph } from "@/components/GameMark";
import { Record, Slab, Spec, Tag } from "@/components/ui/Record";
import { Credentials } from "@/components/Credentials";

/**
 * A player's record sheet. Rank and stamp dominate; everything practical sits
 * beneath in a monospace datasheet. Still no achievements wall, no history.
 */
export function ProfileView({
  profile,
  action,
  hit = false,
  credentials = [],
  approvedCurrentRank = null,
}: {
  profile: ProfileRow;
  action?: ReactNode;
  /** Play the stamp-landing animation, e.g. straight after approval. */
  hit?: boolean;
  /** Every game this player has been verified in, newest approval first. */
  credentials?: Credential[];
  approvedCurrentRank?: string | null;
}) {
  const squad = isSquadGame(profile.main_game);

  return (
    <Record
      spineColor={tierColor(profile.main_game, profile.rank)}
      className="p-5 pl-6"
    >
      <div className="flex items-start gap-4">
        <Avatar
          url={profile.avatar_url}
          username={profile.username}
          size={68}
        />

        <div className="min-w-0 flex-1">
          <p className="font-mono text-micro tracking-[0.28em] text-faint uppercase">
            Player
          </p>
          <p className="mt-1 truncate font-display text-title leading-tight font-bold text-paper">
            {profile.username}
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            <Tag
              icon={<GameGlyph game={profile.main_game} size={12} />}
              tone="accent"
            >
              {profile.main_game}
            </Tag>
            <Tag>{profile.platform ?? "—"}</Tag>
          </div>
        </div>

        {action && <div className="shrink-0">{action}</div>}
      </div>

      <div className="mt-6 border-t border-line pt-5">
        <RankReadout
          game={profile.main_game}
          rank={profile.rank}
          verified={Boolean(
            profile.is_verified &&
              profile.rank &&
              approvedCurrentRank === profile.rank,
          )}
          size="lg"
          hit={hit}
        />
      </div>

      {approvedCurrentRank &&
        profile.rank &&
        approvedCurrentRank !== profile.rank && (
          <p className="mt-3 border-l-2 border-accent/60 pl-3 text-caption text-muted">
            Current {profile.main_game} rank is not verified. Last approved
            rank: {approvedCurrentRank}.
          </p>
        )}

      {credentials.length > 0 && (
        <Credentials
          credentials={credentials}
          currentGame={profile.main_game}
          currentRank={profile.rank}
          className="mt-6 border-t border-line pt-5"
        />
      )}

      <Slab className="mt-5 space-y-1.5">
        <Spec label="Online">{profile.availability_window ?? "Not set"}</Spec>
        <Spec label="Based">
          {[profile.city, profile.country].filter(Boolean).join(", ")}
        </Spec>
        <Spec label="Speaks">
          {profile.language_pref.length > 0
            ? profile.language_pref.join(" / ")
            : "Any"}
        </Spec>
        <Spec label="Voice">
          {profile.mic_available
            ? squad
              ? "Mic — plays with comms"
              : "Mic — for arranging sets"
            : "No mic"}
        </Spec>
      </Slab>

      {profile.bio && (
        <p className="mt-5 border-t border-line pt-5 text-body whitespace-pre-line text-muted">
          {profile.bio}
        </p>
      )}
    </Record>
  );
}

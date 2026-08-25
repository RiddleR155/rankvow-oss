import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/lib/database.types";

export type Credential = {
  game: string;
  rank: string;
  verifiedAt: string | null;
};

/**
 * Every game a player has been verified in.
 *
 * A profile carries one *current* game, but credibility is not something you
 * lose by switching games — a human confirmed that rank, and that stays true.
 * The record of it already lives in `rank_verifications`, one row per
 * submission with its own `game`, so credentials are read from there rather
 * than duplicated onto the profile.
 *
 * Only the most recent approval per game counts: re-verifying Apex at a new
 * rank replaces the old Apex credential rather than adding a second one.
 */
export async function getCredentials(
  supabase: SupabaseClient<Database>,
  userId: string,
): Promise<Credential[]> {
  const { data } = await supabase
    .from("rank_verifications")
    .select("game, claimed_rank, reviewed_at")
    .eq("user_id", userId)
    .eq("status", "approved")
    .order("reviewed_at", { ascending: false });

  const latestPerGame = new Map<string, Credential>();

  for (const row of data ?? []) {
    if (latestPerGame.has(row.game)) continue;
    latestPerGame.set(row.game, {
      game: row.game,
      rank: row.claimed_rank,
      verifiedAt: row.reviewed_at,
    });
  }

  return [...latestPerGame.values()];
}

/** Key for the verified-rank lookup: one entry per (player, game) pair. */
export function credentialKey(userId: string, game: string) {
  return `${userId}::${game}`;
}

/**
 * Verified ranks for a set of players, across every game they hold one in.
 *
 * Screens that list other people — Browse, Requests — need to answer "what has
 * a human actually confirmed for this person, in the game this listing is
 * about?" without a query per row. One round trip, then a map lookup.
 */
export async function getVerifiedRankMap(
  supabase: SupabaseClient<Database>,
  userIds: string[],
): Promise<Map<string, string>> {
  const map = new Map<string, string>();
  const ids = [...new Set(userIds)].filter(Boolean);
  if (ids.length === 0) return map;

  const { data } = await supabase
    .from("rank_verifications")
    .select("user_id, game, claimed_rank, reviewed_at")
    .eq("status", "approved")
    .in("user_id", ids)
    .order("reviewed_at", { ascending: false });

  // Newest first, so the first row for a (player, game) pair is the current one.
  for (const row of data ?? []) {
    const key = credentialKey(row.user_id, row.game);
    if (!map.has(key)) map.set(key, row.claimed_rank);
  }

  return map;
}

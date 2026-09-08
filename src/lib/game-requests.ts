import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/lib/database.types";

/**
 * The games players may ask for.
 *
 * A fixed list rather than a free-text box. An open field produces a hundred
 * one-off answers and no decision; a list produces a number you can act on —
 * and the list itself tells a player the board is deliberately narrow rather
 * than half-finished.
 *
 * Apex is on it because it was retired, not deleted. If enough people say it
 * is still played here, that is exactly the signal worth having.
 *
 * Must stay in step with the check constraint in
 * `supabase/migrations/0012_valorant.sql`.
 */
export const REQUESTABLE_GAMES = [
  "CS2",
  "Call of Duty: Warzone",
  "Fortnite",
  "Marvel Rivals",
  "Rocket League",
  "The Finals",
  "Apex Legends",
] as const;

export type RequestableGame = (typeof REQUESTABLE_GAMES)[number];

export function isRequestableGame(value: string): value is RequestableGame {
  return (REQUESTABLE_GAMES as readonly string[]).includes(value);
}

export type GameVote = {
  game: RequestableGame;
  votes: number;
  mine: boolean;
};

/**
 * Every requestable game with its tally, most wanted first.
 *
 * The RPC returns rows only for games that have at least one vote, so the
 * zeroes are filled in here — an option nobody picked is still information,
 * and hiding it would quietly bias the next round of voting.
 */
export async function getGameVotes(
  supabase: SupabaseClient<Database>,
): Promise<GameVote[]> {
  const { data } = await supabase.rpc("game_request_tally");

  const tally = new Map(
    (data ?? []).map((row) => [row.game, { votes: row.votes, mine: row.mine }]),
  );

  return REQUESTABLE_GAMES.map((game) => ({
    game,
    votes: tally.get(game)?.votes ?? 0,
    mine: tally.get(game)?.mine ?? false,
  })).sort((a, b) => b.votes - a.votes || a.game.localeCompare(b.game));
}

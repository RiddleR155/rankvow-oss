/**
 * Rank ladders, one per game.
 *
 * These arrays must stay in lockstep with `public.rank_index(game, rank)` in
 * `supabase/migrations/0003_tekken.sql` — browse filtering compares the
 * generated `min_rank_idx` / `max_rank_idx` columns derived from that function.
 */

/**
 * The games you can pick today.
 *
 * Apex is retired rather than deleted: it is barely played in Pakistan, so it
 * was costing a slot on a board whose whole value is density. Its ladder stays
 * in LADDERS below so any row that still references it keeps resolving, and
 * putting it back is one entry in this array.
 */
export const GAMES = ["Tekken 8", "Valorant"] as const;
export type Game = (typeof GAMES)[number];

export const DEFAULT_GAME: Game = "Tekken 8";

/** Games we still know the ladder for, including retired ones. */
export const KNOWN_GAMES = ["Tekken 8", "Valorant", "Apex Legends"] as const;

export function isGame(value: string | null | undefined): value is Game {
  return GAMES.includes(value as Game);
}

/** Apex Legends, lowest → highest. */
export const APEX_RANKS = [
  "Bronze IV",
  "Bronze III",
  "Bronze II",
  "Bronze I",
  "Silver IV",
  "Silver III",
  "Silver II",
  "Silver I",
  "Gold IV",
  "Gold III",
  "Gold II",
  "Gold I",
  "Platinum IV",
  "Platinum III",
  "Platinum II",
  "Platinum I",
  "Diamond IV",
  "Diamond III",
  "Diamond II",
  "Diamond I",
  "Master",
  "Predator",
] as const;

/**
 * Tekken 8, lowest → highest.
 *
 * Tekken reshuffles its ladder between seasons. Only tier names live here — no
 * point thresholds — so a season change is a one-array edit here plus the
 * matching array in the SQL function.
 */
export const TEKKEN_RANKS = [
  "Beginner",
  "1st Dan",
  "2nd Dan",
  "Fighter",
  "Strategist",
  "Combatant",
  "Brawler",
  "Ranger",
  "Cavalry",
  "Warrior",
  "Assailant",
  "Dominator",
  "Vanquisher",
  "Destroyer",
  "Eliminator",
  "Garyu",
  "Shinryu",
  "Tenryu",
  "Mighty Ruler",
  "Flame Ruler",
  "Battle Ruler",
  "Fujin",
  "Raijin",
  "Kishin",
  "Bushin",
  "Tekken King",
  "Tekken Emperor",
  "Tekken God",
  "Tekken God Supreme",
  "God of Destruction I",
  "God of Destruction II",
  "God of Destruction III",
  "God of Destruction IV",
  "God of Destruction V",
] as const;

/** Valorant, lowest → highest. Radiant is a single rank, not a tier of three. */
export const VALORANT_RANKS = [
  "Iron 1",
  "Iron 2",
  "Iron 3",
  "Bronze 1",
  "Bronze 2",
  "Bronze 3",
  "Silver 1",
  "Silver 2",
  "Silver 3",
  "Gold 1",
  "Gold 2",
  "Gold 3",
  "Platinum 1",
  "Platinum 2",
  "Platinum 3",
  "Diamond 1",
  "Diamond 2",
  "Diamond 3",
  "Ascendant 1",
  "Ascendant 2",
  "Ascendant 3",
  "Immortal 1",
  "Immortal 2",
  "Immortal 3",
  "Radiant",
] as const;

const LADDERS: Record<string, readonly string[]> = {
  "Apex Legends": APEX_RANKS,
  "Tekken 8": TEKKEN_RANKS,
  Valorant: VALORANT_RANKS,
};

export function ranksFor(game: string | null | undefined): readonly string[] {
  return (game && LADDERS[game]) || LADDERS[DEFAULT_GAME];
}

/** Highest first — the order every rank dropdown in the app uses. */
export function ranksDescending(game: string | null | undefined): string[] {
  return [...ranksFor(game)].reverse();
}

/** 1-based, matching `rank_index()`. 0 means "not a rank in this game". */
export function rankIndex(
  game: string | null | undefined,
  rank: string | null | undefined,
): number {
  if (!rank) return 0;
  return ranksFor(game).indexOf(rank) + 1;
}

export function isRank(
  game: string | null | undefined,
  rank: string | null | undefined,
): rank is string {
  return rankIndex(game, rank) > 0;
}

/** A sensible starting point for a rank dropdown in each game. */
export function defaultRank(game: string | null | undefined): string {
  const ladder = ranksFor(game);
  return ladder[Math.floor(ladder.length / 3)];
}

/**
 * Tier colours drive the spine down the left edge of every record, plus a
 * small marker beside the rank. Muted enough that they never compete with the
 * violet accent or the gold stamp.
 */
const APEX_TIER_COLORS: Record<string, string> = {
  Bronze: "#A9713F",
  Silver: "#9FA8BC",
  Gold: "#D8A63C",
  Platinum: "#43C9C0",
  Diamond: "#5B9DFF",
  Master: "#A855F7",
  Predator: "#FF4D4D",
};

/** Tekken bands, low → high. Each entry covers ranks up to that index. */
const TEKKEN_BANDS: { upTo: number; color: string }[] = [
  { upTo: 3, color: "#7A7A8E" }, // Beginner → 2nd Dan
  { upTo: 6, color: "#43C9C0" }, // Fighter → Combatant
  { upTo: 9, color: "#4FBF7B" }, // Brawler → Cavalry
  { upTo: 12, color: "#D8A63C" }, // Warrior → Dominator
  { upTo: 15, color: "#E5813C" }, // Vanquisher → Eliminator
  { upTo: 18, color: "#FF4D4D" }, // Garyu → Tenryu
  { upTo: 21, color: "#A855F7" }, // Mighty Ruler → Battle Ruler
  { upTo: 25, color: "#5B9DFF" }, // Fujin → Bushin
  { upTo: 29, color: "#FF5FB0" }, // Tekken King → Tekken God Supreme
  { upTo: Number.MAX_SAFE_INTEGER, color: "#8DE9FF" }, // God of Destruction
];

/**
 * Valorant tiers. Radiant sits above Immortal as a near-white rather than the
 * game's own yellow — gold in this app means one thing only, the stamp.
 */
const VALORANT_TIER_COLORS: Record<string, string> = {
  Iron: "#6E6E7A",
  Bronze: "#A9713F",
  Silver: "#9FA8BC",
  Gold: "#D8A63C",
  Platinum: "#43C9C0",
  Diamond: "#C87BE8",
  Ascendant: "#4FBF7B",
  Immortal: "#FF4D6D",
  Radiant: "#D7F0FF",
};

const MUTED = "#5F5F73";

export function tierColor(
  game: string | null | undefined,
  rank: string | null | undefined,
): string {
  const index = rankIndex(game, rank);
  if (index === 0) return MUTED;

  if (game === "Tekken 8") {
    return TEKKEN_BANDS.find((band) => index <= band.upTo)?.color ?? MUTED;
  }

  // Both remaining ladders name their tier first: "Immortal 2", "Diamond IV".
  const tier = (rank ?? "").split(" ")[0];
  const table = game === "Valorant" ? VALORANT_TIER_COLORS : APEX_TIER_COLORS;
  return table[tier] ?? MUTED;
}

/** Formats a min/max pair as a single readable range. */
export function formatRankRange(min: string, max: string): string {
  return min === max ? min : `${min} – ${max}`;
}

/** Short label for a game, for chips and tabs where space is tight. */
export const GAME_SHORT: Record<string, string> = {
  "Apex Legends": "Apex",
  "Tekken 8": "Tekken",
  Valorant: "Valorant",
};

/** Games where you are looking for one opponent, not a team. */
const SOLO_GAMES = new Set(["Tekken 8"]);

export function isSquadGame(game: string | null | undefined): boolean {
  return !SOLO_GAMES.has(game ?? "");
}

/**
 * How many other players a listing may ask for.
 *
 * Apex is trios and Valorant is a five stack, so the ceiling is the party size
 * minus the poster. Tekken has no party at all.
 */
export function maxPlayersNeeded(game: string | null | undefined): number {
  if (game === "Valorant") return 4;
  if (game === "Apex Legends") return 2;
  return 1;
}

/** How the game is played, for cards that describe the mechanic. */
export function partyLabel(game: string | null | undefined): string {
  return isSquadGame(game)
    ? `${maxPlayersNeeded(game) + 1}-player squads`
    : "1v1 matches";
}

/** Dropdown label for a slot count, e.g. "2 more" or "4 more — full team". */
export function playersNeededLabel(
  game: string | null | undefined,
  count: number,
): string {
  const full = count === maxPlayersNeeded(game) ? " — full team" : "";
  return `${count} more${full}`;
}

/**
 * How hard a rank should glow.
 *
 * Colour intensity is tied to something real: the top of each ladder gets a
 * gradient-and-glow treatment, the middle a soft one, the bottom none. Tekken
 * turns up at the Ruler tiers and peaks from Tekken King upward; Valorant
 * turns up at Diamond and peaks from Immortal.
 */
export type RankIntensity = "low" | "mid" | "high" | "elite";

export function rankIntensity(
  game: string | null | undefined,
  rank: string | null | undefined,
): RankIntensity {
  const i = rankIndex(game, rank);
  if (i === 0) return "low";

  if (game === "Tekken 8") {
    if (i >= 26) return "elite"; // Tekken King → God of Destruction
    if (i >= 22) return "high"; // Fujin → Bushin
    if (i >= 19) return "mid"; // Mighty Ruler → Battle Ruler
    return "low";
  }

  if (game === "Valorant") {
    if (i >= 22) return "elite"; // Immortal, Radiant
    if (i >= 19) return "high"; // Ascendant
    if (i >= 16) return "mid"; // Diamond
    return "low";
  }

  if (i >= 21) return "elite"; // Master, Predator
  if (i >= 17) return "high"; // Diamond
  if (i >= 13) return "mid"; // Platinum
  return "low";
}

const INTENSITY_CLASS: Record<RankIntensity, string> = {
  low: "rank-low",
  mid: "rank-mid",
  high: "rank-high",
  elite: "rank-elite",
};

export function rankIntensityClass(
  game: string | null | undefined,
  rank: string | null | undefined,
): string {
  return INTENSITY_CLASS[rankIntensity(game, rank)];
}

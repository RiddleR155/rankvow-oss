/**
 * Turning a challenge code into something a player can actually do in-game.
 *
 * The code itself is minted by the database and is not user-choosable. What
 * differs per game is how you *display* it, because the two games give you
 * very different room to write something on your profile:
 *
 *   Tekken 8      has a free-text profile comment — the code goes in verbatim,
 *                 which is the strongest form of this check.
 *   Apex Legends  has no text field, so the challenge becomes a configuration:
 *                 three specific trackers, in a specific order, derived
 *                 deterministically from the same code.
 *
 * Either way an old screenshot, a friend's screenshot, or something off Google
 * fails — none of them carry today's challenge.
 */

/** Trackers available on an Apex banner that are easy to find and set. */
const APEX_TRACKERS = [
  "Kills",
  "Damage",
  "Wins",
  "Games Played",
  "Top 3",
  "Headshots",
  "Revives",
  "Executions",
] as const;

export type Challenge =
  | { kind: "text"; code: string; value: string }
  | { kind: "trackers"; code: string; value: string[] };

/** Stable, seeded pick — the same code always yields the same instruction. */
function seededPick<T>(pool: readonly T[], code: string, count: number): T[] {
  // A tiny FNV-style walk over the code gives a deterministic starting point.
  let seed = 2166136261;
  for (const char of code) {
    seed ^= char.charCodeAt(0);
    seed = Math.imul(seed, 16777619) >>> 0;
  }

  const remaining = [...pool];
  const picked: T[] = [];
  for (let i = 0; i < count && remaining.length > 0; i += 1) {
    seed = (Math.imul(seed, 48271) + 11) >>> 0;
    picked.push(remaining.splice(seed % remaining.length, 1)[0]);
  }
  return picked;
}

export function challengeFor(game: string, code: string): Challenge {
  if (game === "Tekken 8") {
    return { kind: "text", code, value: `RV-${code}` };
  }
  return { kind: "trackers", code, value: seededPick(APEX_TRACKERS, code, 3) };
}

/** One-line summary for the review queue. */
export function challengeSummary(game: string, code: string | null): string {
  if (!code) return "No challenge on file";
  const challenge = challengeFor(game, code);
  return challenge.kind === "text"
    ? challenge.value
    : challenge.value.join(" · ");
}

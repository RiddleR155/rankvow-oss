import { getGameVotes } from "@/lib/game-requests";
import { createClient } from "@/lib/supabase/server";
import { Record } from "@/components/ui/Record";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { CountUp } from "@/components/ui/CountUp";
import { toggleGameRequest } from "@/app/(app)/browse/game-request-actions";

/**
 * Which game to add next, decided by demand.
 *
 * The board is deliberately narrow — two games, because a listing only gets
 * answered when enough people share your game, your rank band and your hour.
 * Spreading twenty players over nine titles empties every one of them, which
 * is exactly how the Discord groups this replaces ended up with thousands of
 * members and no replies.
 *
 * So the third game is not a guess. This panel also does a quieter job: it
 * tells someone whose game is missing that the absence is a decision, and
 * gives them something to do about it instead of leaving.
 */
export async function GameRequestPanel() {
  const supabase = await createClient();
  const votes = await getGameVotes(supabase);
  const most = Math.max(1, ...votes.map((vote) => vote.votes));

  return (
    <Record className="p-5 pl-6" spineColor="var(--color-accent)">
      <p className="font-mono text-micro tracking-[0.28em] text-accent uppercase">
        Next game
      </p>
      <h2 className="mt-2 font-display text-lead font-bold text-paper">
        Which game should we add?
      </h2>
      <p className="mt-2 max-w-lg text-caption text-muted">
        Two games, on purpose — a narrow board is a board that answers you. The
        next one gets added when enough people here ask for it, so this is the
        vote that decides it.
      </p>

      <ul className="mt-5 space-y-1.5">
        {votes.map(({ game, votes: count, mine }) => (
          <li key={game}>
            <form action={toggleGameRequest}>
              <input type="hidden" name="game" value={game} />
              <input type="hidden" name="voted" value={mine ? "1" : "0"} />

              <div className="slab relative flex items-center gap-3 px-3 py-2">
                {/* A share-of-votes bar, behind the row rather than beside it. */}
                <span
                  aria-hidden="true"
                  className="absolute inset-y-0 left-0 bg-accent/10"
                  style={{ width: `${(count / most) * 100}%` }}
                />

                <span className="relative min-w-0 flex-1 truncate text-body text-paper">
                  {game}
                </span>

                <CountUp
                  value={count}
                  className="relative font-mono text-micro text-muted tabular"
                />

                <SubmitButton
                  size="sm"
                  variant={mine ? "secondary" : "primary"}
                  pendingLabel="…"
                  className="relative shrink-0"
                >
                  {mine ? "Voted" : "Want this"}
                </SubmitButton>
              </div>
            </form>
          </li>
        ))}
      </ul>
    </Record>
  );
}

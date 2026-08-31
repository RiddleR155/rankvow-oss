"use client";

import { useActionState } from "react";

import { confirmMatch } from "@/app/(app)/chat/[threadId]/confirm-actions";
import { idleState } from "@/lib/action-state";
import type { Verdict } from "@/lib/confirmations";
import { Record } from "@/components/ui/Record";
import { FormError, FormNotice } from "@/components/ui/Field";
import { SubmitButton } from "@/components/ui/SubmitButton";

/**
 * The one question that can catch boosting.
 *
 * A screenshot proves an account holds a rank; it cannot show who earned it.
 * Boosting only becomes visible when the person actually plays, so this asks
 * the people who played with them — once, quietly, with two options.
 *
 * Deliberately not a rating. No stars, no score, nothing public. The answer
 * goes to the review queue and nowhere near the person it is about, because a
 * visible verdict makes the honest answer the socially expensive one.
 */
export function MatchConfirm({
  threadId,
  ratedId,
  username,
  game,
  rank,
  existing,
}: {
  threadId: string;
  ratedId: string;
  username: string | null;
  game: string;
  rank: string | null;
  existing?: Verdict;
}) {
  const [state, formAction] = useActionState(confirmMatch, idleState);

  const name = username ?? "they";

  if (existing) {
    return (
      <Record className="mt-6 p-4 pl-5">
        <p className="font-mono text-micro tracking-[0.24em] text-faint uppercase">
          Answered
        </p>
        <p className="mt-2 text-body text-muted">
          You said {name}{" "}
          {existing === "matched"
            ? "played at their rank."
            : "played below their rank."}{" "}
          Only the review queue sees this.
        </p>
      </Record>
    );
  }

  if (state.ok) {
    return (
      <div className="mt-6">
        <FormNotice>{state.message}</FormNotice>
      </div>
    );
  }

  return (
    <Record className="mt-6 p-4 pl-5" spineColor="var(--color-seal)">
      <p className="font-mono text-micro tracking-[0.24em] text-seal uppercase">
        After you played
      </p>

      <p className="mt-3 font-display text-lead font-bold text-paper">
        Did {name} play at {rank ?? "their rank"}?
      </p>
      <p className="mt-1.5 text-body text-muted">
        This is the only thing that catches a boosted account. It never reaches
        them, and it is not a rating — it just tells us where to look.
      </p>

      <FormError>{state.error}</FormError>

      <div className="mt-4 flex flex-wrap gap-3">
        <form action={formAction}>
          <input type="hidden" name="thread_id" value={threadId} />
          <input type="hidden" name="rated_id" value={ratedId} />
          <input type="hidden" name="game" value={game} />
          <input type="hidden" name="verdict" value="matched" />
          <SubmitButton size="sm" pendingLabel="Saving">
            Yes, about right
          </SubmitButton>
        </form>

        <form action={formAction}>
          <input type="hidden" name="thread_id" value={threadId} />
          <input type="hidden" name="rated_id" value={ratedId} />
          <input type="hidden" name="game" value={game} />
          <input type="hidden" name="verdict" value="below" />
          <SubmitButton variant="secondary" size="sm" pendingLabel="Saving">
            No, well below
          </SubmitButton>
        </form>
      </div>
    </Record>
  );
}

"use client";

import { useEffect, useState } from "react";

import { createClient } from "@/lib/supabase/client";
import { challengeFor, type Challenge } from "@/lib/challenge";
import { Record } from "@/components/ui/Record";
import { Skeleton } from "@/components/ui/Record";

/**
 * The proof-of-liveness step.
 *
 * Asks the database for this player's live challenge for the selected game and
 * shows them exactly what to do in-game before taking the screenshot. The code
 * is minted server-side and expires, so a screenshot is only useful to the
 * person it was issued to, on the day it was issued.
 */
export function ChallengePanel({ game }: { game: string }) {
  // Keyed by game so switching games remounts with a clean slate rather than
  // clearing state from inside the effect.
  const [state, setState] = useState<{
    game: string;
    challenge: Challenge | null;
    error: string | null;
  }>({ game, challenge: null, error: null });

  const challenge = state.game === game ? state.challenge : null;
  const error = state.game === game ? state.error : null;

  useEffect(() => {
    let cancelled = false;

    async function load() {
      const supabase = createClient();
      const { data, error: rpcError } = await supabase.rpc(
        "ensure_verification_challenge",
        { p_game: game },
      );

      if (cancelled) return;
      if (rpcError || !data) {
        setState({
          game,
          challenge: null,
          error: rpcError?.message ?? "Couldn't get your code.",
        });
        return;
      }
      setState({
        game,
        challenge: challengeFor(game, data as string),
        error: null,
      });
    }

    void load();

    return () => {
      cancelled = true;
    };
  }, [game]);

  return (
    <Record className="p-4 pl-5" spineColor="var(--color-seal)">
      <p className="font-mono text-micro tracking-[0.28em] text-seal uppercase">
        Step 1 — prove it&apos;s you
      </p>

      {error && (
        <p className="mt-3 font-mono text-micro text-danger">{error}</p>
      )}

      {!challenge && !error && (
        <div className="mt-4 space-y-2">
          <Skeleton className="h-10 w-48" />
          <Skeleton className="h-3 w-full" />
        </div>
      )}

      {challenge?.kind === "text" && (
        <>
          <p className="mt-3 text-body text-muted">
            Open Tekken 8 → <span className="text-paper">Player Profile</span> →
            set your <span className="text-paper">comment</span> to this code:
          </p>
          <p className="mt-3 inline-block border border-seal-deep/60 bg-seal/10 px-4 py-2.5 font-mono text-lead font-bold tracking-[0.24em] text-seal">
            {challenge.value}
          </p>
        </>
      )}

      {challenge?.kind === "crosshair" && (
        <>
          <p className="mt-3 text-body text-muted">
            Valorant&apos;s career screen has no text field, so the code goes in
            a crosshair profile name:{" "}
            <span className="text-paper">Settings</span> →{" "}
            <span className="text-paper">Crosshair</span> →{" "}
            <span className="text-paper">Crosshair Profile</span> → rename it to
            this:
          </p>
          <p className="mt-3 inline-block border border-seal-deep/60 bg-seal/10 px-4 py-2.5 font-mono text-lead font-bold tracking-[0.24em] text-seal">
            {challenge.value}
          </p>
        </>
      )}

      {challenge?.kind === "trackers" && (
        <>
          <p className="mt-3 text-body text-muted">
            Apex has no text field, so set your banner{" "}
            <span className="text-paper">trackers</span> to exactly these three,
            in this order:
          </p>
          <ol className="mt-3 space-y-1.5">
            {challenge.value.map((tracker, index) => (
              <li
                key={tracker}
                className="flex items-center gap-3 border border-seal-deep/50 bg-seal/[0.07] px-3 py-2"
              >
                <span className="font-mono text-micro text-seal/70 tabular">
                  {index + 1}
                </span>
                <span className="font-display text-body font-bold text-seal">
                  {tracker}
                </span>
              </li>
            ))}
          </ol>
        </>
      )}

      {challenge && (
        <p className="mt-4 font-mono text-micro tracking-wide text-faint uppercase">
          {challenge.kind === "crosshair"
            ? "Expires in 30 minutes · send the crosshair screen and your career screen"
            : "Expires in 30 minutes · both this and your rank must be visible in the shot"}
        </p>
      )}
    </Record>
  );
}

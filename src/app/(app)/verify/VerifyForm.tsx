"use client";

import { useActionState, useState } from "react";

import { submitVerification } from "./actions";
import { idleState } from "@/lib/action-state";
import { defaultRank, ranksDescending } from "@/lib/ranks";
import { needsChallengeShot } from "@/lib/challenge";
import { ScreenshotPicker } from "@/components/ScreenshotPicker";
import { ChallengePanel } from "@/components/ChallengePanel";
import { GameSelect } from "@/components/GameSelect";
import { Field, FormError, FormNotice, Select } from "@/components/ui/Field";
import { SubmitButton } from "@/components/ui/SubmitButton";

/**
 * Verification is per game, so the game is the first thing asked — not
 * inherited from whatever the profile happens to be set to. Somebody who plays
 * both should be able to prove both without editing their profile first.
 */
export function VerifyForm({
  currentGame,
  currentRank,
  initialGame,
  pendingGames = [],
}: {
  currentGame: string;
  currentRank: string | null;
  initialGame: string;
  /** Games already waiting on review — one pending submission each. */
  pendingGames?: string[];
}) {
  const [state, formAction] = useActionState(submitVerification, idleState);
  const [game, setGame] = useState(initialGame);
  const [rank, setRank] = useState(
    initialGame === currentGame
      ? (currentRank ?? defaultRank(initialGame))
      : defaultRank(initialGame),
  );

  function pickGame(next: string) {
    setGame(next);
    // The ladders don't overlap, so a game switch always means a new rank.
    setRank(
      next === currentGame
        ? (currentRank ?? defaultRank(next))
        : defaultRank(next),
    );
  }

  const alreadyPending = pendingGames.includes(game);
  const twoShots = needsChallengeShot(game);

  if (state.ok) {
    return <FormNotice>{state.message}</FormNotice>;
  }

  return (
    <form action={formAction} className="space-y-6">
      <Field
        label="Which game are you verifying?"
        hint="You can verify both — each one is checked separately."
      >
        <GameSelect name="game" value={game} onChange={pickGame} />
      </Field>

      {alreadyPending ? (
        <FormNotice>
          Your {game} screenshot is already waiting for review. You&apos;ll be
          able to send another once it&apos;s been looked at.
        </FormNotice>
      ) : (
        <>
          {/* Liveness first: the code has to be in-game before the shot. */}
          <ChallengePanel game={game} />

          <div>
            <p className="mb-3 font-mono text-micro tracking-[0.28em] text-accent uppercase">
              {twoShots
                ? "Step 2 — your rank screen"
                : "Step 2 — send the shot"}
            </p>
            <ScreenshotPicker key={game} game={game} />
          </div>

          {twoShots && (
            <div>
              <p className="mb-1.5 font-mono text-micro tracking-[0.28em] text-accent uppercase">
                Step 3 — your crosshair screen
              </p>
              <p className="mb-3 text-caption text-muted">
                The one showing the profile you just renamed. Two shots because
                Valorant keeps your rank and your crosshair on different
                screens.
              </p>
              <ScreenshotPicker
                key={`${game}-challenge`}
                game={game}
                purpose="challenge"
                name="challenge_screenshot_url"
                hashName={null}
              />
            </div>
          )}

          <Field
            label={`Step ${twoShots ? 4 : 3} — rank in the screenshot (${game})`}
            htmlFor="claimed_rank"
            hint="Approved submissions become the rank shown on your profile."
          >
            <Select
              id="claimed_rank"
              name="claimed_rank"
              required
              value={rank}
              onChange={(event) => setRank(event.target.value)}
            >
              {ranksDescending(game).map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </Select>
          </Field>

          <FormError>{state.error}</FormError>

          <SubmitButton className="w-full" pendingLabel="Submitting">
            Submit for review
          </SubmitButton>
        </>
      )}
    </form>
  );
}

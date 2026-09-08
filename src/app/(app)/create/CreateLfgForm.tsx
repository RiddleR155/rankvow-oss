"use client";

import { useActionState, useState } from "react";

import { createLfgPost, switchMainGame } from "./actions";
import { idleState } from "@/lib/action-state";
import {
  isSquadGame,
  maxPlayersNeeded,
  playersNeededLabel,
  rankIndex,
  ranksDescending,
  ranksFor,
} from "@/lib/ranks";
import { AVAILABILITY_WINDOWS, POST_LANGUAGES } from "@/lib/constants";
import { GameSelect } from "@/components/GameSelect";
import {
  CheckRow,
  Field,
  FormError,
  Input,
  Select,
  Textarea,
} from "@/components/ui/Field";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { ButtonLink } from "@/components/ui/Button";
import { LivePreview } from "@/components/LivePreview";
import { clsx } from "@/lib/clsx";

/** A window either side of the poster's own rank — the usual spread. */
function defaultRange(game: string, myRank: string | null) {
  const ladder = ranksFor(game);
  const index = rankIndex(game, myRank);
  if (index === 0) {
    const middle = Math.floor(ladder.length / 3);
    return {
      min: ladder[middle],
      max: ladder[Math.min(ladder.length - 1, middle + 3)],
    };
  }
  return {
    min: ladder[Math.max(0, index - 1 - 3)],
    max: ladder[Math.min(ladder.length - 1, index - 1 + 3)],
  };
}

function Segmented({
  options,
  value,
  onChange,
  name,
}: {
  options: { value: string; label: string }[];
  value: string;
  onChange: (value: string) => void;
  name: string;
}) {
  return (
    <div className="inline-flex border border-line bg-ink/60 p-1">
      {options.map((option) => (
        <label key={option.value} className="cursor-pointer">
          <input
            type="radio"
            name={name}
            value={option.value}
            checked={value === option.value}
            onChange={() => onChange(option.value)}
            className="peer sr-only"
          />
          <span
            className={clsx(
              "inline-flex min-h-9 items-center px-4 font-mono text-micro font-semibold tracking-[0.14em] uppercase",
              "[clip-path:polygon(0_0,calc(100%-7px)_0,100%_7px,100%_100%,7px_100%,0_calc(100%-7px))]",
              "transition-[background,color,box-shadow] duration-200",
              "peer-focus-visible:outline-2 peer-focus-visible:outline-offset-3 peer-focus-visible:outline-accent-lite",
              value === option.value
                ? // Selected: filled, lit, and unmistakable.
                  "bg-accent/22 text-accent-lite shadow-[inset_0_0_0_1px_var(--color-accent),0_0_18px_-4px_var(--color-accent)]"
                : // Unselected: hovering LIGHTS it rather than darkening it.
                  "text-muted hover:bg-accent/10 hover:text-accent-lite hover:shadow-[inset_0_0_0_1px_rgba(139,92,246,0.55),0_0_16px_-6px_var(--color-accent)]",
            )}
          >
            {option.label}
          </span>
        </label>
      ))}
    </div>
  );
}

export function CreateLfgForm({
  myGame,
  myRank,
  verifiedGames,
  me,
}: {
  myGame: string;
  myRank: string | null;
  /** Games this user has at least submitted a verification for. */
  verifiedGames: string[];
  /** Just enough of the poster to render the live preview faithfully. */
  me: {
    username: string | null;
    avatarUrl: string | null;
    verified: boolean;
    city: string | null;
  };
}) {
  const [state, formAction] = useActionState(createLfgPost, idleState);

  const [game, setGame] = useState(myGame);
  const initial = defaultRange(myGame, myRank);
  const [mode, setMode] = useState("ranked");
  const [when, setWhen] = useState("now");
  const [minRank, setMinRank] = useState(initial.min);
  const [maxRank, setMaxRank] = useState(initial.max);

  // Mirrored into state purely so the preview can track them as they change.
  const [players, setPlayers] = useState(1);
  const [scheduled, setScheduled] = useState("");
  const [language, setLanguage] = useState("Any");
  const [micRequired, setMicRequired] = useState(true);
  const [note, setNote] = useState("");

  function pickGame(next: string) {
    setGame(next);
    const range = defaultRange(next, next === myGame ? myRank : null);
    setMinRank(range.min);
    setMaxRank(range.max);
    // Mic matters mid-match in a squad game; in 1v1 it is optional.
    setMicRequired(isSquadGame(next));
    // Party size differs per game — a Valorant four would fail Apex's check.
    setPlayers((current) => Math.min(current, maxPlayersNeeded(next)));
  }

  const squad = isSquadGame(game);
  const canPost = verifiedGames.includes(game);
  const rangeInverted = rankIndex(game, minRank) > rankIndex(game, maxRank);

  // The gate lives outside the post form: a form can't be nested inside
  // another, and switching games is its own action, not part of posting.
  if (!canPost) {
    return (
      <div className="space-y-6">
        <Field label="Game">
          <GameSelect name="game" value={game} onChange={pickGame} />
        </Field>

        <div className="rounded-card border border-dashed border-line px-5 py-8 text-center">
          <p className="font-display text-lead font-medium text-paper">
            Verify your {game} rank first
          </p>
          <p className="mx-auto mt-2 max-w-sm text-body text-muted">
            One screenshot of your {game} rank screen unlocks posting. It
            doesn&apos;t have to be approved yet — this is what stops the
            listings filling up with fake ranks.
          </p>

          <div className="mt-5 flex flex-col items-center gap-3">
            {game === myGame ? (
              <ButtonLink href="/verify">Submit a screenshot</ButtonLink>
            ) : (
              <form action={switchMainGame}>
                <input type="hidden" name="game" value={game} />
                <SubmitButton pendingLabel="Switching…">
                  Switch to {game} and verify
                </SubmitButton>
              </form>
            )}

            {game !== myGame && (
              <p className="mx-auto max-w-sm text-caption text-muted">
                Your profile is set to {myGame}. A profile carries one game at a
                time — you&apos;ll pick your real {game} rank on the next
                screen.
              </p>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Everything below is only reachable once the game is verified.
  const preview = (
    <LivePreview
      game={game}
      mode={mode}
      minRank={minRank}
      maxRank={maxRank}
      players={players}
      availability={when === "scheduled" ? scheduled : "Now"}
      language={language}
      micRequired={micRequired}
      note={note}
      username={me.username}
      avatarUrl={me.avatarUrl}
      rank={myRank}
      verified={me.verified}
      city={me.city}
    />
  );

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]">
      <form action={formAction} className="space-y-6">
        <Field label="Game">
          <GameSelect name="game" value={game} onChange={pickGame} />
        </Field>

        <Field label="Mode">
          <Segmented
            name="mode"
            value={mode}
            onChange={setMode}
            options={[
              { value: "ranked", label: "Ranked" },
              { value: "casual", label: "Casual" },
            ]}
          />
        </Field>

        <Field
          label={squad ? "Rank range you'll play with" : "Opponent rank range"}
          hint={
            rangeInverted ? (
              <span className="text-danger">
                The lowest rank has to sit below the highest.
              </span>
            ) : (
              "Be honest about the spread — it's the first thing people filter on."
            )
          }
        >
          <div className="grid grid-cols-2 gap-3">
            <Select
              name="min_rank"
              aria-label="Lowest rank"
              value={minRank}
              onChange={(event) => setMinRank(event.target.value)}
            >
              {ranksDescending(game).map((rank) => (
                <option key={rank} value={rank}>
                  {rank}
                </option>
              ))}
            </Select>
            <Select
              name="max_rank"
              aria-label="Highest rank"
              value={maxRank}
              onChange={(event) => setMaxRank(event.target.value)}
            >
              {ranksDescending(game).map((rank) => (
                <option key={rank} value={rank}>
                  {rank}
                </option>
              ))}
            </Select>
          </div>
        </Field>

        {/* Squad-slot count is meaningless for a 1v1 search, so it is absent
            rather than disabled. */}
        {squad && (
          <Field label="Players needed" htmlFor="players_needed">
            <Select
              id="players_needed"
              name="players_needed"
              value={String(players)}
              onChange={(event) => setPlayers(Number(event.target.value))}
            >
              {Array.from(
                { length: maxPlayersNeeded(game) },
                (_, i) => i + 1,
              ).map((count) => (
                <option key={count} value={String(count)}>
                  {playersNeededLabel(game, count)}
                </option>
              ))}
            </Select>
          </Field>
        )}

        <Field label="When">
          <Segmented
            name="when"
            value={when}
            onChange={setWhen}
            options={[
              { value: "now", label: "Playing now" },
              { value: "scheduled", label: "Later" },
            ]}
          />
          {when === "scheduled" && (
            <div className="mt-3">
              <Input
                name="availability_scheduled"
                required
                list="availability-options"
                placeholder="9PM–1AM"
                aria-label="Scheduled time"
                value={scheduled}
                onChange={(event) => setScheduled(event.target.value)}
              />
              <datalist id="availability-options">
                {AVAILABILITY_WINDOWS.map((window) => (
                  <option key={window} value={window} />
                ))}
              </datalist>
            </div>
          )}
        </Field>

        <Field label="Language" htmlFor="language_pref">
          <Select
            id="language_pref"
            name="language_pref"
            value={language}
            onChange={(event) => setLanguage(event.target.value)}
          >
            {POST_LANGUAGES.map((option) => (
              <option key={option} value={option}>
                {option === "Any" ? "Any language" : option}
              </option>
            ))}
          </Select>
        </Field>

        <CheckRow
          name="mic_required"
          checked={micRequired}
          onChange={(event) => setMicRequired(event.target.checked)}
          label={squad ? "Mic required" : "Happy to talk before the set"}
          description={
            squad
              ? undefined
              : "Optional — you don't need voice mid-match, only to agree a time."
          }
        />

        <Field label="Note" htmlFor="note" optional>
          <Textarea
            id="note"
            name="note"
            rows={3}
            maxLength={240}
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder={
              squad
                ? "Grinding to Diamond, no rage please."
                : "FT5 sets, happy to run it back. Mishima main."
            }
          />
        </Field>

        <FormError>{state.error}</FormError>

        <SubmitButton
          className="w-full"
          disabled={rangeInverted}
          pendingLabel="Posting…"
        >
          {squad ? "Post listing" : "Post opponent search"}
        </SubmitButton>
      </form>

      {/* Sticky, because the point is watching it change as you type. */}
      <div className="lg:sticky lg:top-10">{preview}</div>
    </div>
  );
}

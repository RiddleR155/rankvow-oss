"use client";

import { useActionState, useState } from "react";

import { completeOnboarding } from "./actions";
import { idleState } from "@/lib/action-state";
import {
  DEFAULT_GAME,
  defaultRank,
  isSquadGame,
  ranksDescending,
} from "@/lib/ranks";
import {
  AVAILABILITY_WINDOWS,
  DEFAULT_CITY,
  LANGUAGES,
  PLATFORMS,
} from "@/lib/constants";
import { AvatarPicker } from "@/components/AvatarPicker";
import { GameSelect } from "@/components/GameSelect";
import {
  ChipCheck,
  CheckRow,
  Field,
  FormError,
  Input,
  Select,
  Textarea,
} from "@/components/ui/Field";
import { SubmitButton } from "@/components/ui/SubmitButton";

export function OnboardingForm() {
  const [state, formAction] = useActionState(completeOnboarding, idleState);
  const [username, setUsername] = useState("");
  const [game, setGame] = useState<string>(DEFAULT_GAME);
  const [rank, setRank] = useState<string>(defaultRank(DEFAULT_GAME));

  function pickGame(next: string) {
    setGame(next);
    // Rank ladders don't overlap between games — reset rather than carry a
    // value that isn't on the new ladder.
    setRank(defaultRank(next));
  }

  return (
    <form action={formAction} className="space-y-6">
      <AvatarPicker username={username} />

      <Field
        label="Username"
        htmlFor="username"
        hint="3–20 characters. Letters, numbers and underscores."
      >
        <Input
          id="username"
          name="username"
          required
          maxLength={20}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          placeholder="e.g. zainlhr"
          value={username}
          onChange={(event) => setUsername(event.target.value)}
        />
      </Field>

      <Field
        label="Your game"
        hint="Pick your main game. You can verify another one later."
      >
        <GameSelect name="main_game" value={game} onChange={pickGame} />
      </Field>

      <Field label="City" htmlFor="city">
        <Input
          id="city"
          name="city"
          required
          defaultValue={DEFAULT_CITY}
          list="city-options"
          placeholder="Lahore"
        />
        <datalist id="city-options">
          <option value="Lahore" />
          <option value="Karachi" />
          <option value="Islamabad" />
          <option value="Rawalpindi" />
          <option value="Faisalabad" />
        </datalist>
      </Field>

      <div className="grid gap-6 sm:grid-cols-2">
        <Field label="Platform" htmlFor="platform">
          <Select id="platform" name="platform" required defaultValue="PC">
            {PLATFORMS.map((platform) => (
              <option key={platform} value={platform}>
                {platform}
              </option>
            ))}
          </Select>
        </Field>

        <Field
          label="Current rank"
          htmlFor="rank"
          hint="You'll verify this with a screenshot next."
        >
          <Select
            id="rank"
            name="rank"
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
      </div>

      <Field
        label="Usually online"
        htmlFor="availability_window"
        hint="Pick one or type your own."
      >
        <Input
          id="availability_window"
          name="availability_window"
          required
          list="availability-options"
          placeholder="9PM–1AM"
        />
        <datalist id="availability-options">
          {AVAILABILITY_WINDOWS.map((window) => (
            <option key={window} value={window} />
          ))}
        </datalist>
      </Field>

      <Field label="Languages">
        <div className="flex flex-wrap gap-2">
          {LANGUAGES.map((language) => (
            <ChipCheck
              key={language}
              name="language_pref"
              value={language}
              label={language}
              defaultChecked={language !== "Urdu"}
            />
          ))}
        </div>
      </Field>

      <CheckRow
        name="mic_available"
        label="I have a mic"
        description={
          isSquadGame(game)
            ? "Most ranked squads look for this first."
            : "Not needed mid-match — useful for sorting out a set beforehand."
        }
        defaultChecked
      />

      <Field label="Bio" htmlFor="bio" optional>
        <Textarea
          id="bio"
          name="bio"
          rows={3}
          maxLength={300}
          placeholder={
            isSquadGame(game)
              ? "Grinding to Diamond. Chill lobbies, no rage."
              : "Mishima main. Looking for sets, not one-offs."
          }
        />
      </Field>

      <FormError>{state.error}</FormError>

      <SubmitButton className="w-full" pendingLabel="Saving…">
        Continue
      </SubmitButton>
    </form>
  );
}

"use client";

import Link from "next/link";
import { useActionState, useState } from "react";

import { updateProfile } from "./actions";
import { idleState } from "@/lib/action-state";
import { defaultRank, ranksDescending } from "@/lib/ranks";
import { AVAILABILITY_WINDOWS, LANGUAGES, PLATFORMS } from "@/lib/constants";
import type { ProfileRow } from "@/lib/database.types";
import { HANDLE_FIELDS, type Handles } from "@/lib/handles";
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

export function EditProfileForm({
  profile,
  handles,
}: {
  profile: ProfileRow;
  handles: Handles;
}) {
  const [state, formAction] = useActionState(updateProfile, idleState);
  const [game, setGame] = useState(profile.main_game);
  const [rank, setRank] = useState(
    profile.rank ?? defaultRank(profile.main_game),
  );

  function pickGame(next: string) {
    setGame(next);
    // The ladders don't overlap, so a game switch always means a new rank.
    setRank(
      next === profile.main_game
        ? (profile.rank ?? defaultRank(next))
        : defaultRank(next),
    );
  }

  const sealAtRisk =
    profile.is_verified &&
    (rank !== profile.rank || game !== profile.main_game);

  return (
    <form action={formAction} className="space-y-6">
      <AvatarPicker
        initialUrl={profile.avatar_url}
        username={profile.username}
      />

      <Field label="Username" htmlFor="username">
        <Input
          id="username"
          name="username"
          required
          maxLength={20}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          defaultValue={profile.username ?? ""}
        />
      </Field>

      <Field label="Your game" hint="Choose your main game. You can verify both separately.">
        <GameSelect name="main_game" value={game} onChange={pickGame} />
      </Field>

      <Field label="City" htmlFor="city">
        <Input
          id="city"
          name="city"
          required
          defaultValue={profile.city ?? ""}
        />
      </Field>

      <div className="grid gap-6 sm:grid-cols-2">
        <Field label="Platform" htmlFor="platform">
          <Select
            id="platform"
            name="platform"
            required
            defaultValue={profile.platform ?? "PC"}
          >
            {PLATFORMS.map((platform) => (
              <option key={platform} value={platform}>
                {platform}
              </option>
            ))}
          </Select>
        </Field>

        <Field
          label="Rank"
          htmlFor="rank"
          hint={
            sealAtRisk ? (
              <span className="text-seal">
                This clears your verified seal — you&apos;ll need to{" "}
                <Link href="/verify" className="underline">
                  send a new screenshot
                </Link>
                .
              </span>
            ) : undefined
          }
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

      <Field label="Usually online" htmlFor="availability_window">
        <Input
          id="availability_window"
          name="availability_window"
          required
          list="availability-options"
          defaultValue={profile.availability_window ?? ""}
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
              defaultChecked={profile.language_pref.includes(language)}
            />
          ))}
        </div>
      </Field>

      <CheckRow
        name="mic_available"
        label="I have a mic"
        defaultChecked={profile.mic_available}
      />

      {/* Not public: only people you have matched with can read these. */}
      <div className="border-t border-line pt-6">
        <p className="font-mono text-micro tracking-[0.28em] text-accent uppercase">
          Contact
        </p>
        <p className="mt-2 mb-4 text-caption text-muted">
          Only visible to people you&apos;ve matched with — never on your public
          profile. One tap shares them in chat.
        </p>

        <div className="grid gap-5 sm:grid-cols-2">
          {HANDLE_FIELDS.map((field) => (
            <Field
              key={field.key}
              label={field.label}
              htmlFor={field.key}
              optional
            >
              <Input
                id={field.key}
                name={field.key}
                defaultValue={handles[field.key] ?? ""}
                placeholder={field.placeholder}
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
              />
            </Field>
          ))}
        </div>
      </div>

      <Field label="Bio" htmlFor="bio" optional>
        <Textarea
          id="bio"
          name="bio"
          rows={3}
          maxLength={300}
          defaultValue={profile.bio ?? ""}
        />
      </Field>

      <FormError>{state.error}</FormError>
      {state.ok && (
        <p className="rounded-lg border border-accent/30 bg-accent/10 px-3 py-2 text-caption text-paper">
          {state.message}
        </p>
      )}

      <div className="flex gap-3">
        <SubmitButton pendingLabel="Saving…">Save changes</SubmitButton>
        <Link
          href="/profile"
          className="inline-flex min-h-11 items-center px-3 font-display text-body text-muted hover:text-paper"
        >
          Cancel
        </Link>
      </div>
    </form>
  );
}

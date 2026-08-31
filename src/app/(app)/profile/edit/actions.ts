"use server";

import { revalidatePath } from "next/cache";

import { requireProfile } from "@/lib/auth";
import { DEFAULT_GAME, isGame, isRank } from "@/lib/ranks";
import { PLATFORMS } from "@/lib/constants";
import { HANDLE_FIELDS } from "@/lib/handles";
import { type ActionState, bool, text } from "@/lib/action-state";
import type { PlatformType } from "@/lib/database.types";

export async function updateProfile(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { supabase, user } = await requireProfile();

  const username = text(formData, "username");
  const mainGame = text(formData, "main_game") ?? DEFAULT_GAME;
  const city = text(formData, "city");
  const platform = text(formData, "platform") as PlatformType | null;
  const rank = text(formData, "rank");
  const availability = text(formData, "availability_window");
  const languages = formData
    .getAll("language_pref")
    .filter((value): value is string => typeof value === "string");

  if (!username || !/^[A-Za-z0-9_]{3,20}$/.test(username)) {
    return {
      error: "Usernames are 3–20 characters: letters, numbers or underscores.",
    };
  }
  if (!city) return { error: "Which city do you play from?" };
  if (!platform || !PLATFORMS.includes(platform)) {
    return { error: "Pick your platform." };
  }
  if (!isGame(mainGame)) return { error: "Pick a game." };
  if (!isRank(mainGame, rank)) return { error: "Pick your current rank." };
  if (!availability) return { error: "When do you usually play?" };
  if (languages.length === 0) {
    return { error: "Pick at least one language you play in." };
  }

  const { error } = await supabase
    .from("profiles")
    .update({
      username,
      avatar_url: text(formData, "avatar_url"),
      bio: text(formData, "bio"),
      city,
      platform,
      main_game: mainGame,
      rank,
      availability_window: availability,
      language_pref: languages,
      mic_available: bool(formData, "mic_available"),
    })
    .eq("id", user.id);

  if (error) {
    if (error.code === "23505") {
      return { error: "That username is taken. Try another." };
    }
    return { error: error.message };
  }

  // Handles live in their own table because they are not public — see
  // 0008_handles.sql. Saved alongside the profile so it is one form.
  const { error: handlesError } = await supabase.from("player_handles").upsert({
    user_id: user.id,
    ...Object.fromEntries(
      HANDLE_FIELDS.map((field) => [field.key, text(formData, field.key)]),
    ),
    updated_at: new Date().toISOString(),
  });

  if (handlesError) return { error: handlesError.message };

  revalidatePath("/profile");
  revalidatePath("/browse");

  return { ok: true, message: "Profile updated." };
}

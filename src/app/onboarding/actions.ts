"use server";

import { redirect } from "next/navigation";

import { requireUser } from "@/lib/auth";
import { DEFAULT_GAME, isGame, isRank } from "@/lib/ranks";
import { DEFAULT_COUNTRY, PLATFORMS } from "@/lib/constants";
import { type ActionState, bool, text } from "@/lib/action-state";
import type { PlatformType } from "@/lib/database.types";

export async function completeOnboarding(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { supabase, user } = await requireUser();

  const username = text(formData, "username");
  const mainGame = text(formData, "main_game") ?? DEFAULT_GAME;
  const city = text(formData, "city");
  const platform = text(formData, "platform") as PlatformType | null;
  const rank = text(formData, "rank");
  const availability = text(formData, "availability_window");
  const languages = formData
    .getAll("language_pref")
    .filter((value): value is string => typeof value === "string");

  if (!username) return { error: "Pick a username." };
  if (!/^[A-Za-z0-9_]{3,20}$/.test(username)) {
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

  const { error } = await supabase.from("profiles").upsert({
    id: user.id,
    username,
    avatar_url: text(formData, "avatar_url"),
    bio: text(formData, "bio"),
    country: DEFAULT_COUNTRY,
    city,
    platform,
    main_game: mainGame,
    rank,
    availability_window: availability,
    language_pref: languages,
    mic_available: bool(formData, "mic_available"),
  });

  if (error) {
    if (error.code === "23505") {
      return { error: "That username is taken. Try another." };
    }
    return { error: error.message };
  }

  redirect("/verify?from=onboarding");
}

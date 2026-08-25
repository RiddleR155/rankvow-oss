"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

import { requireProfile } from "@/lib/auth";
import {
  DEFAULT_GAME,
  defaultRank,
  isGame,
  isRank,
  isSquadGame,
  rankIndex,
} from "@/lib/ranks";
import { POST_LANGUAGES } from "@/lib/constants";
import { type ActionState, bool, text } from "@/lib/action-state";
import type { LfgMode } from "@/lib/database.types";

export async function createLfgPost(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { supabase, user } = await requireProfile();

  const game = text(formData, "game") ?? DEFAULT_GAME;
  const mode = (text(formData, "mode") ?? "ranked") as LfgMode;
  const minRank = text(formData, "min_rank");
  const maxRank = text(formData, "max_rank");
  const when = text(formData, "when");
  const scheduled = text(formData, "availability_scheduled");
  const language = text(formData, "language_pref") ?? "Any";

  if (!isGame(game)) return { error: "Pick a game." };
  if (mode !== "ranked" && mode !== "casual") return { error: "Pick a mode." };
  if (!isRank(game, minRank) || !isRank(game, maxRank)) {
    return { error: `Pick the ${game} rank range you'll play against.` };
  }
  if (rankIndex(game, minRank) > rankIndex(game, maxRank)) {
    return { error: "The lowest rank has to sit below the highest." };
  }

  // Tekken is 1v1 — there is no squad slot count to ask about.
  const players = isSquadGame(game)
    ? Number(text(formData, "players_needed") ?? "1")
    : 1;

  if (players !== 1 && players !== 2) {
    return { error: "A squad is three players — you need one or two more." };
  }
  if (!POST_LANGUAGES.includes(language as (typeof POST_LANGUAGES)[number])) {
    return { error: "Pick a language." };
  }

  const availability = when === "scheduled" ? scheduled : "Now";
  if (!availability) {
    return { error: "Say when you're playing." };
  }

  const { error } = await supabase.from("lfg_posts").insert({
    user_id: user.id,
    game,
    mode,
    min_rank: minRank,
    max_rank: maxRank,
    players_needed: players,
    mic_required: bool(formData, "mic_required"),
    availability,
    language_pref: language,
    note: text(formData, "note"),
  });

  if (error) {
    // The insert policy requires a verification row for this same game.
    if (error.code === "42501") {
      return {
        error: `Submit a ${game} rank screenshot first — that's what keeps listings honest.`,
      };
    }
    return { error: error.message };
  }

  revalidatePath("/browse");
  redirect(`/browse?game=${encodeURIComponent(game)}`);
}

/**
 * Switch the profile's game and go straight to verification.
 *
 * A profile carries one game and one rank, so posting for the other game means
 * moving the profile across. Doing it in one action beats sending someone to
 * the edit form and back — they still pick their real rank on the verify
 * screen, and an approval overwrites whatever placeholder we set here.
 */
export async function switchMainGame(formData: FormData) {
  const { supabase, user } = await requireProfile();

  const game = text(formData, "game");
  if (!isGame(game)) return;

  const { error } = await supabase
    .from("profiles")
    .update({ main_game: game, rank: defaultRank(game) })
    .eq("id", user.id);

  if (error) {
    throw new Error(`Couldn't switch to ${game}: ${error.message}`);
  }

  revalidatePath("/profile");
  revalidatePath("/create");
  redirect("/verify?from=switch");
}

"use server";

import { revalidatePath } from "next/cache";

import { requireProfile } from "@/lib/auth";
import { isGame, isRank } from "@/lib/ranks";
import { type ActionState, text } from "@/lib/action-state";

export async function submitVerification(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { supabase, user } = await requireProfile();

  const screenshotPath = text(formData, "screenshot_url");
  const claimedRank = text(formData, "claimed_rank");
  // The game comes from the form, not the profile: someone should be able to
  // prove their Tekken rank without first switching their profile to Tekken.
  const game = text(formData, "game");

  if (!isGame(game)) {
    return { error: "Pick which game you're verifying." };
  }
  if (!screenshotPath) {
    return { error: "Upload a screenshot of your rank screen first." };
  }
  if (!isRank(game, claimedRank)) {
    return { error: `Pick the ${game} rank shown in the screenshot.` };
  }

  // challenge_code is stamped on by a database trigger, not trusted from here.
  const { error } = await supabase.from("rank_verifications").insert({
    user_id: user.id,
    game,
    screenshot_url: screenshotPath,
    claimed_rank: claimedRank,
    screenshot_hash: text(formData, "screenshot_hash"),
  });

  if (error) {
    // Guarded by a partial unique index on (user_id, game) where pending.
    if (error.code === "23505") {
      return {
        error: `You already have a ${game} submission waiting for review.`,
      };
    }
    return { error: error.message };
  }

  revalidatePath("/verify");
  revalidatePath("/profile");
  revalidatePath("/create");

  return {
    ok: true,
    message: `${game} screenshot submitted. We'll review it shortly.`,
  };
}

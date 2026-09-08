"use server";

import { revalidatePath } from "next/cache";

import { requireProfile } from "@/lib/auth";
import { isGame, isRank } from "@/lib/ranks";
import { needsChallengeShot } from "@/lib/challenge";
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

  // Valorant keeps the rank and the challenge on different screens, so its
  // submission is two shots. Without the second one there is nothing proving
  // liveness, which is the only thing separating this from an honour system.
  const challengeShot = text(formData, "challenge_screenshot_url");
  if (needsChallengeShot(game) && !challengeShot) {
    return { error: "Upload the crosshair screen showing your code as well." };
  }

  // challenge_code is stamped on by a database trigger, not trusted from here.
  const { error } = await supabase.from("rank_verifications").insert({
    user_id: user.id,
    game,
    screenshot_url: screenshotPath,
    claimed_rank: claimedRank,
    screenshot_hash: text(formData, "screenshot_hash"),
    challenge_screenshot_url: challengeShot || null,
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

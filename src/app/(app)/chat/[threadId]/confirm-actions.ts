"use server";

import { revalidatePath } from "next/cache";

import { requireProfile } from "@/lib/auth";
import { isGame } from "@/lib/ranks";
import { type ActionState, text } from "@/lib/action-state";

/**
 * Record what somebody thought of a squadmate's level.
 *
 * Every guard that matters lives in RLS — you must share the thread, they must
 * be in it, neither of you blocked, and your own rank must be confirmed. This
 * only turns the failures into readable sentences.
 */
export async function confirmMatch(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { supabase, user } = await requireProfile();

  const threadId = text(formData, "thread_id");
  const ratedId = text(formData, "rated_id");
  const game = text(formData, "game");
  const verdict = text(formData, "verdict");

  if (!threadId || !ratedId) return { error: "Nobody selected." };
  if (!isGame(game)) return { error: "Unknown game." };
  if (verdict !== "matched" && verdict !== "below") {
    return { error: "Pick an answer." };
  }

  const { error } = await supabase.from("match_confirmations").insert({
    thread_id: threadId,
    rater_id: user.id,
    rated_id: ratedId,
    game,
    verdict,
  });

  if (error) {
    if (error.code === "23505") {
      return { error: "You've already answered for this squad." };
    }
    // RLS refuses unverified raters, which is deliberate.
    if (error.code === "42501") {
      return {
        error:
          "Verify your own rank first — that's what makes an answer count.",
      };
    }
    return { error: error.message };
  }

  revalidatePath(`/chat/${threadId}`);

  return {
    ok: true,
    message: "Thanks — that only goes to review, never to them.",
  };
}

"use server";

import { revalidatePath } from "next/cache";

import { requireProfile } from "@/lib/auth";
import { text } from "@/lib/action-state";
import { isRequestableGame } from "@/lib/game-requests";

/**
 * Vote for the next game, or take the vote back.
 *
 * One row per player per game, so a second press is a withdrawal rather than
 * a second vote — the tally has to mean "how many people", not "how many
 * clicks", or it is worthless for the decision it exists to inform.
 */
export async function toggleGameRequest(formData: FormData) {
  const { supabase, user } = await requireProfile();

  const game = text(formData, "game");
  if (!game || !isRequestableGame(game)) return;

  if (text(formData, "voted") === "1") {
    const { error } = await supabase
      .from("game_requests")
      .delete()
      .eq("user_id", user.id)
      .eq("game", game);

    if (error) throw new Error(`Couldn't remove your vote: ${error.message}`);
  } else {
    const { error } = await supabase
      .from("game_requests")
      .insert({ user_id: user.id, game });

    // Already voted is the state they asked for, so treat it as success.
    if (error && error.code !== "23505") {
      throw new Error(`Couldn't record your vote: ${error.message}`);
    }
  }

  revalidatePath("/browse");
}

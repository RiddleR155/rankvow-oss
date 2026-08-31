"use server";

import { revalidatePath } from "next/cache";

import { requireAdmin } from "@/lib/auth";
import { text } from "@/lib/action-state";

/**
 * Withdraw a credential after review.
 *
 * Never automatic: three friends could otherwise collude to strip a rival's
 * seal. Crossing the threshold only raises somebody here; a person decides.
 */
export async function revokeCredential(formData: FormData) {
  const { supabase } = await requireAdmin();

  const userId = text(formData, "user_id");
  const game = text(formData, "game");
  if (!userId || !game) return;

  const { error } = await supabase.rpc("revoke_credential", {
    p_user_id: userId,
    p_game: game,
    p_note: text(formData, "note") ?? undefined,
  });

  if (error) throw new Error(`Couldn't withdraw it: ${error.message}`);

  revalidatePath("/admin/standing");
  revalidatePath("/browse");
}

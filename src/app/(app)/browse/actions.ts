"use server";

import { revalidatePath } from "next/cache";

import { requireProfile } from "@/lib/auth";
import { text } from "@/lib/action-state";

export async function requestToJoin(formData: FormData) {
  const { supabase, user } = await requireProfile();

  const postId = text(formData, "post_id");
  if (!postId) return;

  const { error } = await supabase.from("lfg_responses").insert({
    lfg_post_id: postId,
    responder_id: user.id,
  });

  // A duplicate means the request is already in — revalidating shows that.
  if (error && error.code !== "23505") {
    throw new Error(`Couldn't send that request: ${error.message}`);
  }

  revalidatePath("/browse");
  revalidatePath("/requests");
}

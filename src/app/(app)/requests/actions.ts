"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

import { requireProfile } from "@/lib/auth";
import { text } from "@/lib/action-state";

export async function acceptRequest(formData: FormData) {
  const { supabase } = await requireProfile();

  const id = text(formData, "response_id");
  if (!id) return;

  const { data: threadId, error } = await supabase.rpc("accept_lfg_response", {
    p_response_id: id,
  });

  if (error) {
    throw new Error(`Couldn't accept that request: ${error.message}`);
  }

  revalidatePath("/requests");
  revalidatePath("/browse");
  revalidatePath("/chat");

  // Accepting is the moment the loop pays off — land them in the thread.
  if (threadId) redirect(`/chat/${threadId}`);
}

export async function declineRequest(formData: FormData) {
  const { supabase } = await requireProfile();

  const id = text(formData, "response_id");
  if (!id) return;

  const { error } = await supabase.rpc("decline_lfg_response", {
    p_response_id: id,
  });

  if (error) {
    throw new Error(`Couldn't decline that request: ${error.message}`);
  }

  revalidatePath("/requests");
}

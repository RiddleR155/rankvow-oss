"use server";

import { revalidatePath } from "next/cache";

import { requireProfile } from "@/lib/auth";
import { text } from "@/lib/action-state";

export async function joinNight(formData: FormData) {
  const { supabase, user } = await requireProfile();

  const nightId = text(formData, "night_id");
  if (!nightId) return;

  const { error } = await supabase
    .from("squad_night_rsvps")
    .insert({ night_id: nightId, user_id: user.id });

  // Already going is the state they asked for, so treat it as success.
  if (error && error.code !== "23505") {
    throw new Error(`Couldn't add you: ${error.message}`);
  }

  revalidatePath("/browse");
}

export async function leaveNight(formData: FormData) {
  const { supabase, user } = await requireProfile();

  const nightId = text(formData, "night_id");
  if (!nightId) return;

  const { error } = await supabase
    .from("squad_night_rsvps")
    .delete()
    .eq("night_id", nightId)
    .eq("user_id", user.id);

  if (error) throw new Error(`Couldn't remove you: ${error.message}`);

  revalidatePath("/browse");
}

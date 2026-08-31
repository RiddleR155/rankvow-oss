"use server";

import { revalidatePath } from "next/cache";

import { requireAdmin } from "@/lib/auth";
import { isGame } from "@/lib/ranks";
import { type ActionState, text } from "@/lib/action-state";

/**
 * Schedule a night.
 *
 * The form takes a local wall-clock time, which is read as Lahore time because
 * that is where every player is. Storing it as an absolute instant keeps it
 * correct for anybody travelling.
 */
export async function createNight(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { supabase, user } = await requireAdmin();

  const game = text(formData, "game");
  const title = text(formData, "title");
  const startsLocal = text(formData, "starts_at");
  const hours = Number(text(formData, "hours") ?? "3");

  if (!isGame(game)) return { error: "Pick a game." };
  if (!title || title.length < 3) return { error: "Give it a name." };
  if (!startsLocal) return { error: "Pick a start time." };
  if (!Number.isFinite(hours) || hours < 1 || hours > 12) {
    return { error: "Length has to be between 1 and 12 hours." };
  }

  // `datetime-local` has no zone. Pin it to Lahore (UTC+5) rather than the
  // server's clock, which would otherwise be UTC on Vercel.
  const startsAt = new Date(`${startsLocal}:00+05:00`);
  if (Number.isNaN(startsAt.getTime())) {
    return { error: "That start time didn't parse." };
  }

  const endsAt = new Date(startsAt.getTime() + hours * 3_600_000);

  const { error } = await supabase.from("squad_nights").insert({
    game,
    title,
    city: text(formData, "city") ?? "Lahore",
    note: text(formData, "note"),
    starts_at: startsAt.toISOString(),
    ends_at: endsAt.toISOString(),
    created_by: user.id,
  });

  if (error) return { error: error.message };

  revalidatePath("/admin/nights");
  revalidatePath("/browse");

  return { ok: true, message: `${title} scheduled.` };
}

export async function deleteNight(formData: FormData) {
  const { supabase } = await requireAdmin();

  const id = text(formData, "night_id");
  if (!id) return;

  const { error } = await supabase.from("squad_nights").delete().eq("id", id);
  if (error) throw new Error(`Couldn't remove it: ${error.message}`);

  revalidatePath("/admin/nights");
  revalidatePath("/browse");
}

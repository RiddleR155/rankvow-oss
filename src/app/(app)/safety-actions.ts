"use server";

import { revalidatePath } from "next/cache";

import { requireProfile } from "@/lib/auth";
import { isReportReason } from "@/lib/safety";
import { type ActionState, text } from "@/lib/action-state";

/**
 * Blocking is symmetric in effect and takes hold immediately: RLS stops the
 * other person's listings being visible, stops join requests in either
 * direction, and stops new messages in any shared thread.
 */
export async function blockPlayer(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { supabase, user } = await requireProfile();

  const target = text(formData, "user_id");
  if (!target) return { error: "Nobody selected." };
  if (target === user.id) return { error: "You can't block yourself." };

  const { error } = await supabase
    .from("blocks")
    .insert({ blocker_id: user.id, blocked_id: target });

  // Already blocked is the state they asked for, so treat it as success.
  if (error && error.code !== "23505") {
    return { error: error.message };
  }

  revalidatePath("/browse");
  revalidatePath("/requests");
  revalidatePath("/chat");

  return { ok: true, message: "Blocked. They can no longer reach you." };
}

export async function unblockPlayer(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { supabase, user } = await requireProfile();

  const target = text(formData, "user_id");
  if (!target) return { error: "Nobody selected." };

  const { error } = await supabase
    .from("blocks")
    .delete()
    .eq("blocker_id", user.id)
    .eq("blocked_id", target);

  if (error) return { error: error.message };

  revalidatePath("/browse");
  revalidatePath("/requests");
  revalidatePath("/chat");

  return { ok: true, message: "Unblocked." };
}

export async function reportPlayer(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { supabase, user } = await requireProfile();

  const target = text(formData, "user_id");
  const reason = text(formData, "reason");
  const detail = text(formData, "detail");

  if (!target) return { error: "Nobody selected." };
  if (target === user.id) return { error: "You can't report yourself." };
  if (!isReportReason(reason)) return { error: "Pick a reason." };

  const { error } = await supabase.from("reports").insert({
    reporter_id: user.id,
    reported_id: target,
    reason,
    detail,
    context: text(formData, "context"),
  });

  if (error) {
    // One open report per pair — guarded by a partial unique index.
    if (error.code === "23505") {
      return {
        error: "You already have a report open about this player.",
      };
    }
    return { error: error.message };
  }

  return {
    ok: true,
    message: "Reported. We'll look at it — thanks for flagging it.",
  };
}

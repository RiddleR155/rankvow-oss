"use server";

import { revalidatePath } from "next/cache";

import { requireAdmin } from "@/lib/auth";
import { text } from "@/lib/action-state";

async function review(formData: FormData, approve: boolean) {
  const { supabase } = await requireAdmin();

  const id = text(formData, "verification_id");
  if (!id) return;

  const { error } = await supabase.rpc("review_verification", {
    p_verification_id: id,
    p_approve: approve,
    p_note: text(formData, "note") ?? undefined,
  });

  if (error) {
    throw new Error(`Review failed: ${error.message}`);
  }

  revalidatePath("/admin");
  revalidatePath("/browse");
}

export async function approveVerification(formData: FormData) {
  await review(formData, true);
}

export async function rejectVerification(formData: FormData) {
  await review(formData, false);
}

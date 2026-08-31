"use server";

import { revalidatePath } from "next/cache";

import { requireAdmin } from "@/lib/auth";
import { text } from "@/lib/action-state";
import type { ReportStatus } from "@/lib/database.types";

async function review(formData: FormData, status: ReportStatus) {
  const { supabase } = await requireAdmin();

  const id = text(formData, "report_id");
  if (!id) return;

  const { error } = await supabase.rpc("review_report", {
    p_report_id: id,
    p_status: status,
    p_note: text(formData, "note") ?? undefined,
  });

  if (error) {
    throw new Error(`Couldn't close that report: ${error.message}`);
  }

  revalidatePath("/admin/reports");
  revalidatePath("/admin");
}

export async function actionReport(formData: FormData) {
  await review(formData, "actioned");
}

export async function dismissReport(formData: FormData) {
  await review(formData, "dismissed");
}

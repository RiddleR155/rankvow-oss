import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/lib/database.types";

export type Verdict = "matched" | "below";

/** A thread is only worth asking about once there has been time to play. */
export const ASK_AFTER_MS = 60 * 60 * 1000;

export function readyToConfirm(threadCreatedAt: string): boolean {
  return Date.now() - new Date(threadCreatedAt).getTime() >= ASK_AFTER_MS;
}

/**
 * Which people in this thread the viewer has already answered about.
 *
 * RLS only returns the viewer's own rows, so this cannot be used to discover
 * what anybody else said.
 */
export async function getMyVerdicts(
  supabase: SupabaseClient<Database>,
  threadId: string,
  userId: string,
): Promise<Map<string, Verdict>> {
  const { data } = await supabase
    .from("match_confirmations")
    .select("rated_id, verdict")
    .eq("thread_id", threadId)
    .eq("rater_id", userId);

  const map = new Map<string, Verdict>();
  for (const row of data ?? []) {
    map.set(row.rated_id, row.verdict);
  }
  return map;
}

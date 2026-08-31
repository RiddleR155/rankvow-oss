import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/lib/database.types";

export const REPORT_REASONS = [
  { value: "harassment", label: "Harassment or abuse" },
  { value: "cheating", label: "Cheating in game" },
  { value: "fake_rank", label: "Faked or boosted rank" },
  { value: "spam", label: "Spam or advertising" },
  { value: "impersonation", label: "Pretending to be someone else" },
  { value: "other", label: "Something else" },
] as const;

export type ReportReason = (typeof REPORT_REASONS)[number]["value"];

export function isReportReason(value: string | null): value is ReportReason {
  return REPORT_REASONS.some((reason) => reason.value === value);
}

/**
 * Everyone the viewer has blocked, plus everyone who has blocked them.
 *
 * RLS already hides blocked players' listings and stops new messages, but
 * screens that read joined data — chat threads, request rows — still need the
 * set so a blocked person does not linger in a list.
 */
export async function getBlockedIds(
  supabase: SupabaseClient<Database>,
  userId: string,
): Promise<Set<string>> {
  const { data } = await supabase
    .from("blocks")
    .select("blocker_id, blocked_id")
    .or(`blocker_id.eq.${userId},blocked_id.eq.${userId}`);

  const ids = new Set<string>();
  for (const row of data ?? []) {
    ids.add(row.blocker_id === userId ? row.blocked_id : row.blocker_id);
  }
  return ids;
}

/** Is this one person blocked, in either direction? */
export async function isBlocked(
  supabase: SupabaseClient<Database>,
  userId: string,
  otherId: string,
): Promise<boolean> {
  const { data } = await supabase
    .from("blocks")
    .select("blocker_id")
    .or(
      `and(blocker_id.eq.${userId},blocked_id.eq.${otherId}),` +
        `and(blocker_id.eq.${otherId},blocked_id.eq.${userId})`,
    )
    .limit(1);

  return (data ?? []).length > 0;
}

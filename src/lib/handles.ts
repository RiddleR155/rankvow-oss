import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/lib/database.types";

export type Handles = {
  discord: string | null;
  steam: string | null;
  apex_ign: string | null;
  tekken_ign: string | null;
};

export const EMPTY_HANDLES: Handles = {
  discord: null,
  steam: null,
  apex_ign: null,
  tekken_ign: null,
};

/** Field metadata, so the edit form and the chat chips stay in step. */
export const HANDLE_FIELDS = [
  {
    key: "discord" as const,
    label: "Discord",
    placeholder: "username",
    share: "My Discord is",
  },
  {
    key: "steam" as const,
    label: "Steam",
    placeholder: "profile link or vanity name",
    share: "My Steam is",
  },
  {
    key: "apex_ign" as const,
    label: "Apex IGN",
    placeholder: "in-game name",
    share: "My Apex IGN is",
  },
  {
    key: "tekken_ign" as const,
    label: "Tekken IGN",
    placeholder: "in-game name",
    share: "My Tekken IGN is",
  },
];

export type HandleKey = (typeof HANDLE_FIELDS)[number]["key"];

/**
 * Read a player's handles.
 *
 * RLS decides whether anything comes back: your own always, somebody else's
 * only once you share a chat thread with them and neither has blocked the
 * other. A caller therefore does not need to check permission itself.
 */
export async function getHandles(
  supabase: SupabaseClient<Database>,
  userId: string,
): Promise<Handles> {
  const { data } = await supabase
    .from("player_handles")
    .select("discord, steam, apex_ign, tekken_ign")
    .eq("user_id", userId)
    .maybeSingle();

  return data ?? EMPTY_HANDLES;
}

export function hasAnyHandle(handles: Handles): boolean {
  return HANDLE_FIELDS.some((field) => Boolean(handles[field.key]));
}

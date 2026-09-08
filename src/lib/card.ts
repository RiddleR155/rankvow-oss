import { createClient as createBrowserlessClient } from "@supabase/supabase-js";

import type { Database } from "@/lib/database.types";
import { isSupabaseConfigured } from "@/lib/auth";

export type PublicCard = {
  username: string;
  avatarUrl: string | null;
  mainGame: string;
  memberSince: string;
  credentials: { game: string; rank: string; verifiedAt: string | null }[];
};

/**
 * Read a player's public credential card.
 *
 * Uses a plain anon client rather than the cookie-bound one: the card is meant
 * to open for somebody with no session, including the crawler that renders a
 * link preview in Discord or WhatsApp.
 *
 * Returns null for anybody who has never been verified — there is no card to
 * show, and publishing an empty one would be exposure without benefit.
 */
export async function getPublicCard(
  username: string,
): Promise<PublicCard | null> {
  if (!isSupabaseConfigured()) return null;

  const supabase = createBrowserlessClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { persistSession: false } },
  );

  const { data, error } = await supabase.rpc("public_card", {
    p_username: username,
  });

  const rows = (data ?? []) as unknown as {
    username: string;
    avatar_url: string | null;
    main_game: string;
    member_since: string;
    game: string;
    rank: string;
    verified_at: string | null;
  }[];

  if (error || rows.length === 0) return null;

  return {
    username: rows[0].username,
    avatarUrl: rows[0].avatar_url,
    mainGame: rows[0].main_game,
    memberSince: rows[0].member_since,
    credentials: rows.map((row) => ({
      game: row.game,
      rank: row.rank,
      verifiedAt: row.verified_at,
    })),
  };
}

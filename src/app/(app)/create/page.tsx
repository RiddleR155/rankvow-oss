import type { Metadata } from "next";

import { requireProfile } from "@/lib/auth";
import { ScreenHeader } from "@/components/ui/Record";
import { CreateLfgForm } from "./CreateLfgForm";

export const metadata: Metadata = { title: "Post a listing" };

export default async function CreatePage() {
  const { supabase, user, profile } = await requireProfile();

  // Posting requires a submitted verification for the same game — not an
  // approved one. Enforced in RLS too; this is so the gate is explained
  // rather than thrown.
  const { data: verifications } = await supabase
    .from("rank_verifications")
    .select("game")
    .eq("user_id", user.id);

  const verifiedGames = Array.from(
    new Set((verifications ?? []).map((row) => row.game)),
  );

  return (
    <div>
      <ScreenHeader
        kicker="New record"
        title="Post a listing"
        subtitle="Say who you're looking for and when. Keep it specific — vague posts get ignored."
      />

      <CreateLfgForm
        myGame={profile.main_game}
        myRank={profile.rank}
        verifiedGames={verifiedGames}
        me={{
          username: profile.username,
          avatarUrl: profile.avatar_url,
          verified: profile.is_verified,
          city: profile.city,
        }}
      />
    </div>
  );
}

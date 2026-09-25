import { requireProfile } from "@/lib/auth";
import { BottomNav, SideNav } from "@/components/nav/AppNav";
import { VerifyNudge } from "@/components/VerifyNudge";
import { Backdrop } from "@/components/ui/Backdrop";
import { PresenceProvider } from "@/components/presence/PresenceProvider";
import { getBlockedIds } from "@/lib/safety";

/**
 * Everything behind the nav is per-user. Pinned dynamic so a build without
 * Supabase credentials can never prerender a signed-in shell by accident.
 */
export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const { supabase, user, profile } = await requireProfile();

  // RLS narrows lfg_responses to rows the user is party to, so "pending and
  // not mine" is exactly the requests waiting on their own listings.
  const { count } = await supabase
    .from("lfg_responses")
    .select("id", { count: "exact", head: true })
    .eq("status", "pending")
    .neq("responder_id", user.id);

  const { data: approvedRank } = await supabase
    .from("rank_verifications")
    .select("claimed_rank")
    .eq("user_id", user.id)
    .eq("game", profile.main_game)
    .eq("status", "approved")
    .order("reviewed_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  const currentRankVerified = Boolean(
    profile.is_verified &&
      profile.rank &&
      approvedRank?.claimed_rank === profile.rank,
  );

  const { data: latestVerification } = await supabase
    .from("rank_verifications")
    .select("status")
    .eq("user_id", user.id)
    .eq("game", profile.main_game)
    .order("submitted_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  const blocked = await getBlockedIds(supabase, user.id);

  return (
    /*
     * The shell itself is full-bleed: the nav rail sits against the left edge
     * like a real sidebar, and the content column takes everything left over.
     * Centring the whole shell used to leave a dead gutter beside the rail.
     */
    <PresenceProvider
      blockedIds={[...blocked]}
      me={{
        id: user.id,
        username: profile.username,
        avatarUrl: profile.avatar_url,
        rank: profile.rank,
        game: profile.main_game,
        verified: currentRankVerified,
      }}
    >
      <div className="flex w-full">
        <Backdrop />

        <SideNav
          pendingRequests={count ?? 0}
          isAdmin={profile.is_admin}
          isVerified={currentRankVerified}
        />

        <main className="min-w-0 flex-1 px-4 pt-6 pb-28 md:px-10 md:pt-10 md:pb-16">
          <div className="mx-auto w-full max-w-7xl">
            <VerifyNudge
              isVerified={currentRankVerified}
              verificationStatus={latestVerification?.status ?? null}
            />
            {children}
          </div>
        </main>

        <BottomNav
          pendingRequests={count ?? 0}
          isAdmin={profile.is_admin}
          isVerified={currentRankVerified}
        />
      </div>
    </PresenceProvider>
  );
}

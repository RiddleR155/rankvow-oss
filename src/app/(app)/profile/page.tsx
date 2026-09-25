import type { Metadata } from "next";

import { requireProfile } from "@/lib/auth";
import { getCredentials } from "@/lib/credentials";
import { signOut } from "@/app/(auth)/actions";
import { ProfileView } from "@/components/ProfileView";
import { Credentials } from "@/components/Credentials";
import { Record, ScreenHeader, Spec } from "@/components/ui/Record";
import { ButtonLink } from "@/components/ui/Button";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { GameGlyph } from "@/components/GameMark";
import { ShareCard } from "@/components/ShareCard";

export const metadata: Metadata = { title: "Your profile" };

export default async function ProfilePage() {
  const { supabase, user, profile } = await requireProfile();
  const credentials = await getCredentials(supabase, user.id);
  const approvedCurrentRank =
    credentials.find((item) => item.game === profile.main_game)?.rank ?? null;
  const currentRankVerified = Boolean(
    profile.is_verified &&
      profile.rank &&
      approvedCurrentRank === profile.rank,
  );

  return (
    <div>
      <ScreenHeader
        kicker="Your record"
        title="Your profile"
        action={
          <ButtonLink href="/profile/edit" variant="secondary" size="sm">
            Edit
          </ButtonLink>
        }
      />

      {/*
       * Two columns once there is room: the record sheet itself on the left,
       * and everything about it — credentials, account state — in a rail
       * beside it rather than stacked underneath in a narrow strip.
       */}
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <ProfileView
          profile={profile}
          approvedCurrentRank={approvedCurrentRank}
        />

        <div className="space-y-5">
          <Record
            className="p-5 pl-6"
            spineColor={credentials.length > 0 ? "var(--color-seal)" : "var(--color-accent)"}
          >
            {credentials.length > 0 ? (
              <Credentials
                credentials={credentials}
                currentGame={profile.main_game}
                currentRank={profile.rank}
              />
            ) : (
              <>
                <div className="flex items-center gap-3">
                  <GameGlyph game={profile.main_game} size={26} className="text-accent" />
                  <p className="font-display text-lead font-bold text-paper">
                    Nothing verified yet
                  </p>
                </div>
                <p className="mt-2 text-body text-muted">
                  Submit your rank evidence for human review. Valorant asks for
                  two screenshots; an approved rank earns the gold seal.
                </p>
              </>
            )}

            <div className="mt-5">
              <ButtonLink href="/verify" size="sm">
                {currentRankVerified
                  ? "Verify another game"
                  : "Verify current rank"}
              </ButtonLink>
            </div>
          </Record>

          {/* Only verified players have a card worth sharing. */}
          {credentials.length > 0 && profile.username && (
            <Record className="p-5 pl-6" spineColor="var(--color-accent)">
              <ShareCard username={profile.username} />
            </Record>
          )}

          <Record className="p-5 pl-6">
            <p className="font-mono text-micro tracking-[0.28em] text-faint uppercase">
              Account
            </p>
            <div className="mt-4 space-y-1.5">
              <Spec label="Member since">
                {new Date(profile.created_at).getFullYear()}
              </Spec>
              <Spec label="Platform">{profile.platform ?? "—"}</Spec>
              <Spec label="Playing">{profile.main_game}</Spec>
            </div>

            <form action={signOut} className="mt-5">
              <SubmitButton
                variant="ghost"
                size="sm"
                pendingLabel="Logging out"
              >
                Log out
              </SubmitButton>
            </form>
          </Record>
        </div>
      </div>
    </div>
  );
}

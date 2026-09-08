import type { Metadata } from "next";

import { requireProfile } from "@/lib/auth";
import { getCredentials } from "@/lib/credentials";
import { signOut } from "@/app/(auth)/actions";
import { ProfileView } from "@/components/ProfileView";
import { Credentials } from "@/components/Credentials";
import { Record, ScreenHeader, Spec } from "@/components/ui/Record";
import { ButtonLink } from "@/components/ui/Button";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { VerifiedSeal } from "@/components/ui/VerifiedSeal";
import { ShareCard } from "@/components/ShareCard";

export const metadata: Metadata = { title: "Your profile" };

export default async function ProfilePage() {
  const { supabase, user, profile } = await requireProfile();
  const credentials = await getCredentials(supabase, user.id);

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
        <ProfileView profile={profile} />

        <div className="space-y-5">
          <Record className="p-5 pl-6" spineColor="var(--color-seal)">
            {credentials.length > 0 ? (
              <Credentials
                credentials={credentials}
                currentGame={profile.main_game}
              />
            ) : (
              <>
                <div className="flex items-center gap-3">
                  <VerifiedSeal size={26} />
                  <p className="font-display text-lead font-bold text-paper">
                    Nothing verified yet
                  </p>
                </div>
                <p className="mt-2 text-body text-muted">
                  One screenshot of your rank screen and a person checks it. It
                  is the only thing that separates your profile from a claim.
                </p>
              </>
            )}

            <div className="mt-5">
              <ButtonLink href="/verify" size="sm">
                {credentials.length > 0
                  ? "Verify another game"
                  : "Verify your rank"}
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

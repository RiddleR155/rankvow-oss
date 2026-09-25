import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { requireProfile } from "@/lib/auth";
import { getCredentials } from "@/lib/credentials";
import { isBlocked } from "@/lib/safety";
import { SafetyMenu } from "@/components/SafetyMenu";
import type { ProfileRow } from "@/lib/database.types";
import { ProfileView } from "@/components/ProfileView";
import { Record, ScreenHeader } from "@/components/ui/Record";
import { Credentials } from "@/components/Credentials";
import { ButtonLink } from "@/components/ui/Button";

export async function generateMetadata({
  params,
}: PageProps<"/u/[username]">): Promise<Metadata> {
  const { username } = await params;
  return { title: username };
}

export default async function PublicProfilePage({
  params,
}: PageProps<"/u/[username]">) {
  const { username } = await params;
  const { supabase, user } = await requireProfile();

  const { data } = await supabase
    .from("profiles")
    .select("*")
    .ilike("username", username)
    .maybeSingle();

  if (!data) notFound();

  const profile = data as ProfileRow;
  const isSelf = profile.id === user.id;
  const credentials = await getCredentials(supabase, profile.id);
  const blocked = isSelf
    ? false
    : await isBlocked(supabase, user.id, profile.id);

  return (
    <div>
      <ScreenHeader
        title={isSelf ? "Your profile" : `@${profile.username}`}
        action={
          isSelf ? (
            <ButtonLink href="/profile/edit" variant="secondary" size="sm">
              Edit
            </ButtonLink>
          ) : undefined
        }
      />
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <ProfileView
          profile={profile}
          approvedCurrentRank={
            credentials.find((item) => item.game === profile.main_game)?.rank ?? null
          }
        />
        <div className="space-y-5">
          {credentials.length > 0 && (
            <Record className="p-5 pl-6" spineColor="var(--color-seal)">
              <Credentials
                credentials={credentials}
                currentGame={profile.main_game}
                currentRank={profile.rank}
              />
            </Record>
          )}

          {!isSelf && (
            <Record className="p-5 pl-6">
              <p className="font-mono text-micro tracking-[0.28em] text-faint uppercase">
                Safety
              </p>
              <SafetyMenu
                userId={profile.id}
                username={profile.username}
                context="profile"
                isBlocked={blocked}
              />
            </Record>
          )}
        </div>
      </div>
    </div>
  );
}

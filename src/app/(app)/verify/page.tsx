import type { Metadata } from "next";
import Link from "next/link";

import { requireProfile } from "@/lib/auth";
import { getCredentials } from "@/lib/credentials";
import { isGame } from "@/lib/ranks";
import { SCREENSHOTS_BUCKET } from "@/lib/constants";
import type { RankVerificationRow } from "@/lib/database.types";
import { Record, ScreenHeader } from "@/components/ui/Record";
import { GameGlyph } from "@/components/GameMark";
import { Credentials } from "@/components/Credentials";
import { ButtonLink } from "@/components/ui/Button";
import { timeAgo } from "@/lib/time";
import { VerifyForm } from "./VerifyForm";

export const metadata: Metadata = { title: "Verify rank" };

export default async function VerifyPage({
  searchParams,
}: PageProps<"/verify">) {
  const { supabase, user, profile } = await requireProfile();
  const { from, game: requestedGame } = await searchParams;
  const initialGame =
    typeof requestedGame === "string" && isGame(requestedGame)
      ? requestedGame
      : profile.main_game;

  // Verification is per game, so the whole page reads per game.
  const { data } = await supabase
    .from("rank_verifications")
    .select("*")
    .eq("user_id", user.id)
    .order("submitted_at", { ascending: false });

  const submissions = (data ?? []) as RankVerificationRow[];
  const credentials = await getCredentials(supabase, user.id);

  const pending = submissions.filter((row) => row.status === "pending");
  const pendingGames = pending.map((row) => row.game);

  // Most recent rejection per game, unless something newer superseded it.
  const rejected = submissions.filter(
    (row) =>
      row.status === "rejected" &&
      !submissions.some(
        (other) =>
          other.game === row.game &&
          other.submitted_at > row.submitted_at &&
          other.status !== "rejected",
      ),
  );

  const signedShots = await Promise.all(
    pending.map(async (row) => {
      const { data: signed } = await supabase.storage
        .from(SCREENSHOTS_BUCKET)
        .createSignedUrl(row.screenshot_url, 600);
      return { row, url: signed?.signedUrl ?? null };
    }),
  );

  return (
    <div>
      <ScreenHeader
        kicker="Trust"
        title="Verify your rank"
        subtitle="A person checks your screenshot against the rank you claim. That check is the whole point of Rankvow."
      />

      {from === "switch" && (
        <Record className="mb-5 p-4 pl-5">
          <p className="font-display text-lead font-bold text-paper">
            Profile switched to {profile.main_game}
          </p>
          <p className="mt-1.5 text-body text-muted">
            Pick your real {profile.main_game} rank below and send a screenshot.
          </p>
        </Record>
      )}

      {/* Form on the left, everything about your standing in a rail beside it. */}
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <div>
          <VerifyForm
            key={initialGame}
            currentGame={profile.main_game}
            currentRank={profile.rank}
            initialGame={initialGame}
            pendingGames={pendingGames}
          />

          {from === "onboarding" && pending.length === 0 && (
            <p className="mt-6 font-mono text-micro tracking-wide text-faint uppercase">
              <Link href="/browse" className="text-accent-lite hover:underline">
                Skip for now
              </Link>{" "}
              — unverified profiles get fewer invites
            </p>
          )}
        </div>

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

          {signedShots.map(({ row, url }) => (
            <Record
              key={row.id}
              className="p-4 pl-5"
              spineColor="var(--color-accent)"
            >
              <div className="flex items-center gap-3">
                <GameGlyph game={row.game} size={22} className="text-accent" />
                <div>
                  <p className="font-display text-lead font-bold text-paper">
                    {row.game} — in review
                  </p>
                  <p className="mt-0.5 font-mono text-micro tracking-wide text-faint uppercase">
                    You claimed {row.claimed_rank} ·{" "}
                    <span suppressHydrationWarning>
                      {timeAgo(row.submitted_at)}
                    </span>
                  </p>
                </div>
              </div>
              {url && (
                <div className="mt-4 border border-line">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={url}
                    alt={`Your ${row.game} screenshot`}
                    className="w-full"
                  />
                </div>
              )}
            </Record>
          ))}

          {rejected.map((row) => (
            <Record
              key={row.id}
              className="p-4 pl-5"
              spineColor="var(--color-danger)"
            >
              <p className="font-display text-lead font-bold text-paper">
                {row.game} — rejected
              </p>
              <p className="mt-1.5 text-body text-muted">
                {row.review_note ??
                  "We couldn't read the rank in that screenshot. Try a full-screen capture of your ranked card."}
              </p>
            </Record>
          ))}

          {pending.length > 0 && (
            <ButtonLink href="/browse" variant="secondary" size="sm">
              Browse while you wait
            </ButtonLink>
          )}
        </div>
      </div>
    </div>
  );
}

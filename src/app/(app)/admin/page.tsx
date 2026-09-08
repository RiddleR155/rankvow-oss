import type { Metadata } from "next";
import Link from "next/link";

import { requireAdmin } from "@/lib/auth";
import { SCREENSHOTS_BUCKET } from "@/lib/constants";
import { BlankRecord, Record, ScreenHeader } from "@/components/ui/Record";
import { Avatar } from "@/components/Avatar";
import { GameChip } from "@/components/GameMark";
import { Input } from "@/components/ui/Field";
import { challengeSummary } from "@/lib/challenge";
import { Slab, Spec } from "@/components/ui/Record";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { approveVerification, rejectVerification } from "./actions";

export const metadata: Metadata = { title: "Verification queue" };

/** Reviewer tool, deliberately plain: screenshot, claim, two buttons. */
export default async function AdminPage() {
  const { supabase } = await requireAdmin();

  const { data: pending } = await supabase
    .from("rank_verifications")
    .select(
      "*, profile:profiles!rank_verifications_user_id_fkey(username, rank, avatar_url)",
    )
    .eq("status", "pending")
    .order("submitted_at", { ascending: true });

  const rows = pending ?? [];

  const { count: openReports } = await supabase
    .from("reports")
    .select("id", { count: "exact", head: true })
    .eq("status", "open");

  const withUrls = await Promise.all(
    rows.map(async (row) => {
      const [{ data }, challenge, { data: dupes }] = await Promise.all([
        supabase.storage
          .from(SCREENSHOTS_BUCKET)
          .createSignedUrl(row.screenshot_url, 600),
        // Valorant sends a second shot for the challenge code.
        row.challenge_screenshot_url
          ? supabase.storage
              .from(SCREENSHOTS_BUCKET)
              .createSignedUrl(row.challenge_screenshot_url, 600)
          : Promise.resolve({ data: null }),
        // Has this exact picture already been used on another account?
        supabase.rpc("screenshot_duplicates", { p_verification_id: row.id }),
      ]);
      return {
        row,
        url: data?.signedUrl ?? null,
        challengeUrl: challenge.data?.signedUrl ?? null,
        duplicates: (dupes ?? []) as {
          other_user: string;
          other_username: string | null;
          submitted_at: string;
        }[],
      };
    }),
  );

  return (
    <div>
      <ScreenHeader
        kicker="Admin"
        title="Verification queue"
        subtitle={`${rows.length} waiting for review`}
      />

      <p className="mb-6 font-mono text-micro tracking-wide text-faint uppercase">
        <Link
          href="/admin/reports"
          className="text-accent-lite hover:underline"
        >
          Reports
        </Link>{" "}
        · {openReports ?? 0} open ·{" "}
        <Link href="/admin/nights" className="text-accent-lite hover:underline">
          Squad nights
        </Link>{" "}
        ·{" "}
        <Link
          href="/admin/standing"
          className="text-accent-lite hover:underline"
        >
          Disputed
        </Link>
      </p>

      {withUrls.length === 0 ? (
        <BlankRecord
          title="Queue is clear"
          body="Nothing is waiting for review right now."
        />
      ) : (
        <ul className="grid gap-4 xl:grid-cols-2">
          {withUrls.map(({ row, url, challengeUrl, duplicates }, index) => {
            const profile = row.profile as {
              username: string | null;
              rank: string | null;
              avatar_url: string | null;
            } | null;

            return (
              <li key={row.id}>
                <Record hover deal={index * 80} className="p-4 pl-5">
                  <div className="flex items-center gap-3">
                    <Avatar
                      url={profile?.avatar_url}
                      username={profile?.username}
                      size={36}
                    />
                    <div className="min-w-0">
                      <p className="font-display text-body font-medium text-paper">
                        {profile?.username ?? "unknown"}
                      </p>
                      <p className="text-caption text-muted">
                        Profile shows {profile?.rank ?? "—"} · claims{" "}
                        <span className="text-paper">{row.claimed_rank}</span>
                      </p>
                    </div>
                    <div className="ml-auto shrink-0">
                      <GameChip game={row.game} />
                    </div>
                  </div>

                  <Slab className="mt-4 space-y-1.5">
                    <Spec label="Claims">{row.claimed_rank}</Spec>
                    <Spec label="Must show">
                      {challengeSummary(row.game, row.challenge_code)}
                    </Spec>
                  </Slab>

                  {!row.challenge_code && (
                    <p className="mt-3 border border-danger/50 border-l-2 border-l-danger bg-danger/10 px-3 py-2 font-mono text-micro text-danger">
                      No live challenge when this was sent — treat with caution.
                    </p>
                  )}

                  {duplicates.length > 0 && (
                    <div className="mt-3 border border-danger/50 border-l-2 border-l-danger bg-danger/10 px-3 py-2">
                      <p className="font-mono text-micro font-bold tracking-wide text-danger uppercase">
                        Duplicate image
                      </p>
                      <p className="mt-1 font-mono text-micro text-danger">
                        Same screenshot already sent by{" "}
                        {duplicates
                          .map((d) => d.other_username ?? "unknown")
                          .join(", ")}
                      </p>
                    </div>
                  )}

                  {url ? (
                    <div className="mt-3 grid gap-3 sm:grid-cols-2">
                      <figure className="overflow-hidden rounded-lg border border-line">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={url}
                          alt="Submitted rank screenshot"
                          className="w-full"
                        />
                        <figcaption className="border-t border-line px-2.5 py-1.5 font-mono text-micro tracking-wide text-faint uppercase">
                          Rank
                        </figcaption>
                      </figure>
                      {challengeUrl && (
                        <figure className="overflow-hidden rounded-lg border border-line">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={challengeUrl}
                            alt="Submitted challenge screenshot"
                            className="w-full"
                          />
                          <figcaption className="border-t border-line px-2.5 py-1.5 font-mono text-micro tracking-wide text-faint uppercase">
                            Challenge ·{" "}
                            {challengeSummary(row.game, row.challenge_code)}
                          </figcaption>
                        </figure>
                      )}
                    </div>
                  ) : (
                    <p className="mt-3 text-caption text-danger">
                      Screenshot missing from storage ({row.screenshot_url}).
                    </p>
                  )}

                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    <form action={approveVerification}>
                      <input
                        type="hidden"
                        name="verification_id"
                        value={row.id}
                      />
                      <SubmitButton size="sm" pendingLabel="Approving…">
                        Approve {row.claimed_rank}
                      </SubmitButton>
                    </form>

                    <form
                      action={rejectVerification}
                      className="flex flex-1 flex-wrap items-center gap-2"
                    >
                      <input
                        type="hidden"
                        name="verification_id"
                        value={row.id}
                      />
                      <Input
                        name="note"
                        placeholder="Reason (optional)"
                        className="min-w-0 flex-1 py-1.5 text-caption"
                      />
                      <SubmitButton
                        variant="danger"
                        size="sm"
                        pendingLabel="Rejecting…"
                      >
                        Reject
                      </SubmitButton>
                    </form>
                  </div>
                </Record>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

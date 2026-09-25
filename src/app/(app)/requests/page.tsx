import type { Metadata } from "next";
import Link from "next/link";

import { requireProfile } from "@/lib/auth";
import { credentialKey, getVerifiedRankMap } from "@/lib/credentials";
import { formatRankRange, isSquadGame } from "@/lib/ranks";
import { timeAgo } from "@/lib/time";
import type {
  LfgPostRow,
  LfgResponseRow,
  ProfileRow,
} from "@/lib/database.types";
import { Avatar } from "@/components/Avatar";
import { WithOnlineDot } from "@/components/presence/OnlineDot";
import { RankReadout } from "@/components/RankReadout";
import { GameChip } from "@/components/GameMark";
import {
  BlankRecord,
  Divider,
  Record,
  ScreenHeader,
} from "@/components/ui/Record";
import { CountUp } from "@/components/ui/CountUp";
import { ButtonLink } from "@/components/ui/Button";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { acceptRequest, declineRequest } from "./actions";

export const metadata: Metadata = { title: "Requests" };

type Row = LfgResponseRow & {
  responder: Pick<
    ProfileRow,
    "id" | "username" | "avatar_url" | "rank" | "is_verified" | "main_game"
  > | null;
  post:
    | (Pick<
        LfgPostRow,
        | "id"
        | "game"
        | "min_rank"
        | "max_rank"
        | "mode"
        | "availability"
        | "status"
      > & {
        owner: Pick<
          ProfileRow,
          | "id"
          | "username"
          | "avatar_url"
          | "rank"
          | "is_verified"
          | "main_game"
        > | null;
      })
    | null;
};

const SELECT = `
  *,
  responder:profiles!lfg_responses_responder_id_fkey(id, username, avatar_url, rank, is_verified, main_game),
  post:lfg_posts!lfg_responses_lfg_post_id_fkey(
    id, game, min_rank, max_rank, mode, availability, status,
    owner:profiles!lfg_posts_user_id_fkey(id, username, avatar_url, rank, is_verified, main_game)
  )
`;

function StatusPill({ status }: { status: LfgResponseRow["status"] }) {
  const label =
    status === "pending"
      ? "Waiting"
      : status === "accepted"
        ? "Accepted"
        : "Declined";
  const tone =
    status === "accepted"
      ? "border-positive/45 bg-positive/12 text-positive"
      : status === "declined"
        ? "border-line bg-white/[0.03] text-muted"
        : "border-accent/45 bg-accent/12 text-accent";

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 font-display text-caption font-semibold ${tone}`}
    >
      {label}
    </span>
  );
}

export default async function RequestsPage() {
  const { supabase, user } = await requireProfile();

  const { data } = await supabase
    .from("lfg_responses")
    .select(SELECT)
    .order("created_at", { ascending: false })
    .limit(100);

  const rows = (data ?? []) as unknown as Row[];
  const acceptedPostIds = [
    ...new Set(
      rows
        .filter((row) => row.status === "accepted")
        .map((row) => row.lfg_post_id),
    ),
  ];
  const threadsByPost = new Map<string, string>();
  if (acceptedPostIds.length > 0) {
    const { data: threads } = await supabase
      .from("chat_threads")
      .select("id, lfg_post_id")
      .in("lfg_post_id", acceptedPostIds);
    for (const thread of threads ?? []) {
      if (thread.lfg_post_id) threadsByPost.set(thread.lfg_post_id, thread.id);
    }
  }
  const chatHref = (postId: string) =>
    threadsByPost.has(postId) ? `/chat/${threadsByPost.get(postId)}` : "/chat";

  const incoming = rows.filter((row) => row.responder_id !== user.id);
  const outgoing = rows.filter((row) => row.responder_id === user.id);

  const pendingIncoming = incoming.filter((row) => row.status === "pending");
  const answeredIncoming = incoming.filter((row) => row.status !== "pending");

  /*
   * Credibility is per game, and this inbox mixes both. For each row, show the
   * person's live profile rank only while they still play the game the listing
   * is about; otherwise show what a human confirmed for that game.
   */
  const verifiedRanks = await getVerifiedRankMap(supabase, [
    ...rows
      .map((row) => row.responder?.id)
      .filter((id): id is string => Boolean(id)),
    ...rows
      .map((row) => row.post?.owner?.id)
      .filter((id): id is string => Boolean(id)),
  ]);

  function readoutFor(
    person:
      | {
          id: string;
          rank: string | null;
          is_verified: boolean;
          main_game: string;
        }
      | null
      | undefined,
    game: string | null | undefined,
  ) {
    if (!person || !game) return { rank: null, verified: false };
    if (person.main_game === game) {
      const approved = verifiedRanks.get(credentialKey(person.id, game));
      return {
        rank: person.rank,
        verified: Boolean(person.is_verified && approved === person.rank),
      };
    }
    const proven = verifiedRanks.get(credentialKey(person.id, game)) ?? null;
    return { rank: proven, verified: Boolean(proven) };
  }

  return (
    <div>
      <ScreenHeader
        kicker={
          pendingIncoming.length > 0
            ? `${pendingIncoming.length} waiting on you`
            : "Inbox"
        }
        title="Requests"
        subtitle="People who want to play with you, and the ones you've asked."
      />

      {/* The one figure worth leading with: people waiting on an answer. */}
      {pendingIncoming.length > 0 && (
        <Record className="rise mb-7 p-5 pl-6" spineColor="var(--color-accent)">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <CountUp
              value={pendingIncoming.length}
              className="font-display text-mega leading-none font-bold text-paper tabular"
            />
            <div>
              <p className="font-display text-lead font-bold text-paper">
                waiting on your answer
              </p>
              <p className="mt-0.5 font-mono text-micro tracking-wide text-faint uppercase">
                a request answered tonight is a squad; answered tomorrow it is
                nothing
              </p>
            </div>
          </div>
        </Record>
      )}

      <div className="grid items-start gap-8 xl:grid-cols-2">
        <section>
          <Divider>Coming to you</Divider>

          {incoming.length === 0 ? (
            <BlankRecord
              title="No requests yet"
              body="When someone asks to join one of your listings, they show up here with their verified rank so you can decide in one look."
              action={<ButtonLink href="/create">Post a listing</ButtonLink>}
            />
          ) : (
            <ul className="space-y-4">
              {[...pendingIncoming, ...answeredIncoming].map((row, index) => (
                <li key={row.id}>
                  <Record hover deal={index * 80} className="p-4 pl-5">
                    <div className="flex items-center gap-2.5">
                      <WithOnlineDot userId={row.responder?.id}>
                        <Avatar
                          url={row.responder?.avatar_url}
                          username={row.responder?.username}
                          size={32}
                        />
                      </WithOnlineDot>
                      <Link
                        href={`/u/${row.responder?.username ?? ""}`}
                        className="truncate font-display text-body text-paper transition-colors hover:text-accent-lite"
                      >
                        {row.responder?.username ?? "unknown"}
                      </Link>
                      <span
                        suppressHydrationWarning
                        className="ml-auto shrink-0 font-mono text-micro text-faint"
                      >
                        {timeAgo(row.created_at)}
                      </span>
                    </div>

                    <div className="mt-3">
                      <RankReadout
                        game={row.post?.game}
                        {...readoutFor(row.responder, row.post?.game)}
                      />
                    </div>

                    {row.post && (
                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <GameChip game={row.post.game} />
                        <p className="text-caption text-muted">
                          {isSquadGame(row.post.game)
                            ? `For your ${row.post.mode} listing`
                            : `Challenging your ${row.post.mode} post`}{" "}
                          ·{" "}
                          {formatRankRange(
                            row.post.min_rank,
                            row.post.max_rank,
                          )}{" "}
                          · {row.post.availability}
                        </p>
                      </div>
                    )}

                    <div className="mt-4 flex items-center gap-2">
                      {row.status === "pending" ? (
                        <>
                          <form action={acceptRequest}>
                            <input
                              type="hidden"
                              name="response_id"
                              value={row.id}
                            />
                            <SubmitButton size="sm" pendingLabel="Accepting…">
                              Accept
                            </SubmitButton>
                          </form>
                          <form action={declineRequest}>
                            <input
                              type="hidden"
                              name="response_id"
                              value={row.id}
                            />
                            <SubmitButton
                              variant="secondary"
                              size="sm"
                              pendingLabel="Declining…"
                            >
                              Decline
                            </SubmitButton>
                          </form>
                        </>
                      ) : (
                        <>
                          <StatusPill status={row.status} />
                          {row.status === "accepted" && (
                            <ButtonLink
                              href={chatHref(row.lfg_post_id)}
                              variant="ghost"
                              size="sm"
                            >
                              Open chat
                            </ButtonLink>
                          )}
                        </>
                      )}
                    </div>
                  </Record>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section>
          <Divider>You asked to join</Divider>

          {outgoing.length === 0 ? (
            <BlankRecord
              title="You haven't asked to join anyone"
              body="Find an open listing whose rank range fits yours and send a request. Verified players get answered fastest."
              action={<ButtonLink href="/browse">Find players</ButtonLink>}
            />
          ) : (
            <ul className="space-y-4">
              {outgoing.map((row, index) => (
                <li key={row.id}>
                  <Record hover deal={index * 80} className="p-4 pl-5">
                    <div className="flex items-center gap-2.5">
                      <WithOnlineDot userId={row.post?.owner?.id}>
                        <Avatar
                          url={row.post?.owner?.avatar_url}
                          username={row.post?.owner?.username}
                          size={32}
                        />
                      </WithOnlineDot>
                      <Link
                        href={`/u/${row.post?.owner?.username ?? ""}`}
                        className="truncate font-display text-body text-paper transition-colors hover:text-accent-lite"
                      >
                        {row.post?.owner?.username ?? "unknown"}
                      </Link>
                      <span className="ml-auto shrink-0">
                        <StatusPill status={row.status} />
                      </span>
                    </div>

                    <div className="mt-3">
                      <RankReadout
                        game={row.post?.game}
                        {...readoutFor(row.post?.owner, row.post?.game)}
                      />
                    </div>

                    {row.post && (
                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <GameChip game={row.post.game} />
                        <p className="text-caption text-muted">
                          {row.post.mode} ·{" "}
                          {formatRankRange(
                            row.post.min_rank,
                            row.post.max_rank,
                          )}{" "}
                          · {row.post.availability}
                        </p>
                      </div>
                    )}

                    {row.status === "accepted" && (
                      <div className="mt-4">
                        <ButtonLink href={chatHref(row.lfg_post_id)} size="sm">
                          Open chat
                        </ButtonLink>
                      </div>
                    )}
                    {row.status === "pending" && (
                      <p className="mt-4 text-caption text-muted">
                        Waiting on {row.post?.owner?.username ?? "them"} to
                        answer.
                      </p>
                    )}
                  </Record>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

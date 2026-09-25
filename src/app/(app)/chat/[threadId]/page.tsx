import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { requireProfile } from "@/lib/auth";
import { getBlockedIds } from "@/lib/safety";
import { getHandles, hasAnyHandle } from "@/lib/handles";
import { credentialKey, getVerifiedRankMap } from "@/lib/credentials";
import { getMyVerdicts, readyToConfirm } from "@/lib/confirmations";
import { MatchConfirm } from "@/components/MatchConfirm";
import { SafetyMenu } from "@/components/SafetyMenu";
import type { MessageRow, ProfileRow } from "@/lib/database.types";
import { Avatar } from "@/components/Avatar";
import { WithOnlineDot } from "@/components/presence/OnlineDot";
import { VerifiedSeal } from "@/components/ui/VerifiedSeal";
import { Record, Spec } from "@/components/ui/Record";
import { HANDLE_FIELDS } from "@/lib/handles";
import { ChatThread } from "./ChatThread";

export const metadata: Metadata = { title: "Chat" };

type Participant = {
  user_id: string;
  profile: Pick<
    ProfileRow,
    "id" | "username" | "avatar_url" | "rank" | "is_verified" | "main_game"
  > | null;
};

export default async function ChatThreadPage({
  params,
}: PageProps<"/chat/[threadId]">) {
  const { threadId } = await params;
  const { supabase, user } = await requireProfile();

  // RLS returns nothing unless the viewer is a participant.
  const { data: thread } = await supabase
    .from("chat_threads")
    .select(
      "id, created_at, lfg_post_id, post:lfg_posts!chat_threads_lfg_post_id_fkey(game)",
    )
    .eq("id", threadId)
    .maybeSingle();

  if (!thread) notFound();

  const [{ data: participantRows }, { data: messageRows }] = await Promise.all([
    supabase
      .from("chat_participants")
      .select(
        "user_id, profile:profiles!chat_participants_user_id_fkey(id, username, avatar_url, rank, is_verified, main_game)",
      )
      .eq("thread_id", threadId),
    supabase
      .from("messages")
      .select("*")
      .eq("thread_id", threadId)
      .order("created_at", { ascending: false })
      .limit(200),
  ]);

  const participants = (participantRows ?? []) as unknown as Participant[];
  const others = participants.filter((row) => row.user_id !== user.id);
  const blocked = await getBlockedIds(supabase, user.id);
  const anyBlocked = others.some((row) => blocked.has(row.user_id));

  // RLS hands back the other side's handles only because a thread is shared.
  const [myHandles, ...theirHandles] = await Promise.all([
    getHandles(supabase, user.id),
    ...others.map((row) => getHandles(supabase, row.user_id)),
  ]);

  const game =
    (thread as unknown as { post: { game: string } | null }).post?.game ?? null;
  const verifiedRanks = await getVerifiedRankMap(
    supabase,
    others.map((row) => row.user_id),
  );
  function rankForGame(row: Participant) {
    if (!game || !row.profile) return { rank: null, verified: false };
    if (row.profile.main_game === game) {
      const approved = verifiedRanks.get(credentialKey(row.user_id, game));
      return {
        rank: row.profile.rank,
        verified: Boolean(row.profile.is_verified && approved === row.profile.rank),
      };
    }
    const rank = verifiedRanks.get(credentialKey(row.user_id, game)) ?? null;
    return { rank, verified: Boolean(rank) };
  }

  // Only worth asking once there has been time to actually play.
  const askable =
    game !== null && !anyBlocked && readyToConfirm(thread.created_at as string);
  const myVerdicts = askable
    ? await getMyVerdicts(supabase, threadId, user.id)
    : new Map<string, never>();

  return (
    <div className="mx-auto flex max-w-3xl flex-col">
      <header className="rise mb-5 flex items-center gap-3 border-b border-line pb-4">
        <Link
          href="/chat"
          aria-label="Back to conversations"
          className="rounded-lg p-1 text-muted hover:text-paper md:hidden"
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M15 5l-7 7 7 7" />
          </svg>
        </Link>

        <span className="flex -space-x-2">
          {others.map((row) => (
            <WithOnlineDot key={row.user_id} userId={row.user_id}>
              <Avatar
                url={row.profile?.avatar_url}
                username={row.profile?.username}
                size={36}
              />
            </WithOnlineDot>
          ))}
        </span>

        <div className="min-w-0">
          {/* One seal per person, never a shared one — a thread with a verified
              and an unverified player must not read as "verified". */}
          <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 font-display text-lead font-bold text-paper">
            {others.length === 0 && "Empty thread"}
            {others.map((row) => (
              <span
                key={row.user_id}
                className="inline-flex items-center gap-1"
              >
                {row.profile?.username ?? "unknown"}
                {rankForGame(row).verified && <VerifiedSeal size={13} />}
              </span>
            ))}
          </p>
          <p className="mt-0.5 truncate font-mono text-micro tracking-[0.14em] text-faint uppercase">
            {others.map((row) => rankForGame(row).rank ?? "Unranked").join(" · ")}
          </p>
        </div>
      </header>

      {/* Somebody in this thread is blocked — no new messages can pass. */}
      {anyBlocked && (
        <p className="mb-4 border border-danger/50 border-l-2 border-l-danger bg-danger/10 px-3.5 py-2.5 font-mono text-micro text-danger">
          You have blocked someone in this thread. Unblock them from their
          profile to carry on talking.
        </p>
      )}

      {/* Their contact details, unlocked by the match itself. */}
      {!anyBlocked &&
        others.map((row, index) =>
          hasAnyHandle(theirHandles[index]) ? (
            <Record key={row.user_id} className="mb-5 p-4 pl-5">
              <p className="font-mono text-micro tracking-[0.28em] text-accent uppercase">
                {row.profile?.username ?? "Their"} contact
              </p>
              <div className="mt-3 space-y-1.5">
                {HANDLE_FIELDS.filter(
                  (field) => theirHandles[index][field.key],
                ).map((field) => (
                  <Spec key={field.key} label={field.label}>
                    {theirHandles[index][field.key]}
                  </Spec>
                ))}
              </div>
            </Record>
          ) : null,
        )}

      <ChatThread
        threadId={threadId}
        currentUserId={user.id}
        myHandles={myHandles}
        game={game}
        canSend={!anyBlocked}
        initialMessages={((messageRows ?? []) as MessageRow[]).reverse()}
        participants={Object.fromEntries(
          participants.map((row) => [
            row.user_id,
            {
              username: row.profile?.username ?? "unknown",
              avatarUrl: row.profile?.avatar_url ?? null,
            },
          ]),
        )}
      />

      {askable &&
        others.map((row) => (
          <MatchConfirm
            key={row.user_id}
            threadId={threadId}
            ratedId={row.user_id}
            username={row.profile?.username ?? null}
            game={game}
            rank={rankForGame(row).rank}
            existing={myVerdicts.get(row.user_id)}
          />
        ))}

      {others.length === 1 && (
        <div className="mt-8">
          <SafetyMenu
            userId={others[0].user_id}
            username={others[0].profile?.username ?? null}
            context="chat"
            isBlocked={blocked.has(others[0].user_id)}
          />
        </div>
      )}
    </div>
  );
}

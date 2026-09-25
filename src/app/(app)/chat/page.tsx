import type { Metadata } from "next";
import Link from "next/link";

import { requireProfile } from "@/lib/auth";
import { getBlockedIds } from "@/lib/safety";
import { credentialKey, getVerifiedRankMap } from "@/lib/credentials";
import { timeAgo } from "@/lib/time";
import type { MessageRow, ProfileRow } from "@/lib/database.types";
import { Avatar } from "@/components/Avatar";
import { WithOnlineDot } from "@/components/presence/OnlineDot";
import { VerifiedSeal } from "@/components/ui/VerifiedSeal";
import {
  BlankRecord,
  Record,
  ScreenHeader,
  Spec,
} from "@/components/ui/Record";
import { ButtonLink } from "@/components/ui/Button";

export const metadata: Metadata = { title: "Chat" };

type Participant = {
  thread_id: string;
  user_id: string;
  profile: Pick<
    ProfileRow,
    "id" | "username" | "avatar_url" | "rank" | "is_verified" | "main_game"
  > | null;
};

export default async function ChatListPage() {
  const { supabase, user } = await requireProfile();

  const { data: mine } = await supabase
    .from("chat_participants")
    .select("thread_id")
    .eq("user_id", user.id);

  const threadIds = (mine ?? []).map((row) => row.thread_id);

  if (threadIds.length === 0) {
    return (
      <div className="max-w-3xl">
        <ScreenHeader kicker="Threads" title="Chat" />
        <BlankRecord
          title="No conversations yet"
          body="A thread opens as soon as you accept a request, or someone accepts yours. That's where you swap IGNs and sort out the lobby."
          action={<ButtonLink href="/browse">Find players</ButtonLink>}
        />
      </div>
    );
  }

  const [{ data: participantRows }, { data: messageRows }, { data: threadRows }] = await Promise.all([
    supabase
      .from("chat_participants")
      .select(
        "thread_id, user_id, profile:profiles!chat_participants_user_id_fkey(id, username, avatar_url, rank, is_verified, main_game)",
      )
      .in("thread_id", threadIds),
    supabase
      .from("messages")
      .select("*")
      .in("thread_id", threadIds)
      .order("created_at", { ascending: false })
      .limit(200),
    supabase
      .from("chat_threads")
      .select("id, post:lfg_posts!chat_threads_lfg_post_id_fkey(game)")
      .in("id", threadIds),
  ]);

  const participants = (participantRows ?? []) as unknown as Participant[];
  const verifiedRanks = await getVerifiedRankMap(
    supabase,
    participants.map((row) => row.user_id),
  );
  const gameByThread = new Map(
    (threadRows ?? []).map((row) => [
      row.id,
      (row as unknown as { post: { game: string } | null }).post?.game ?? null,
    ]),
  );
  function rankForGame(profile: Participant["profile"], game: string | null) {
    if (!profile || !game) return { rank: null, verified: false };
    if (profile.main_game === game) {
      const approved = verifiedRanks.get(credentialKey(profile.id, game));
      return {
        rank: profile.rank,
        verified: Boolean(profile.is_verified && approved === profile.rank),
      };
    }
    const rank = verifiedRanks.get(credentialKey(profile.id, game)) ?? null;
    return { rank, verified: Boolean(rank) };
  }
  // A blocked person should not linger in the list, even though RLS already
  // stops any new message passing between you.
  const blocked = await getBlockedIds(supabase, user.id);
  const messages = (messageRows ?? []) as MessageRow[];

  const lastByThread = new Map<string, MessageRow>();
  for (const message of messages) {
    if (!lastByThread.has(message.thread_id)) {
      lastByThread.set(message.thread_id, message);
    }
  }

  const threads = threadIds
    .map((threadId) => ({
      threadId,
      game: gameByThread.get(threadId) ?? null,
      others: participants.filter(
        (row) => row.thread_id === threadId && row.user_id !== user.id,
      ),
      hasBlocked: participants.some(
        (row) => row.thread_id === threadId && blocked.has(row.user_id),
      ),
      last: lastByThread.get(threadId),
    }))
    .filter((thread) => !thread.hasBlocked)
    .sort((a, b) => {
      const at = a.last ? Date.parse(a.last.created_at) : 0;
      const bt = b.last ? Date.parse(b.last.created_at) : 0;
      return bt - at;
    });

  return (
    <div>
      <ScreenHeader
        kicker="Threads"
        title="Chat"
        subtitle="Squads and opponents you've matched with."
      />

      {/* Pick up where you left off, rather than hunting the list for it. */}
      {threads[0] && (
        <Link href={`/chat/${threads[0].threadId}`} className="mb-7 block">
          <Record
            hover
            className="rise p-5 pl-6"
            spineColor="var(--color-accent)"
          >
            <p className="font-mono text-micro tracking-[0.28em] text-accent uppercase">
              Pick up where you left off
            </p>
            <div className="mt-3 flex items-center gap-4">
              <span className="flex -space-x-2">
                {threads[0].others.slice(0, 3).map((row) => (
                  <WithOnlineDot key={row.user_id} userId={row.user_id}>
                    <Avatar
                      url={row.profile?.avatar_url}
                      username={row.profile?.username}
                      size={48}
                    />
                  </WithOnlineDot>
                ))}
              </span>
              <div className="min-w-0">
                <p className="font-display text-title leading-tight font-bold text-paper">
                  {threads[0].others
                    .map((row) => row.profile?.username ?? "unknown")
                    .join(", ") || "Empty thread"}
                </p>
                <p className="mt-1 truncate text-body text-muted">
                  {threads[0].last
                    ? threads[0].last.content
                    : "No messages yet — say hi."}
                </p>
              </div>
            </div>
            <div className="slab mt-4 space-y-1.5 px-3 py-2.5">
              <Spec label="Ranks">
                <span className="flex flex-wrap gap-x-3 gap-y-1">
                  {threads[0].others.map((row) => {
                    const readout = rankForGame(row.profile, threads[0].game);
                    return (
                      <span key={row.user_id} className="inline-flex items-center gap-1">
                        {readout.rank ?? "Unranked"}
                        {readout.verified && <VerifiedSeal size={13} />}
                      </span>
                    );
                  })}
                </span>
              </Spec>
            </div>
          </Record>
        </Link>
      )}

      <ul className="grid gap-4 lg:grid-cols-2 2xl:grid-cols-3">
        {threads.slice(1).map(({ threadId, game, others, last }, index) => {
          return (
            <li key={threadId}>
              <Link href={`/chat/${threadId}`} className="block">
                <Record hover deal={index * 80} className="p-4 pl-5">
                  <div className="flex items-center gap-3">
                    <span className="flex -space-x-2">
                      {others.slice(0, 3).map((row) => (
                        <WithOnlineDot key={row.user_id} userId={row.user_id}>
                          <Avatar
                            url={row.profile?.avatar_url}
                            username={row.profile?.username}
                            size={36}
                          />
                        </WithOnlineDot>
                      ))}
                    </span>

                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-x-2 font-display text-body font-bold text-paper">
                        {others.length === 0 && "Empty thread"}
                        {others.map((row) => (
                          <span
                            key={row.user_id}
                            className="inline-flex items-center gap-1"
                          >
                            {row.profile?.username ?? "unknown"}
                            {rankForGame(row.profile, game).verified && (
                              <VerifiedSeal size={13} />
                            )}
                          </span>
                        ))}
                      </span>
                      <span className="mt-1 block truncate text-caption text-muted">
                        {last ? last.content : "No messages yet — say hi."}
                      </span>
                    </span>

                    {last && (
                      <span
                        suppressHydrationWarning
                        className="shrink-0 font-mono text-micro text-faint"
                      >
                        {timeAgo(last.created_at)}
                      </span>
                    )}
                  </div>
                </Record>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

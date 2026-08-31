import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { requireProfile } from "@/lib/auth";
import { getBlockedIds } from "@/lib/safety";
import { SafetyMenu } from "@/components/SafetyMenu";
import type { MessageRow, ProfileRow } from "@/lib/database.types";
import { Avatar } from "@/components/Avatar";
import { VerifiedSeal } from "@/components/ui/VerifiedSeal";
import { ChatThread } from "./ChatThread";

export const metadata: Metadata = { title: "Chat" };

type Participant = {
  user_id: string;
  profile: Pick<ProfileRow, "id" | "username" | "avatar_url" | "rank" | "is_verified"> | null;
};

export default async function ChatThreadPage({
  params,
}: PageProps<"/chat/[threadId]">) {
  const { threadId } = await params;
  const { supabase, user } = await requireProfile();

  // RLS returns nothing unless the viewer is a participant.
  const { data: thread } = await supabase
    .from("chat_threads")
    .select("id, lfg_post_id")
    .eq("id", threadId)
    .maybeSingle();

  if (!thread) notFound();

  const [{ data: participantRows }, { data: messageRows }] = await Promise.all([
    supabase
      .from("chat_participants")
      .select(
        "user_id, profile:profiles!chat_participants_user_id_fkey(id, username, avatar_url, rank, is_verified)",
      )
      .eq("thread_id", threadId),
    supabase
      .from("messages")
      .select("*")
      .eq("thread_id", threadId)
      .order("created_at", { ascending: true })
      .limit(200),
  ]);

  const participants = (participantRows ?? []) as unknown as Participant[];
  const others = participants.filter((row) => row.user_id !== user.id);
  const blocked = await getBlockedIds(supabase, user.id);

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
            <Avatar
              key={row.user_id}
              url={row.profile?.avatar_url}
              username={row.profile?.username}
              size={36}
            />
          ))}
        </span>

        <div className="min-w-0">
          {/* One seal per person, never a shared one — a thread with a verified
              and an unverified player must not read as "verified". */}
          <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 font-display text-lead font-bold text-paper">
            {others.length === 0 && "Empty thread"}
            {others.map((row) => (
              <span key={row.user_id} className="inline-flex items-center gap-1">
                {row.profile?.username ?? "unknown"}
                {row.profile?.is_verified && <VerifiedSeal size={13} />}
              </span>
            ))}
          </p>
          <p className="mt-0.5 truncate font-mono text-micro tracking-[0.14em] text-faint uppercase">
            {others.map((row) => row.profile?.rank ?? "Unranked").join(" · ")}
          </p>
        </div>
      </header>

      {/* Somebody in this thread is blocked — no new messages can pass. */}
      {others.some((row) => blocked.has(row.user_id)) && (
        <p className="mb-4 border border-danger/50 border-l-2 border-l-danger bg-danger/10 px-3.5 py-2.5 font-mono text-micro text-danger">
          You have blocked someone in this thread. Unblock them from their
          profile to carry on talking.
        </p>
      )}

      <ChatThread
        threadId={threadId}
        currentUserId={user.id}
        initialMessages={(messageRows ?? []) as MessageRow[]}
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

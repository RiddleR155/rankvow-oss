"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import { createClient } from "@/lib/supabase/client";
import { clockTime } from "@/lib/time";
import { clsx } from "@/lib/clsx";
import type { MessageRow } from "@/lib/database.types";
import { Avatar } from "@/components/Avatar";
import { QuickReplies } from "@/components/QuickReplies";
import type { Handles } from "@/lib/handles";

type Participants = Record<
  string,
  { username: string; avatarUrl: string | null }
>;

export function ChatThread({
  threadId,
  currentUserId,
  initialMessages,
  participants,
  myHandles,
  game,
  canSend = true,
}: {
  threadId: string;
  currentUserId: string;
  initialMessages: MessageRow[];
  participants: Participants;
  /** The viewer's own handles, for the one-tap sharing chips. */
  myHandles: Handles;
  game?: string | null;
  /** False when a block is in force — RLS refuses the insert anyway. */
  canSend?: boolean;
}) {
  const supabase = useMemo(() => createClient(), []);
  const [messages, setMessages] = useState<MessageRow[]>(initialMessages);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const channel = supabase
      .channel(`thread:${threadId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `thread_id=eq.${threadId}`,
        },
        (payload) => {
          const incoming = payload.new as MessageRow;
          setMessages((current) =>
            // The sender also receives their own insert back over the socket.
            current.some((message) => message.id === incoming.id)
              ? current
              : [...current, incoming],
          );
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [supabase, threadId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: "end" });
  }, [messages.length]);

  async function send() {
    const content = draft.trim();
    if (!content || sending) return;

    setSending(true);
    setError(null);

    const { data, error: insertError } = await supabase
      .from("messages")
      .insert({ thread_id: threadId, sender_id: currentUserId, content })
      .select()
      .single();

    if (insertError) {
      setError(insertError.message);
      setSending(false);
      return;
    }

    setDraft("");
    setSending(false);
    if (data) {
      setMessages((current) =>
        current.some((message) => message.id === data.id)
          ? current
          : [...current, data as MessageRow],
      );
    }
  }

  return (
    <div className="rise flex min-h-[60dvh] flex-col">
      <div className={clsx("flex-1 pb-4", messages.length > 0 && "flex flex-col justify-end")}>
        {messages.length === 0 ? (
          <div className="record px-6 py-12 text-center">
            <p className="font-mono text-micro tracking-[0.24em] text-faint uppercase">
              Empty thread
            </p>
            <p className="mt-3 font-display text-lead font-bold text-paper">
              No messages yet
            </p>
            <p className="mx-auto mt-1.5 max-w-xs text-caption text-muted">
              Say hi, swap in-game names, and agree a time. Then meet in
              {game ? ` ${game}` : " your game"} to play.
            </p>
          </div>
        ) : (
          messages.map((message, index) => {
            const mine = message.sender_id === currentUserId;
            const sender = participants[message.sender_id];
            const previous = messages[index - 1];
            const grouped = previous?.sender_id === message.sender_id;

            return (
              <div
                key={message.id}
                className={clsx(
                  "flex items-end gap-2",
                  mine ? "justify-end" : "justify-start",
                  grouped ? "mt-1" : "mt-3",
                )}
              >
                {!mine && (
                  <span className={clsx(grouped && "invisible")}>
                    <Avatar
                      url={sender?.avatarUrl}
                      username={sender?.username}
                      size={26}
                    />
                  </span>
                )}

                <div
                  className={clsx(
                    "relative max-w-[78%] border px-3.5 py-2",
                    mine
                      ? "border-accent/55 bg-accent/15 text-paper [clip-path:polygon(0_0,100%_0,100%_100%,10px_100%,0_calc(100%-10px))]"
                      : "border-line bg-ink-700/80 text-paper [clip-path:polygon(0_0,100%_0,100%_calc(100%-10px),calc(100%-10px)_100%,0_100%)]",
                  )}
                >
                  {!mine && !grouped && (
                    <p className="mb-1 font-mono text-micro tracking-[0.14em] text-faint uppercase">
                      {sender?.username ?? "unknown"}
                    </p>
                  )}
                  <p className="text-body whitespace-pre-wrap break-words">
                    {message.content}
                  </p>
                  {/* Locale/timezone formatting differs between the server
                      and the viewer's machine by design. */}
                  <p
                    suppressHydrationWarning
                    className="mt-1 text-right font-mono text-[0.625rem] text-faint tabular"
                  >
                    {clockTime(message.created_at)}
                  </p>
                </div>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      {error && (
        <p className="mb-2 font-mono text-micro text-danger">{error}</p>
      )}

      {canSend && (
        <QuickReplies
          game={game}
          handles={myHandles}
          className="mb-3"
          onPick={(text) => {
            // Fill rather than send: the wording stays theirs to adjust.
            setDraft(text);
            inputRef.current?.focus();
          }}
        />
      )}

      <form
        onSubmit={(event) => {
          event.preventDefault();
          void send();
        }}
        className="sticky bottom-24 flex items-end gap-2 border border-line bg-ink-800/90 p-2 backdrop-blur-xl md:bottom-4"
      >
        <textarea
          ref={inputRef}
          disabled={!canSend}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              void send();
            }
          }}
          rows={1}
          maxLength={2000}
          placeholder={
            canSend ? "Message…" : "Blocked — no messages can be sent"
          }
          aria-label="Message"
          className="max-h-32 min-h-10 flex-1 resize-none bg-transparent px-2 py-2 text-body text-paper placeholder:text-faint focus:outline-none"
        />
        <button
          type="submit"
          disabled={!canSend || sending || draft.trim().length === 0}
          className="inline-flex size-10 shrink-0 items-center justify-center bg-[linear-gradient(135deg,var(--color-accent-lite),var(--color-accent)_55%,var(--color-accent-deep))] text-white shadow-[0_8px_22px_-10px_rgba(139,92,246,1)] transition-transform duration-150 [clip-path:polygon(0_0,calc(100%-9px)_0,100%_9px,100%_100%,9px_100%,0_calc(100%-9px))] hover:scale-[1.05] active:scale-[0.95] disabled:opacity-40 disabled:hover:scale-100"
          aria-label="Send message"
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M4.5 12h13M12 5.5l6.5 6.5-6.5 6.5" />
          </svg>
        </button>
      </form>
    </div>
  );
}

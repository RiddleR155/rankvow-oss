"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { createClient } from "@/lib/supabase/client";

export type OnlinePlayer = {
  id: string;
  username: string | null;
  avatarUrl: string | null;
  rank: string | null;
  game: string;
  verified: boolean;
};

type PresenceValue = {
  /** Everyone currently online, excluding the viewer and anyone blocked. */
  others: OnlinePlayer[];
  /** Total online including the viewer — the number worth showing. */
  count: number;
  isOnline: (userId: string) => boolean;
};

const PresenceContext = createContext<PresenceValue>({
  others: [],
  count: 0,
  isOnline: () => false,
});

export function usePresence() {
  return useContext(PresenceContext);
}

/**
 * Who is here right now.
 *
 * The product exists to help somebody find people *tonight*, and until this
 * existed nothing on screen suggested anybody was around. Supabase Realtime
 * presence is ephemeral — no table, no writes, just channel state.
 *
 * "Online" deliberately means "has Rankvow open and in front of them", not
 * "left a tab open since Tuesday": the tab going hidden untracks after a
 * minute, and coming back re-tracks. An LFG board where half the green dots
 * are asleep is worse than no dots at all.
 *
 * The payload carries only what a signed-in player can already read from a
 * profile — username, avatar, rank, game.
 */
export function PresenceProvider({
  me,
  blockedIds,
  children,
}: {
  me: OnlinePlayer;
  blockedIds: string[];
  children: ReactNode;
}) {
  const [players, setPlayers] = useState<OnlinePlayer[]>([]);

  // Primitive deps so the effect does not re-run on every render.
  const blockedKey = blockedIds.join(",");
  const meKey = `${me.id}|${me.username}|${me.rank}|${me.game}|${me.verified}|${me.avatarUrl}`;

  useEffect(() => {
    const supabase = createClient();
    const channel = supabase.channel("rankvow:online", {
      config: { presence: { key: me.id } },
    });

    const readState = () => {
      const state = channel.presenceState<OnlinePlayer>();
      const seen = new Map<string, OnlinePlayer>();
      for (const entries of Object.values(state)) {
        for (const entry of entries) {
          if (entry?.id) seen.set(entry.id, entry);
        }
      }
      setPlayers([...seen.values()]);
    };

    channel
      .on("presence", { event: "sync" }, readState)
      .on("presence", { event: "join" }, readState)
      .on("presence", { event: "leave" }, readState)
      .subscribe((status) => {
        if (status === "SUBSCRIBED" && !document.hidden) {
          void channel.track(me);
        }
      });

    // Leaving the tab for a minute drops you off the list; coming back adds
    // you again. Anything shorter flickers when someone alt-tabs mid-message.
    let awayTimer: ReturnType<typeof setTimeout> | undefined;

    const onVisibility = () => {
      if (document.hidden) {
        awayTimer = setTimeout(() => void channel.untrack(), 60_000);
      } else {
        clearTimeout(awayTimer);
        void channel.track(me);
      }
    };

    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      clearTimeout(awayTimer);
      document.removeEventListener("visibilitychange", onVisibility);
      void supabase.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [meKey]);

  const value = useMemo<PresenceValue>(() => {
    const blocked = new Set(blockedKey ? blockedKey.split(",") : []);
    const visible = players.filter((p) => !blocked.has(p.id));
    const online = new Set(visible.map((p) => p.id));

    return {
      others: visible.filter((p) => p.id !== me.id),
      count: visible.length,
      isOnline: (userId: string) => online.has(userId),
    };
  }, [players, blockedKey, me.id]);

  return (
    <PresenceContext.Provider value={value}>
      {children}
    </PresenceContext.Provider>
  );
}

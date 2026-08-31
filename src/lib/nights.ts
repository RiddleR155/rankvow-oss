import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database, ProfileRow } from "@/lib/database.types";

export type Attendee = Pick<
  ProfileRow,
  "id" | "username" | "avatar_url" | "rank" | "is_verified"
>;

export type SquadNight = {
  id: string;
  game: string;
  title: string;
  city: string;
  startsAt: string;
  endsAt: string;
  note: string | null;
  attendees: Attendee[];
  verifiedCount: number;
  going: boolean;
};

/**
 * Lahore is the whole audience, so times are shown in Lahore's clock rather
 * than the viewer's. It also makes the string identical on the server and the
 * client, which keeps it out of hydration trouble.
 */
const ZONE = "Asia/Karachi";

export function formatNight(startsAt: string, endsAt: string): string {
  const start = new Date(startsAt);
  const end = new Date(endsAt);

  const day = new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "short",
    timeZone: ZONE,
  }).format(start);

  const time = (date: Date) =>
    new Intl.DateTimeFormat("en-GB", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
      timeZone: ZONE,
    })
      .format(date)
      .toUpperCase()
      .replace(/\s/g, "");

  return `${day} · ${time(start)}–${time(end)}`;
}

export function nightState(
  startsAt: string,
  endsAt: string,
): "live" | "upcoming" | "over" {
  const now = Date.now();
  if (now >= new Date(endsAt).getTime()) return "over";
  if (now >= new Date(startsAt).getTime()) return "live";
  return "upcoming";
}

/**
 * The next Squad Night for a game — the one that is running now, or the next
 * one to start. Returns null when nothing is scheduled, which is the honest
 * state rather than a placeholder.
 */
export async function getNextNight(
  supabase: SupabaseClient<Database>,
  game: string,
  userId: string,
): Promise<SquadNight | null> {
  const { data: nights } = await supabase
    .from("squad_nights")
    .select("*")
    .eq("game", game)
    .gte("ends_at", new Date().toISOString())
    .order("starts_at", { ascending: true })
    .limit(1);

  const night = (nights ?? [])[0];
  if (!night) return null;

  const { data: rsvps } = await supabase
    .from("squad_night_rsvps")
    .select(
      "user_id, profile:profiles!squad_night_rsvps_user_id_fkey(id, username, avatar_url, rank, is_verified)",
    )
    .eq("night_id", night.id);

  const attendees = (rsvps ?? [])
    .map((row) => (row as unknown as { profile: Attendee | null }).profile)
    .filter((profile): profile is Attendee => Boolean(profile));

  return {
    id: night.id,
    game: night.game,
    title: night.title,
    city: night.city,
    startsAt: night.starts_at,
    endsAt: night.ends_at,
    note: night.note,
    attendees,
    verifiedCount: attendees.filter((a) => a.is_verified).length,
    going: attendees.some((a) => a.id === userId),
  };
}

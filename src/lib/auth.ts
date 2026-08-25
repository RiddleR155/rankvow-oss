import { cache } from "react";
import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";
import type { ProfileRow } from "@/lib/database.types";

/** True once the project has real Supabase credentials in the environment. */
export function isSupabaseConfigured() {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
      !process.env.NEXT_PUBLIC_SUPABASE_URL.includes("your-project-ref"),
  );
}

/**
 * Cached per request: a layout and the page inside it both need the profile,
 * and `getUser()` is a network round trip we shouldn't pay for twice on a
 * phone connection.
 */
export const getSessionUser = cache(async () => {
  if (!isSupabaseConfigured()) {
    return { supabase: null, user: null };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return { supabase, user };
});

export async function requireUser() {
  const { supabase, user } = await getSessionUser();
  if (!supabase || !user) redirect("/login");
  return { supabase, user };
}

/**
 * A profile row exists only once onboarding has been completed — that is what
 * `username` being set means. Everything inside the app shell can assume both.
 */
export const requireProfile = cache(async () => {
  const { supabase, user } = await requireUser();

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile || !profile.username) redirect("/onboarding");

  return { supabase, user, profile: profile as ProfileRow };
});

export async function requireAdmin() {
  const ctx = await requireProfile();
  if (!ctx.profile.is_admin) redirect("/browse");
  return ctx;
}

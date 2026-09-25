"use server";

import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";
import { siteUrl } from "@/lib/site";
import { type ActionState, text } from "@/lib/action-state";

export async function signIn(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const email = text(formData, "email");
  const password = text(formData, "password");
  const next = text(formData, "next");

  if (!email || !password) {
    return { error: "Enter your email and password." };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    return { error: error.message };
  }

  const safeNext =
    next?.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\")
      ? next
      : "/browse";
  redirect(safeNext);
}

export async function signUp(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const email = text(formData, "email");
  const password = text(formData, "password");

  if (!email || !password) {
    return { error: "Enter an email and a password." };
  }
  if (password.length < 8) {
    return { error: "Password must be at least 8 characters." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({ email, password });

  if (error) {
    return { error: error.message };
  }

  // With email confirmation switched on, signUp returns no session — the user
  // has to click the link in their inbox first.
  if (!data.session) {
    return {
      ok: true,
      message:
        "Check your email for a confirmation link, then come back and log in.",
    };
  }

  redirect("/onboarding");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

/**
 * Send a reset link.
 *
 * Always reports success, even for an address with no account. The honest
 * version of this message is an oracle: anyone could type addresses in and
 * learn which ones are registered here, which for a small city scene is worth
 * more to the wrong person than it sounds.
 *
 * These go through Supabase's built-in sender, which is heavily rate limited.
 * That is survivable here and nowhere else: signups arrive in bursts — twenty
 * people on the night you invite them — while resets trickle in one at a time.
 * Once a domain and real SMTP exist, this code does not change.
 */
export async function requestPasswordReset(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const email = text(formData, "email");

  if (!email) {
    return { error: "Enter the email you signed up with." };
  }

  const supabase = await createClient();
  await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${siteUrl().origin}/auth/callback?next=/reset-password`,
  });

  return {
    ok: true,
    message:
      "If that address has an account, a reset link is on its way. Check your spam folder — it often lands there.",
  };
}

/**
 * Set a new password.
 *
 * Reachable only with the session minted by the callback route, so possession
 * of the emailed link is the proof. The old password is never asked for —
 * whoever is here could not supply it anyway.
 */
export async function updatePassword(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const password = text(formData, "password");
  const confirm = text(formData, "confirm");

  if (!password || password.length < 8) {
    return { error: "Password must be at least 8 characters." };
  }
  if (password !== confirm) {
    return { error: "Those two passwords don't match." };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });

  if (error) {
    return { error: error.message };
  }

  redirect("/browse");
}

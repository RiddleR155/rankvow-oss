"use server";

import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";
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

  redirect(next && next.startsWith("/") ? next : "/browse");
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

import type { Metadata } from "next";
import Link from "next/link";

import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Log in" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { next } = await searchParams;

  return (
    <div>
      <p className="font-mono text-micro tracking-[0.28em] text-accent uppercase">
        Access
      </p>
      <h1 className="mt-2 font-display text-title leading-tight font-bold tracking-tight text-paper">
        Log in
      </h1>
      <p className="mt-1.5 mb-7 text-body text-muted">
        Welcome back. Your squad is waiting.
      </p>

      <LoginForm next={typeof next === "string" ? next : undefined} />

      <p className="mt-5 text-caption text-muted">
        <Link href="/forgot-password" className="text-accent-lite hover:underline">
          Forgot your password?
        </Link>
      </p>

      <p className="mt-2 text-caption text-muted">
        No account yet?{" "}
        <Link href="/signup" className="text-accent-lite hover:underline">
          Create one
        </Link>
      </p>
    </div>
  );
}

import type { Metadata } from "next";
import Link from "next/link";

import { ForgotPasswordForm } from "./ForgotPasswordForm";

export const metadata: Metadata = { title: "Reset password" };

export default async function ForgotPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;

  return (
    <div>
      <p className="font-mono text-micro tracking-[0.28em] text-accent uppercase">
        Access
      </p>
      <h1 className="mt-2 font-display text-title leading-tight font-bold tracking-tight text-paper">
        Forgot your password
      </h1>
      <p className="mt-1.5 mb-7 text-body text-muted">
        Enter your email and we&apos;ll send a link to set a new one.
      </p>

      {error === "link_expired" && (
        <p className="mb-5 border border-danger/50 border-l-2 border-l-danger bg-danger/10 px-3.5 py-2.5 font-mono text-micro text-danger">
          That link has expired or was already used. Send a fresh one.
        </p>
      )}

      <ForgotPasswordForm />

      <p className="mt-7 text-caption text-muted">
        Remembered it?{" "}
        <Link href="/login" className="text-accent-lite hover:underline">
          Log in
        </Link>
      </p>
    </div>
  );
}

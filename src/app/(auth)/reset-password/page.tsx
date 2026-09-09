import type { Metadata } from "next";

import { ResetPasswordForm } from "./ResetPasswordForm";

export const metadata: Metadata = { title: "Set a new password" };

/**
 * Only reachable with the session the callback route mints from the emailed
 * link, so the middleware's auth gate is the whole access check — someone
 * arriving here without one is sent to log in, which is the right answer.
 */
export default function ResetPasswordPage() {
  return (
    <div>
      <p className="font-mono text-micro tracking-[0.28em] text-accent uppercase">
        Access
      </p>
      <h1 className="mt-2 font-display text-title leading-tight font-bold tracking-tight text-paper">
        Set a new password
      </h1>
      <p className="mt-1.5 mb-7 text-body text-muted">
        You&apos;re signed in from the link. Pick something you&apos;ll remember.
      </p>

      <ResetPasswordForm />
    </div>
  );
}

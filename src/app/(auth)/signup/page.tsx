import type { Metadata } from "next";
import Link from "next/link";

import { SignupForm } from "./SignupForm";

export const metadata: Metadata = { title: "Sign up" };

export default function SignupPage() {
  return (
    <div>
      <p className="font-mono text-micro tracking-[0.28em] text-accent uppercase">
        Enlist
      </p>
      <h1 className="mt-2 font-display text-title leading-tight font-bold tracking-tight text-paper">
        Create your record
      </h1>
      <p className="mt-1.5 mb-7 text-body text-muted">
        Build your profile, then verify the games you play.
      </p>

      <SignupForm />

      <p className="mt-7 text-caption text-muted">
        Already have an account?{" "}
        <Link href="/login" className="text-accent-lite hover:underline">
          Log in
        </Link>
      </p>
    </div>
  );
}

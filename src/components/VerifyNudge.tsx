"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import type { VerificationStatus } from "@/lib/database.types";

/**
 * A single quiet strip, not a modal. Verification is the point of the product,
 * so it stays visible until it is done — but it never blocks the app.
 */
export function VerifyNudge({
  isVerified,
  verificationStatus,
}: {
  isVerified: boolean;
  verificationStatus: VerificationStatus | null;
}) {
  const pathname = usePathname();

  if (isVerified) return null;
  if (pathname.startsWith("/verify") || pathname.startsWith("/onboarding")) {
    return null;
  }

  const pending = verificationStatus === "pending";
  const rejected = verificationStatus === "rejected";

  const label = pending
    ? "Screenshot in review"
    : rejected
      ? "Rejected — send a clearer screenshot"
      : "Rank not verified";

  const cta = pending ? "Status" : rejected ? "Resubmit" : "Verify now";

  return (
    <div className="rise mb-6 flex flex-wrap items-center gap-x-3 gap-y-2 border border-accent/40 border-l-2 border-l-accent bg-accent/[0.07] px-3.5 py-2.5">
      <span
        aria-hidden="true"
        className="font-mono text-lead text-accent-lite"
      >
        ◇
      </span>
      <p className="min-w-0 flex-1 font-mono text-micro tracking-[0.14em] text-accent-lite uppercase">
        {label}
      </p>
      <Link
        href="/verify"
        className="border border-accent/50 px-2.5 py-1 font-mono text-micro font-bold tracking-[0.16em] text-accent-lite uppercase transition-colors hover:bg-accent/15"
      >
        {cta}
      </Link>
    </div>
  );
}

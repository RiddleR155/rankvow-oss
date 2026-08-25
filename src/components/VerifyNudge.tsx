"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import type { VerificationStatus } from "@/lib/database.types";
import { VerifiedSeal } from "@/components/ui/VerifiedSeal";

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
    <div className="rise mb-6 flex flex-wrap items-center gap-x-3 gap-y-2 border border-seal-deep/45 border-l-2 border-l-seal bg-seal/[0.07] px-3.5 py-2.5">
      <VerifiedSeal size={18} />
      <p className="min-w-0 flex-1 font-mono text-micro tracking-[0.14em] text-seal uppercase">
        {label}
      </p>
      <Link
        href="/verify"
        className="border border-seal-deep/60 px-2.5 py-1 font-mono text-micro font-bold tracking-[0.16em] text-seal uppercase transition-colors hover:bg-seal/15"
      >
        {cta}
      </Link>
    </div>
  );
}

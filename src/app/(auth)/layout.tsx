import Link from "next/link";
import type { CSSProperties } from "react";

import { Logo } from "@/components/Logo";
import { isSupabaseConfigured } from "@/lib/auth";
import { VerifiedSeal } from "@/components/ui/VerifiedSeal";
import { Backdrop } from "@/components/ui/Backdrop";
import { HeroVideo } from "@/components/marketing/HeroVideo";
import { Reticle } from "@/components/marketing/Reticle";

/**
 * Entry surface. Same cinematic register as the landing page; the calm record
 * sheets start on the other side of the login.
 */
export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <Reticle />
      <Backdrop />

      <div className="relative min-h-dvh overflow-hidden">
        <HeroVideo className="pointer-events-none absolute inset-0" />

        <main className="relative mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-5 py-12">
          <Link href="/" className="rise mb-8 self-start">
            <Logo showTagline />
          </Link>

          {!isSupabaseConfigured() && (
            <p className="mb-5 border border-danger/50 border-l-2 border-l-danger bg-danger/10 px-3.5 py-2.5 font-mono text-micro text-danger">
              Supabase isn&apos;t configured. Copy <code>.env.example</code> to{" "}
              <code>.env.local</code> and fill in your project URL and key.
            </p>
          )}

          <div
            className="record rise relative p-6 pl-7 backdrop-blur-xl sm:p-7 sm:pl-8"
            style={{ "--d": "180ms" } as CSSProperties}
          >
            <span aria-hidden="true" className="spine" />
            {children}
          </div>

          <p
            className="rise mt-6 flex items-center justify-center gap-2 font-mono text-micro tracking-[0.16em] text-faint uppercase"
            style={{ "--d": "320ms" } as CSSProperties}
          >
            <VerifiedSeal size={14} breathe={false} />
            Ranks reviewed by a human
          </p>
        </main>
      </div>
    </>
  );
}

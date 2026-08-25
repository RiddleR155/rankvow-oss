import Link from "next/link";
import { redirect } from "next/navigation";
import type { CSSProperties } from "react";

import { getSessionUser } from "@/lib/auth";
import { GAMES } from "@/lib/ranks";
import { Logo } from "@/components/Logo";
import { GameGlyph } from "@/components/GameMark";
import { ButtonLink } from "@/components/ui/Button";
import { VerifiedSeal } from "@/components/ui/VerifiedSeal";
import { Record, Spec } from "@/components/ui/Record";
import { Backdrop } from "@/components/ui/Backdrop";
import { HeroVideo } from "@/components/marketing/HeroVideo";
import { Reticle } from "@/components/marketing/Reticle";

export const dynamic = "force-dynamic";

const STEPS = [
  {
    n: "01",
    title: "Send one screenshot",
    body: "Your in-game rank screen. That is the whole verification step.",
  },
  {
    n: "02",
    title: "A person checks it",
    body: "Not an API, not an honour system. Someone compares it to the rank on your profile.",
  },
  {
    n: "03",
    title: "Your record goes live",
    body: "Stamped, searchable, and in front of players inside your rank range.",
  },
];

export default async function LandingPage() {
  const { user } = await getSessionUser();
  if (user) redirect("/browse");

  return (
    <>
      <Reticle />
      <Backdrop />

      <main className="relative min-h-dvh overflow-hidden">
        <HeroVideo className="pointer-events-none absolute inset-x-0 top-0 h-[108dvh]" />

        <div className="relative mx-auto w-full max-w-4xl px-5 pt-7 pb-24">
          <header className="rise flex items-center justify-between">
            <Logo />
            <Link
              href="/login"
              className="font-mono text-micro tracking-[0.2em] text-muted uppercase transition-colors hover:text-accent-lite"
            >
              Log in
            </Link>
          </header>

          {/* HERO */}
          <section className="pt-20 pb-24 sm:pt-28">
            <p
              className="rise font-mono text-micro tracking-[0.34em] text-accent uppercase"
              style={{ "--d": "120ms" } as CSSProperties}
            >
              Lahore · Apex Legends &amp; Tekken 8
            </p>

            <h1 className="mt-5 font-display text-[3.25rem] leading-[0.92] font-bold tracking-[-0.03em] text-paper sm:text-[5.5rem]">
              <span className="wipe block" style={{ "--d": "260ms" } as CSSProperties}>
                Verified rank.
              </span>
              <span
                className="wipe rank-elite block"
                style={{ "--d": "480ms" } as CSSProperties}
              >
                Real squad.
              </span>
            </h1>

            <p
              className="rise mt-7 max-w-xl text-lead text-muted"
              style={{ "--d": "700ms" } as CSSProperties}
            >
              Rank is a broken signal when boosting is normal. Rankvow checks it by
              hand, then puts you in front of players who actually reply.
            </p>

            <div
              className="rise mt-10 flex flex-col gap-3 sm:flex-row"
              style={{ "--d": "840ms" } as CSSProperties}
            >
              <ButtonLink href="/signup" size="lg" className="sm:min-w-52">
                Create your record
              </ButtonLink>
              <ButtonLink
                href="/login"
                variant="secondary"
                size="lg"
                className="sm:min-w-36"
              >
                Log in
              </ButtonLink>
            </div>

            <div
              className="rise mt-12 flex flex-wrap gap-3"
              style={{ "--d": "980ms" } as CSSProperties}
            >
              {GAMES.map((game) => (
                <span
                  key={game}
                  className="inline-flex items-center gap-2 border border-line bg-ink-800/70 px-3.5 py-2 font-mono text-micro tracking-[0.16em] text-paper uppercase backdrop-blur"
                >
                  <GameGlyph game={game} size={14} className="text-accent" />
                  {game}
                </span>
              ))}
            </div>
          </section>

          {/* SPECIMEN RECORD — shows the product's own surface, not a screenshot */}
          <section
            className="rise grid gap-5 md:grid-cols-[1.1fr_1fr] md:items-center"
            style={{ "--d": "120ms" } as CSSProperties}
          >
            <div>
              <p className="font-mono text-micro tracking-[0.28em] text-accent uppercase">
                The stamp
              </p>
              <h2 className="mt-3 font-display text-title leading-tight font-bold text-paper sm:text-display">
                Gold means a human checked it
              </h2>
              <p className="mt-3 max-w-md text-body text-muted">
                Every other mark in Rankvow is violet. The stamp is the only gold
                thing on the page, and it is only ever applied after someone has
                compared a screenshot to a profile.
              </p>
            </div>

            <Record spineColor="var(--color-seal)" className="p-5 pl-6">
              <div className="flex items-start gap-4">
                <VerifiedSeal size={52} />
                <div className="min-w-0">
                  <p className="font-mono text-micro tracking-[0.28em] text-faint uppercase">
                    Specimen
                  </p>
                  <p className="mt-1 font-display text-title font-bold text-paper">
                    Verified record
                  </p>
                </div>
              </div>
              <div className="slab mt-5 space-y-1.5 px-3 py-2.5">
                <Spec label="Checked by">A person</Spec>
                <Spec label="Evidence">Rank screenshot</Spec>
                <Spec label="Expires">On rank change</Spec>
              </div>
            </Record>
          </section>

          {/* HOW IT WORKS */}
          <section className="mt-24">
            <p className="font-mono text-micro tracking-[0.28em] text-accent uppercase">
              How it works
            </p>
            <div className="mt-6 grid gap-4 sm:grid-cols-3">
              {STEPS.map((step, i) => (
                <Record
                  key={step.n}
                  deal={i * 90}
                  className="p-4 pl-5"
                  spineColor="var(--color-accent)"
                >
                  <p className="font-display text-display leading-none font-bold text-accent/35 tabular">
                    {step.n}
                  </p>
                  <h3 className="mt-3 font-display text-body font-bold text-paper">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-caption text-muted">{step.body}</p>
                </Record>
              ))}
            </div>
          </section>

          {/* CLOSE */}
          <section className="mt-24 border-t border-line pt-14 text-center">
            <h2 className="font-display text-title leading-tight font-bold text-paper sm:text-display">
              Find a squad tonight
            </h2>
            <p className="mx-auto mt-3 max-w-md text-body text-muted">
              Profile, one screenshot, and you&apos;re in front of verified players
              in your rank range.
            </p>
            <div className="mt-7 flex justify-center">
              <ButtonLink href="/signup" size="lg" className="min-w-52">
                Get started
              </ButtonLink>
            </div>
          </section>

          <footer className="mt-20 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-6 font-mono text-micro tracking-wide text-faint uppercase">
            <span>Rankvow · Apex Legends &amp; Tekken 8 · Pakistan</span>
            <Link href="/login" className="text-accent-lite hover:underline">
              Log in
            </Link>
          </footer>
        </div>
      </main>
    </>
  );
}

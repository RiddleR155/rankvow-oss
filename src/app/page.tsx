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
    title: "Take today's challenge",
    body: "Rankvow mints a code for you. In Tekken 8 it goes in your profile comment; in Valorant it becomes the name of a crosshair profile.",
  },
  {
    n: "02",
    title: "Screenshot it",
    body: "Your rank screen with the code visible. Valorant keeps the two on separate screens, so that one sends both. An old screenshot, a friend's, or one off Google carries neither.",
  },
  {
    n: "03",
    title: "A person checks it",
    body: "Not an API, not an honour system. Once it clears, your record is live in front of players inside your rank range.",
  },
];

/** The things that make the board worth opening twice. */
const FEATURES = [
  {
    title: "Who is online now",
    body: "Not a last-seen stamp — presence, live. The player with Rankvow open in front of them is the one who answers tonight.",
  },
  {
    title: "Squad Nights",
    body: "A fixed night with a headcount and an RSVP list, so the board has a reason to fill up. Times run on Lahore's clock.",
  },
  {
    title: "After the match",
    body: "Both sides say whether they actually played, and whether the rank held up. Two people saying it did not puts that record back in front of a human.",
  },
  {
    title: "Handles stay private",
    body: "Your Discord and in-game names are revealed only to someone already in a thread with you. Blocking cuts both directions at once.",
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
              Lahore · Tekken 8 &amp; Valorant
            </p>

            <h1 className="mt-5 font-display text-[3.25rem] leading-[0.92] font-bold tracking-[-0.03em] text-paper sm:text-[5.5rem]">
              <span
                className="wipe block"
                style={{ "--d": "260ms" } as CSSProperties}
              >
                Verified rank.
              </span>
              <span
                className="wipe rank-elite block"
                style={{ "--d": "480ms" } as CSSProperties}
              >
                Real matches.
              </span>
            </h1>

            <p
              className="rise mt-7 max-w-xl text-lead text-muted"
              style={{ "--d": "700ms" } as CSSProperties}
            >
              Rank is a broken signal when boosting is normal. Rankvow checks it
              against a challenge only you can complete, then puts you in front
              of players at your level — an opponent in Tekken, a team in
              Valorant.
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
                Every other mark in Rankvow is violet. The stamp is the only
                gold thing on the page, it is only ever applied after a person
                has checked your evidence — and it can be taken back if the
                people you play with say it does not hold up.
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
                <Spec label="Evidence">Rank + challenge</Spec>
                <Spec label="Expires">On rank change</Spec>
                <Spec label="Revoked">On dispute</Spec>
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

          {/* WHAT IS ON THE BOARD */}
          <section className="mt-24">
            <p className="font-mono text-micro tracking-[0.28em] text-accent uppercase">
              On the board
            </p>
            <h2 className="mt-3 max-w-xl font-display text-title leading-tight font-bold text-paper sm:text-display">
              A verified rank is the start, not the product
            </h2>
            <p className="mt-3 max-w-lg text-body text-muted">
              Every LFG group in the city already has a thousand members and no
              replies. The rest of Rankvow exists to fix that half.
            </p>
            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              {FEATURES.map((feature, i) => (
                <Record
                  key={feature.title}
                  deal={i * 80}
                  className="p-4 pl-5"
                  spineColor="var(--color-accent)"
                >
                  <h3 className="font-display text-lead font-bold text-paper">
                    {feature.title}
                  </h3>
                  <p className="mt-2 text-caption text-muted">{feature.body}</p>
                </Record>
              ))}
            </div>
          </section>

          {/* CLOSE */}
          <section className="mt-24 border-t border-line pt-14 text-center">
            <h2 className="font-display text-title leading-tight font-bold text-paper sm:text-display">
              Someone is online right now
            </h2>
            <p className="mx-auto mt-3 max-w-md text-body text-muted">
              Make a profile, clear the challenge once, and you are on a board
              of verified players who are actually at their desks.
            </p>
            <div className="mt-7 flex justify-center">
              <ButtonLink href="/signup" size="lg" className="min-w-52">
                Get started
              </ButtonLink>
            </div>
          </section>

          <footer className="mt-20 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-6 font-mono text-micro tracking-wide text-faint uppercase">
            <span>Rankvow · Tekken 8 &amp; Valorant · Pakistan</span>
            <Link href="/login" className="text-accent-lite hover:underline">
              Log in
            </Link>
          </footer>
        </div>
      </main>
    </>
  );
}

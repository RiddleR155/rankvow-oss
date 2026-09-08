import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { CSSProperties } from "react";

import { getPublicCard } from "@/lib/card";
import { rankIntensityClass, tierColor } from "@/lib/ranks";
import { clsx } from "@/lib/clsx";
import { timeAgo } from "@/lib/time";
import { Logo } from "@/components/Logo";
import { Avatar } from "@/components/Avatar";
import { GameGlyph } from "@/components/GameMark";
import { VerifiedSeal } from "@/components/ui/VerifiedSeal";
import { Record, Spec } from "@/components/ui/Record";
import { ButtonLink } from "@/components/ui/Button";
import { Backdrop } from "@/components/ui/Backdrop";

export const dynamic = "force-dynamic";

/**
 * Every credential is set large — a card is a list of achievements, and
 * demoting one game to a footnote misrepresents somebody who plays both. Size
 * only steps down to keep long ranks (God of Destruction II) on one line.
 */
function rankSize(count: number, rank: string): string {
  const long = rank.length > 15;
  if (count === 1) return long ? "text-display sm:text-mega" : "text-mega";
  return long ? "text-title sm:text-display" : "text-display";
}

export async function generateMetadata({
  params,
}: PageProps<"/p/[username]">): Promise<Metadata> {
  const { username } = await params;
  const card = await getPublicCard(username);

  if (!card) return { title: "Card not found" };

  const summary = card.credentials
    .map((credential) => `${credential.rank} in ${credential.game}`)
    .join(", ");
  const description = `${card.username} is verified ${summary} on Rankvow — rank checked by a human, not self-declared.`;

  return {
    title: `${card.username} — verified ${card.credentials[0].rank}`,
    description,
    openGraph: {
      title: `${card.username} · verified on Rankvow`,
      description,
      type: "profile",
    },
    twitter: { card: "summary_large_image", title: card.username, description },
  };
}

/**
 * The shareable credential.
 *
 * Public on purpose — this is the link a player pastes into a Discord server,
 * and the stamp is what does the arguing. It shows only what a human confirmed;
 * availability, languages, city and contact details stay behind the login.
 */
export default async function PublicCardPage({
  params,
}: PageProps<"/p/[username]">) {
  const { username } = await params;
  const card = await getPublicCard(username);

  if (!card) notFound();

  const count = card.credentials.length;
  const newest = card.credentials[0];

  return (
    <>
      <Backdrop />

      <main className="mx-auto flex min-h-dvh w-full max-w-lg flex-col justify-center px-5 py-12">
        <Link href="/" className="rise mb-8 self-start">
          <Logo />
        </Link>

        <Record
          className="rise p-6 pl-7"
          spineColor={tierColor(newest.game, newest.rank)}
        >
          <div className="flex items-start gap-4">
            <Avatar url={card.avatarUrl} username={card.username} size={64} />
            <div className="min-w-0 flex-1">
              <p className="font-mono text-micro tracking-[0.28em] text-faint uppercase">
                Verified in {count} {count === 1 ? "game" : "games"}
              </p>
              <p className="mt-1 truncate font-display text-title leading-tight font-bold text-paper">
                {card.username}
              </p>
            </div>
            <VerifiedSeal size={40} />
          </div>

          {/* One block per game, each at full weight. */}
          <div className="mt-7 space-y-6 border-t border-line pt-6">
            {card.credentials.map((credential) => (
              <div
                key={credential.game}
                className="border-l-2 pl-4"
                style={
                  {
                    borderLeftColor: tierColor(
                      credential.game,
                      credential.rank,
                    ),
                  } as CSSProperties
                }
              >
                <p className="flex items-center gap-2 font-mono text-micro tracking-[0.28em] text-faint uppercase">
                  <GameGlyph game={credential.game} size={13} />
                  {credential.game}
                </p>
                <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-2">
                  <span
                    className={clsx(
                      "font-display leading-none font-bold tracking-tight tabular",
                      rankSize(count, credential.rank),
                      rankIntensityClass(credential.game, credential.rank),
                    )}
                  >
                    {credential.rank}
                  </span>
                  <VerifiedSeal size={22} breathe={false} />
                </div>
                {credential.verifiedAt && (
                  <p
                    suppressHydrationWarning
                    className="mt-2 font-mono text-micro tracking-wide text-faint uppercase"
                  >
                    confirmed {timeAgo(credential.verifiedAt)}
                  </p>
                )}
              </div>
            ))}
          </div>

          <div className="slab mt-7 space-y-1.5 px-3 py-2.5">
            <Spec label="Checked by">A person, against a screenshot</Spec>
            <Spec label="On Rankvow since">
              {new Date(card.memberSince).getFullYear()}
            </Spec>
          </div>
        </Record>

        <div
          className="rise mt-8 text-center"
          style={{ "--d": "160ms" } as CSSProperties}
        >
          <p className="text-body text-muted">
            Rankvow checks every rank by hand, then puts you in front of players
            who actually reply.
          </p>
          <div className="mt-5 flex justify-center">
            <ButtonLink href="/signup" size="lg" className="min-w-52">
              Get your own card
            </ButtonLink>
          </div>
        </div>
      </main>
    </>
  );
}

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

export async function generateMetadata({
  params,
}: PageProps<"/p/[username]">): Promise<Metadata> {
  const { username } = await params;
  const card = await getPublicCard(username);

  if (!card) return { title: "Card not found" };

  const top = card.credentials[0];
  const description = `${card.username} is verified ${top.rank} in ${top.game} on Rankvow — rank checked by a human, not self-declared.`;

  return {
    title: `${card.username} — verified ${top.rank}`,
    description,
    openGraph: {
      title: `${card.username} · verified ${top.rank}`,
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
export default async function PublicCardPage({ params }: PageProps<"/p/[username]">) {
  const { username } = await params;
  const card = await getPublicCard(username);

  if (!card) notFound();

  const top = card.credentials[0];

  return (
    <>
      <Backdrop />

      <main className="mx-auto flex min-h-dvh w-full max-w-lg flex-col justify-center px-5 py-12">
        <Link href="/" className="rise mb-8 self-start">
          <Logo />
        </Link>

        <Record className="rise p-6 pl-7" spineColor={tierColor(top.game, top.rank)}>
          <div className="flex items-start gap-4">
            <Avatar url={card.avatarUrl} username={card.username} size={64} />
            <div className="min-w-0 flex-1">
              <p className="font-mono text-micro tracking-[0.28em] text-faint uppercase">
                Verified player
              </p>
              <p className="mt-1 truncate font-display text-title leading-tight font-bold text-paper">
                {card.username}
              </p>
            </div>
            <VerifiedSeal size={40} />
          </div>

          <div className="mt-7 border-t border-line pt-6">
            <p className="font-mono text-micro tracking-[0.28em] text-faint uppercase">
              {top.game}
            </p>
            <p
              className={clsx(
                "mt-1.5 font-display text-mega leading-none font-bold tracking-tight tabular",
                rankIntensityClass(top.game, top.rank),
              )}
            >
              {top.rank}
            </p>
          </div>

          {card.credentials.length > 1 && (
            <div className="mt-6 space-y-2 border-t border-line pt-5">
              <p className="font-mono text-micro tracking-[0.28em] text-faint uppercase">
                Also verified in
              </p>
              {card.credentials.slice(1).map((credential) => (
                <div
                  key={credential.game}
                  className="flex items-center gap-3 border border-line bg-ink/50 px-3 py-2"
                  style={
                    {
                      borderLeftWidth: 2,
                      borderLeftColor: tierColor(credential.game, credential.rank),
                    } as CSSProperties
                  }
                >
                  <GameGlyph game={credential.game} size={14} className="text-faint" />
                  <span className="font-mono text-micro tracking-[0.14em] text-muted uppercase">
                    {credential.game}
                  </span>
                  <span
                    className={clsx(
                      "ml-auto font-display text-body font-bold tabular",
                      rankIntensityClass(credential.game, credential.rank),
                    )}
                  >
                    {credential.rank}
                  </span>
                  <VerifiedSeal size={14} breathe={false} />
                </div>
              ))}
            </div>
          )}

          <div className="slab mt-6 space-y-1.5 px-3 py-2.5">
            <Spec label="Checked by">A person, against a screenshot</Spec>
            <Spec label="Confirmed">
              {top.verifiedAt ? (
                <span suppressHydrationWarning>{timeAgo(top.verifiedAt)}</span>
              ) : (
                "—"
              )}
            </Spec>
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

import Link from "next/link";

import { formatNight, nightState, type SquadNight } from "@/lib/nights";
import { tierColor } from "@/lib/ranks";
import { clsx } from "@/lib/clsx";
import { Avatar } from "@/components/Avatar";
import { GameGlyph } from "@/components/GameMark";
import { VerifiedSeal } from "@/components/ui/VerifiedSeal";
import { Record, Tag } from "@/components/ui/Record";
import { CountUp } from "@/components/ui/CountUp";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { joinNight, leaveNight } from "@/app/(app)/browse/night-actions";

/**
 * The Squad Night banner at the top of Browse.
 *
 * Its real job is the headcount. On a young board an empty listing page reads
 * as "nobody is here"; "14 going, 9 verified, Thursday 9PM" reads as "be here
 * on Thursday" — proof of life before anybody has posted anything.
 */
export function SquadNightCard({ night }: { night: SquadNight }) {
  const state = nightState(night.startsAt, night.endsAt);
  const going = night.attendees.length;

  return (
    <Record
      className="rise mb-6 p-4 pl-5"
      spineColor={
        state === "live" ? "var(--color-positive)" : "var(--color-accent)"
      }
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <Tag icon={<GameGlyph game={night.game} size={12} />} tone="accent">
          {night.game}
        </Tag>

        {state === "live" ? (
          <span className="inline-flex items-center gap-2 font-mono text-micro font-bold tracking-[0.2em] text-positive uppercase">
            <span className="size-1.5 rounded-full bg-positive shadow-[0_0_10px_var(--color-positive)]" />
            Live now
          </span>
        ) : (
          <span className="font-mono text-micro tracking-[0.2em] text-faint uppercase">
            Squad night
          </span>
        )}
      </div>

      <p className="mt-3 font-display text-title leading-tight font-bold text-paper">
        {night.title}
      </p>

      <p className="mt-1.5 font-mono text-micro tracking-[0.14em] text-muted uppercase">
        {formatNight(night.startsAt, night.endsAt)} · {night.city}
      </p>

      {night.note && (
        <p className="mt-3 border-l-2 border-accent/50 pl-3 text-body text-muted italic">
          {night.note}
        </p>
      )}

      {/* The headcount is the point of the whole feature. */}
      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-3 border-t border-line pt-4">
        <span className="flex items-center gap-2">
          <CountUp
            value={going}
            className="font-display text-display leading-none font-bold text-paper tabular"
          />
          <span className="font-mono text-micro tracking-[0.14em] text-faint uppercase">
            going
          </span>
        </span>

        {night.verifiedCount > 0 && (
          <span className="flex items-center gap-1.5">
            <VerifiedSeal size={16} breathe={false} />
            <span className="font-mono text-micro tracking-[0.14em] text-seal uppercase">
              <CountUp value={night.verifiedCount} /> verified
            </span>
          </span>
        )}

        {night.attendees.length > 0 && (
          <span className="flex -space-x-2">
            {night.attendees.slice(0, 6).map((attendee) => (
              <Link
                key={attendee.id}
                href={`/u/${attendee.username ?? ""}`}
                title={`${attendee.username ?? "unknown"} · ${attendee.rank ?? "Unranked"}`}
                className="transition-transform hover:-translate-y-0.5"
              >
                <span
                  className="block rounded-full"
                  style={{
                    boxShadow: `0 0 0 2px ${tierColor(night.game, attendee.rank)}`,
                  }}
                >
                  <Avatar
                    url={attendee.avatar_url}
                    username={attendee.username}
                    size={28}
                  />
                </span>
              </Link>
            ))}
            {night.attendees.length > 6 && (
              <span className="flex size-7 items-center justify-center rounded-full border border-line bg-ink-700 font-mono text-[0.625rem] text-muted tabular">
                +{night.attendees.length - 6}
              </span>
            )}
          </span>
        )}

        <span className="ml-auto">
          {night.going ? (
            <form action={leaveNight}>
              <input type="hidden" name="night_id" value={night.id} />
              <SubmitButton variant="ghost" size="sm" pendingLabel="Updating">
                ▸ You&apos;re in — drop out
              </SubmitButton>
            </form>
          ) : (
            <form action={joinNight}>
              <input type="hidden" name="night_id" value={night.id} />
              <SubmitButton size="sm" pendingLabel="Adding">
                {state === "live" ? "Join in" : "I'll be there"}
              </SubmitButton>
            </form>
          )}
        </span>
      </div>

      {going === 0 && (
        <p className={clsx("mt-3 text-caption text-muted")}>
          Nobody has said they&apos;re coming yet. Be the first — a night with
          names on it fills up far faster.
        </p>
      )}
    </Record>
  );
}

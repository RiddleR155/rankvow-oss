import type { Metadata } from "next";
import Link from "next/link";

import { requireAdmin } from "@/lib/auth";
import { formatNight, nightState } from "@/lib/nights";
import type { SquadNightRow } from "@/lib/database.types";
import {
  BlankRecord,
  Record,
  ScreenHeader,
  Slab,
  Spec,
  Tag,
} from "@/components/ui/Record";
import { GameGlyph } from "@/components/GameMark";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { deleteNight } from "./actions";
import { NightForm } from "./NightForm";

export const metadata: Metadata = { title: "Squad nights" };

export default async function NightsPage() {
  const { supabase } = await requireAdmin();

  const { data } = await supabase
    .from("squad_nights")
    .select("*")
    .gte("ends_at", new Date().toISOString())
    .order("starts_at", { ascending: true });

  const nights = (data ?? []) as SquadNightRow[];

  return (
    <div>
      <ScreenHeader
        kicker="Admin"
        title="Squad nights"
        subtitle="Concentrate a thin board into one window. Density is what makes it look alive."
      />

      <p className="mb-6 font-mono text-micro tracking-wide text-faint uppercase">
        <Link href="/admin" className="text-accent-lite hover:underline">
          ← Verification queue
        </Link>
      </p>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <Record className="p-5 pl-6">
          <p className="mb-5 font-mono text-micro tracking-[0.28em] text-accent uppercase">
            Schedule one
          </p>
          <NightForm />
        </Record>

        <div className="space-y-4">
          {nights.length === 0 ? (
            <BlankRecord
              title="Nothing scheduled"
              body="Pick one evening a week and announce it. Twenty players in one window beat two hundred spread across seven."
            />
          ) : (
            nights.map((night, index) => {
              const state = nightState(night.starts_at, night.ends_at);
              return (
                <Record
                  key={night.id}
                  deal={index * 80}
                  className="p-4 pl-5"
                  spineColor={
                    state === "live"
                      ? "var(--color-positive)"
                      : "var(--color-accent)"
                  }
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <Tag
                      icon={<GameGlyph game={night.game} size={12} />}
                      tone="accent"
                    >
                      {night.game}
                    </Tag>
                    {state === "live" && (
                      <span className="font-mono text-micro font-bold tracking-[0.2em] text-positive uppercase">
                        Live now
                      </span>
                    )}
                  </div>

                  <p className="mt-3 font-display text-lead font-bold text-paper">
                    {night.title}
                  </p>

                  <Slab className="mt-3 space-y-1.5">
                    <Spec label="When">
                      {formatNight(night.starts_at, night.ends_at)}
                    </Spec>
                    <Spec label="City">{night.city}</Spec>
                  </Slab>

                  {night.note && (
                    <p className="mt-3 border-l-2 border-accent/50 pl-3 text-body text-muted italic">
                      {night.note}
                    </p>
                  )}

                  <form
                    action={deleteNight}
                    className="mt-4 border-t border-line pt-3.5"
                  >
                    <input type="hidden" name="night_id" value={night.id} />
                    <SubmitButton
                      variant="danger"
                      size="sm"
                      pendingLabel="Removing"
                    >
                      Cancel this night
                    </SubmitButton>
                  </form>
                </Record>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

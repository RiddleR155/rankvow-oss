import type { Metadata } from "next";
import Link from "next/link";

import { requireAdmin } from "@/lib/auth";
import {
  BlankRecord,
  Record,
  ScreenHeader,
  Slab,
  Spec,
  Tag,
} from "@/components/ui/Record";
import { GameGlyph } from "@/components/GameMark";
import { Input } from "@/components/ui/Field";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { revokeCredential } from "./actions";

export const metadata: Metadata = { title: "Disputed credentials" };

type Disputed = {
  user_id: string;
  username: string | null;
  game: string;
  rank: string | null;
  matched_count: number;
  below_count: number;
};

/**
 * Where post-match answers surface.
 *
 * A player appears once two distinct verified people who played with them said
 * they were well below their rank. That is enough to look at; it is not enough
 * to act, which is why nothing here happens on its own.
 */
export default async function StandingPage() {
  const { supabase } = await requireAdmin();

  const { data } = await supabase.rpc("disputed_credentials", {
    p_threshold: 2,
  });
  const rows = (data ?? []) as unknown as Disputed[];

  return (
    <div>
      <ScreenHeader
        kicker="Admin"
        title="Disputed credentials"
        subtitle="Players their own squadmates say are performing below the rank on their card."
      />

      <p className="mb-6 font-mono text-micro tracking-wide text-faint uppercase">
        <Link href="/admin" className="text-accent-lite hover:underline">
          ← Verification queue
        </Link>
      </p>

      {rows.length === 0 ? (
        <BlankRecord
          title="Nothing disputed"
          body="No credential has drawn enough post-match reports to look at. This only fills up once people are actually playing together."
        />
      ) : (
        <ul className="grid gap-4 xl:grid-cols-2">
          {rows.map((row, index) => (
            <li key={`${row.user_id}-${row.game}`}>
              <Record
                hover
                deal={index * 80}
                className="p-4 pl-5"
                spineColor="var(--color-danger)"
              >
                <Tag
                  icon={<GameGlyph game={row.game} size={12} />}
                  tone="accent"
                >
                  {row.game}
                </Tag>

                <p className="mt-3 font-display text-lead font-bold text-paper">
                  {row.username ?? "unknown"}
                </p>

                <Slab className="mt-3 space-y-1.5">
                  <Spec label="Card says">{row.rank ?? "—"}</Spec>
                  <Spec label="Played at rank">{row.matched_count}</Spec>
                  <Spec label="Well below">{row.below_count}</Spec>
                </Slab>

                <p className="mt-3 text-caption text-muted">
                  Counts are distinct verified players who actually matched with
                  them, so repeat games with one person cannot move the number.
                </p>

                <form
                  action={revokeCredential}
                  className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-3.5"
                >
                  <input type="hidden" name="user_id" value={row.user_id} />
                  <input type="hidden" name="game" value={row.game} />
                  <Input
                    name="note"
                    placeholder="Reason (shown to them)"
                    className="min-w-0 flex-1 py-1.5 text-caption"
                  />
                  <SubmitButton
                    variant="danger"
                    size="sm"
                    pendingLabel="Withdrawing"
                  >
                    Withdraw credential
                  </SubmitButton>
                </form>

                <p className="mt-3 font-mono text-micro tracking-wide text-faint uppercase">
                  <Link
                    href={`/u/${row.username ?? ""}`}
                    className="text-accent-lite hover:underline"
                  >
                    Open their profile
                  </Link>
                </p>
              </Record>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

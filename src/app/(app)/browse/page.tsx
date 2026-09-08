import type { Metadata } from "next";

import { requireProfile } from "@/lib/auth";
import { credentialKey, getVerifiedRankMap } from "@/lib/credentials";
import { getNextNight } from "@/lib/nights";
import { SquadNightCard } from "@/components/SquadNightCard";
import { OnlineNow } from "@/components/presence/OnlineNow";
import { GameRequestPanel } from "@/components/GameRequestPanel";
import { isGame, isSquadGame, rankIndex } from "@/lib/ranks";
import type { ResponseStatus } from "@/lib/database.types";
import { BlankRecord, ScreenHeader } from "@/components/ui/Record";
import { ButtonLink } from "@/components/ui/Button";
import { LfgCard, type LfgPostWithProfile } from "@/components/LfgCard";
import { LfgFilters } from "./LfgFilters";

export const metadata: Metadata = { title: "Browse" };

const POSTER_FIELDS =
  "id, username, avatar_url, rank, is_verified, city, mic_available, main_game";

function one(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function BrowsePage({
  searchParams,
}: PageProps<"/browse">) {
  const { supabase, user, profile } = await requireProfile();
  const filters = await searchParams;

  const requested = one(filters.game);
  // Default to whatever the viewer actually plays.
  const game = isGame(requested) ? requested : profile.main_game;
  const squad = isSquadGame(game);

  const rank = one(filters.rank);
  const when = one(filters.when);
  const mic = one(filters.mic);
  const language = one(filters.language);

  let query = supabase
    .from("lfg_posts")
    .select(`*, profile:profiles!lfg_posts_user_id_fkey(${POSTER_FIELDS})`)
    .eq("status", "open")
    .eq("game", game)
    .order("created_at", { ascending: false })
    .limit(50);

  // The generated *_idx columns mirror lib/ranks.ts per game, so a range check
  // is a plain integer comparison rather than anything clever here.
  const idx = rankIndex(game, rank);
  if (idx > 0) {
    query = query.lte("min_rank_idx", idx).gte("max_rank_idx", idx);
  }
  if (when === "now") query = query.eq("availability", "Now");
  if (when === "scheduled") query = query.neq("availability", "Now");
  if (squad && mic === "1") query = query.eq("mic_required", true);
  if (squad && mic === "0") query = query.eq("mic_required", false);
  if (language) query = query.in("language_pref", [language, "Any"]);

  const { data, error } = await query;
  const posts = (data ?? []) as unknown as LfgPostWithProfile[];

  /*
   * Verified credentials for every poster on screen. A player who has moved
   * their profile to the other game still keeps whatever a human confirmed
   * here, so their older listings stay credible.
   */
  const verifiedRanks = await getVerifiedRankMap(
    supabase,
    posts.map((post) => post.user_id),
  );

  // Which of these have I already asked to join?
  const responses = new Map<string, ResponseStatus>();
  if (posts.length > 0) {
    const { data: mine } = await supabase
      .from("lfg_responses")
      .select("lfg_post_id, status")
      .eq("responder_id", user.id)
      .in(
        "lfg_post_id",
        posts.map((post) => post.id),
      );

    for (const row of mine ?? []) {
      responses.set(row.lfg_post_id, row.status);
    }
  }

  const filtered = Boolean(rank || when || mic || language);

  // Density beats features on a young board: one scheduled window that people
  // commit to in advance is worth more than any amount of filtering.
  const night = await getNextNight(supabase, game, user.id);

  return (
    <div>
      <ScreenHeader
        kicker={`${posts.length} open ${posts.length === 1 ? "record" : "records"}`}
        title={squad ? "Open squads" : "Open challenges"}
        subtitle={`${game} · newest first`}
        action={
          <ButtonLink href="/create" size="sm">
            New listing
          </ButtonLink>
        }
      />

      <div className="max-w-3xl">
        <OnlineNow game={game} />

        {night && <SquadNightCard night={night} />}

        <LfgFilters
          game={game}
          myRank={game === profile.main_game ? profile.rank : null}
        />
      </div>

      {error && (
        <p className="mb-4 border border-danger/50 border-l-2 border-l-danger bg-danger/10 px-3.5 py-2.5 font-mono text-micro text-danger">
          Couldn&apos;t load listings: {error.message}
        </p>
      )}

      {posts.length === 0 ? (
        filtered ? (
          <BlankRecord
            title="Nothing matches those filters"
            body={`No open ${game} listing fits that rank, time or language right now. Widen the filters, or post your own and let people come to you.`}
            action={<ButtonLink href="/create">Post a listing</ButtonLink>}
          />
        ) : (
          <BlankRecord
            title={squad ? "No open squads yet" : "No open challenges yet"}
            body={
              squad
                ? "Nobody is looking for players at the moment. Post a listing with your rank range and availability — it takes about twenty seconds."
                : "Nobody is looking for a set right now. Post your rank range and when you're online — it takes about twenty seconds."
            }
            action={<ButtonLink href="/create">Post a listing</ButtonLink>}
          />
        )
      ) : (
        // Records tile into columns once there is room for them.
        <ul className="grid gap-4 lg:grid-cols-2 2xl:grid-cols-3">
          {posts.map((post, index) => (
            <li key={post.id}>
              <LfgCard
                post={post}
                isOwn={post.user_id === user.id}
                myResponse={responses.get(post.id)}
                deal={index * 80}
                verifiedRank={
                  verifiedRanks.get(credentialKey(post.user_id, post.game)) ??
                  null
                }
              />
            </li>
          ))}
        </ul>
      )}

      {/* Sits under the board on purpose: you notice your game is missing
          after you have looked for it, not before. */}
      <div className="mt-10 max-w-3xl">
        <GameRequestPanel />
      </div>
    </div>
  );
}

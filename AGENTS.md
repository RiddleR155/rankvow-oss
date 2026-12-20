<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:rankvow -->

# Rankvow

Read `README.md` before changing anything — especially **How the trust model
actually holds** and **Scope**.

Two rules that are easy to break by accident:

1. **Gold (`--color-seal`) is only ever used for verification.** If gold starts
   appearing on ordinary UI, the verified badge stops meaning anything at a
   glance, which is the product's entire pitch. Interactive elements use
   `--color-signal` (violet).
2. **`src/lib/ranks.ts` and `public.rank_index(game, rank)` in
   `supabase/migrations/0012_valorant.sql` must stay in lockstep.** The browse
   filters depend on generated rank index columns derived from the SQL function;
   changing one ladder without the other silently breaks filtering.
3. **Two energy levels, one hard boundary.** Marketing surfaces (landing,
   signup, login) are cinematic — animated backdrop, reticle cursor, entrance
   motion. Everything behind the login stays calm and low-cognitive-load. Never
   carry the backdrop, the cursor, or hero-scale motion into the app shell.
4. **Never ship real game footage.** Game assets belong to their respective rights holders. The hero backdrop is original canvas work and
   must stay that way.
5. **Games differ by mechanic, not by disabled fields.** Valorant is squads,
   Tekken is 1v1. Apex is a retired, compatibility-only game. Fields that don't apply are absent, not greyed out.
6. **Never render a poster's live profile rank under a post's game.** A
   profile carries one current game; a listing carries its own. Use
   `getVerifiedRankMap()` from `lib/credentials.ts` to answer "what has a human
   confirmed for this person, in THIS game" — live `profile.rank` is only valid
   while `profile.main_game` matches. Blending the two has already caused one
   production-visible bug (a Tekken rank on an Apex card).

   Credibility is per game and never expires on a game switch: credentials come
   from approved `rank_verifications` rows, latest per game.

Trust-bearing columns (`is_verified`, `is_admin`) are protected by a database
trigger, not by the UI. Keep it that way — do not "simplify" it into an
application-level check.

The feature list in README's Scope section is a constraint, not a backlog.

<!-- END:rankvow -->

# Rankvow

**Verified rank. Real matches.**

A PWA that helps verified players in Lahore find rank-appropriate people to
play with. Rank in this community is an unreliable signal — boosting is common
and normalised — so every rank on Rankvow is checked against a screenshot by a
human before it earns a seal.

Two games, two different mechanics on shared infrastructure:

- **Valorant** — team finding. Listings carry a slot count, mic matters
  mid-match, and one listing can fill with several people in a group thread.
- **Tekken 8** — 1v1 opponent finding. No slot count, mic is optional and only
  for arranging a set, and one accept closes the listing.

Next.js (App Router) · Supabase (Postgres, Auth, Storage, Realtime) · Tailwind CSS · Vercel.

## Project status

Rankvow is an early-stage community project. The initial audience is Lahore;
independent communities can run their own instance. Rank verification is
human-reviewed, and the software is not an official game service or a guarantee
of player skill.

Contributions are welcome once the public release is approved. See
[CONTRIBUTING.md](CONTRIBUTING.md) for local development and
[SECURITY.md](SECURITY.md) for responsible reporting.

---

## The loop this MVP delivers

```
Sign up → build profile → submit rank screenshot → (admin approves)
→ Verified ✓ → post or browse LFG listings → request to join
→ get accepted → chat in real time → squad plays off-platform
```

Nothing else. See [Scope](#scope) below.

---

## Setup

### Prerequisites

- Node.js 24 LTS and npm (Node's built-in TypeScript support runs the unit tests).
- A separate Supabase project you own for local development.
- Git.

Do not point a local development instance at the live Rankvow database.

### 1. Create the Supabase project

1. Create a project at [supabase.com](https://supabase.com) (free tier is enough).
2. Open **SQL Editor** and run, in order:
   - `supabase/migrations/0001_init.sql` — tables, enums, indexes
   - `supabase/migrations/0002_rls.sql` — functions, triggers, RLS, storage, realtime
   - `supabase/migrations/0003_tekken.sql` — second game, game-aware rank ladders
   - `supabase/migrations/0004_stale_posts.sql` — retires listings after a game switch
   - `supabase/migrations/0005_verify_any_game.sql` — verify either game, one pending each
   - `supabase/migrations/0006_verification_challenge.sql` — proof-of-liveness + duplicate hashes
   - `supabase/migrations/0007_safety.sql` — blocking and reporting
   - `supabase/migrations/0008_handles.sql` — contact handles, revealed on match
   - `supabase/migrations/0009_public_card.sql` — the public credential card
   - `supabase/migrations/0010_squad_nights.sql` — scheduled play windows
   - `supabase/migrations/0011_match_confirmations.sql` — post-match confirmation
   - `supabase/migrations/0012_valorant.sql` — Valorant and game requests
   - `supabase/migrations/0013_fix_challenge_expiry.sql` — restore challenge expiry

   Apply all thirteen migrations in numerical order to a fresh development
   project. Rehearse migration changes outside production; do not assume
   re-running migrations against existing production data is risk-free.
3. Under **Authentication → Providers → Email**, decide whether to require email
   confirmation. Keep email verification enabled for real deployments; configure
   the local and deployed callback URLs in Supabase Auth.

### 2. Point the app at it

```bash
cp .env.example .env.local
```

Fill in `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` from
**Project Settings → API**. Set `NEXT_PUBLIC_SITE_URL` to your own origin (for
local development, `http://localhost:3000`). The login screen explains if
configuration is missing. Use the public/publishable or anon client key only;
never expose a service-role key or commit `.env.local`.

### 3. Run it

```bash
npm ci && npm run dev
```

### 4. Make yourself the admin

Sign up and finish onboarding first, then run this in the SQL editor — it is the
only manual step, and it is deliberately manual:

```sql
update public.profiles set is_admin = true where username = 'your_username';
```

A **Queue** item appears in the navigation. That is the verification review
screen.

### 5. Deploy

Import the repo on Vercel, add the same two environment variables, and deploy.
Auto-deploy on push works out of the box — no build configuration needed.

---

## How the trust model actually holds

The verified seal is the whole product, so it is enforced in the database rather
than in the UI:

- **`is_verified` and `is_admin` are not user-writable.** RLS is row-level, not
  column-level, so a `before update` trigger on `profiles` reverts both columns
  on any self-update. A user who calls the API directly still cannot verify
  themselves.
- **Editing your own rank clears your seal.** The screenshot on file no longer
  proves the rank being displayed, so the same trigger sets `is_verified` back
  to false.
- **Only an admin can review.** `review_verification()` checks `is_admin()`
  before it writes. Approving sets the seal, the displayed rank *and* the
  profile's game — a submission carries its own game, and `profiles_rank_valid`
  checks the rank against `main_game`, so the two have to move together.
- **Verification is chosen per game, not inherited.** The verify form asks
  which game you are proving before anything else, and one submission per game
  may be pending at a time.
- **A screenshot alone proves nothing, so it carries a challenge.** The
  database mints a per-player, per-game code that expires in 30 minutes and a
  trigger stamps it onto the submission — the app never supplies it. Tekken
  puts the code in the profile comment. Valorant has no text on its career
  screen and its titles are owned items, so the code becomes the name of a
  crosshair profile — free text every account has, but on a different screen,
  which is why Valorant alone submits two shots. Requiring a current
  challenge makes reuse of old or borrowed screenshots harder, but it is not
  proof against manipulation or collusion.
- **Submitted screenshots are fingerprinted when supported.** An average
  hash is computed in the browser, so similar images may be flagged to the
  reviewer. A perceptual hash is a heuristic, not proof of ownership or
  tampering.
- **Blocking is enforced in RLS**, symmetric, and covers listings, join
  requests and messages alike. Reporting allows one open report per pair.
- **Contact handles are not public.** Discord/Steam/IGN live in their own table
  because RLS cannot hide columns, and are readable only by somebody who shares
  a chat thread with you — i.e. a match — and is not blocked.

None of the above catches boosting: a boosted account's rank is genuinely real,
so no screenshot check can ever see it. The one place boosting becomes visible
is when the person actually plays — which is what post-match confirmation asks
about.

- **One private question, two options.** An hour after a thread opens, each
  side is asked whether the other played at their rank. Deliberately not a
  rating: no stars, no score, nothing public. RLS shows an answer to its author
  and to admins, never to the person it is about, because a visible verdict
  makes the honest answer the socially expensive one.
- **Only verified players can answer**, only about somebody they actually
  shared a thread with, once per thread.
- **Nothing is revoked automatically.** Three friends could otherwise collude
  to strip a rival's seal. Two distinct verified dissenters raise a player in
  `/admin/standing`; a person still decides. Counts are of distinct raters, so
  repeat games with one person cannot move the number.
- **Posting requires a submitted verification for that same game.** The insert
  policy on `lfg_posts` requires a `rank_verifications` row whose `game`
  matches. Approval is *not* required — this nudges adoption without
  hard-blocking new players — but a Valorant screenshot never unlocks Tekken listings.
- **Switching your main game clears the seal on your *current* rank**, for the
  same reason changing your rank does — but it does not erase what you already
  proved. Credibility is per game: `getCredentials()` reads every approved
  `rank_verifications` row (latest per game), so a profile shows a verified
  Valorant rank and a verified Tekken rank side by side. Legacy Apex records
  remain in the database for compatibility but Apex is not selectable.
- **Chat is participant-only**, enforced by a `security definer` helper so the
  policy can check membership without recursing on itself.
- **Rank screenshots are private.** They live in a non-public bucket and are
  shown through short-lived signed URLs to their owner and the admin, nobody
  else.

Two server-side functions do the multi-row work atomically:
`accept_lfg_response()` (flip the request, find-or-create the thread, add both
participants, close the listing when the squad is full) and
`review_verification()`.

## Design

The app runs at two deliberately different energy levels.

**Marketing surfaces** — landing, signup, login. Cinematic and loud: a
full-bleed animated backdrop, a reticle cursor, staggered entrance motion, glow
on the hero. This is the only place that gets to show off.

The background is an **original looping video** — radar sweep, ping rings,
particle field, perspective HUD grid, in navy and amber. Game footage and marks belong to their respective rights holders; using it on a live product is a
real legal exposure, and a wallpaper site is not a commercial licence. So the
loop is computed from scratch by `scripts/generate-hero-video.mjs`, which
evaluates each frame as a distance field and pipes raw RGB straight into
ffmpeg:

```bash
npm run video
```

That writes `public/media/hero-loop.{webm,mp4}` plus a poster frame. Every
animation completes a whole number of cycles across the 8-second loop, so it
repeats with no seam. Reduced-motion visitors and browsers that refuse autoplay
get the poster, which is the same artwork.

Note that `/media` is excluded from the auth proxy: the login page's video is
fetched by a logged-out visitor, so anything under it must bypass the redirect
or the browser gets HTML where it expected a video.

The reticle cursor (`components/marketing/Reticle.tsx`) mounts only on
`(hover: hover) and (pointer: fine)` and only when the visitor has not asked for
reduced motion. It is never mounted inside the app shell — verification upload
and chat are precision work where a replaced cursor is a liability.

**Product surfaces** — everything behind the login. Calm, clear, low
cognitive load. Someone here is trying to get something done, not be
entertained. Marketing-page intensity must not leak across that boundary.

- **Ink-black paper, one electric violet.** Page `#08080C`, surfaces `#0E0E15`
  / `#16161F`, rules `#262633`, text `#F4F4F7` / `#9A9AAE`. Violet `#8B5CF6`
  carries brand, buttons, links, tabs and active states.
- **The record is the signature surface.** Every card is an ID card: the
  top-right corner is cut away with `clip-path`, a hairline traces the cut, and
  a tier-coloured spine runs down the left edge. Buttons and chips carry the
  same clipped corners, so the shape language is consistent everywhere.
- **Three typefaces with distinct jobs.** Space Grotesk for display and ranks,
  Inter for prose, JetBrains Mono for every label, kicker, tag and datasheet
  row. The mono is what gives the screens their instrument-readout voice.
- **Datasheet rows, not chip soup.** Availability, range, voice and language
  are monospace key/value pairs with dotted leaders (`.spec`), which reads far
  denser and more deliberate than a pile of pills.
- **Rank intensity is meaningful.** Plain, then a glow, then a static foil
  gradient, then a *moving* foil at the very top of each ladder. Valorant turns up
  at Diamond and peaks at Immortal/Radiant; Tekken at the Ruler tiers, peaking
  from Tekken King up. See `rankIntensity()` in `src/lib/ranks.ts`.
- **The stamp stays gold.** Everything interactive is violet, so gold is
  unmistakably the trust marker. It is drawn as a rubber-stamp impression —
  a broken ring around a rotated plate — breathes on a ~2.8s cycle, and hits
  the page with a scale-and-rotate when a verification is approved.
- **The shell is full-bleed.** The nav rail sits against the left edge like a
  real sidebar; the content column takes everything left over, capped at
  `max-w-7xl` and centred. Centring the *whole* shell used to leave a dead
  gutter beside the rail.
- **Screens use the width they are given.** Listings, chat threads and the
  admin queue tile into two columns from `lg` and three from `2xl`; profile and
  verify split into a main column plus a rail (credentials, account, review
  status). Forms stay a readable centred column rather than stretching.
- **Presence is the one live thing.** The product exists to help somebody find
  people *tonight*, and nothing on screen used to suggest anybody was around.
  A Supabase Realtime presence channel — ephemeral, no table, no writes —
  drives a headcount in the rail, an "online now" panel on Browse filtered to
  the current game, and a live dot on avatars in listings, requests and chat.
  "Online" means *has the app open in front of them*: the tab going hidden
  untracks after a minute and coming back re-tracks, because an LFG board where
  half the green dots are asleep is worse than no dots at all.
- **Motion on every screen.** Sections rise 14px on load; records *deal* in
  from the left, 80ms apart; the game tabs slide a marker between positions;
  buttons take a diagonal light sweep on hover; loading states are sweeping
  skeletons shaped like real records.

## Layout

```
src/app/(auth)/          login, signup
src/app/onboarding/      one-time profile setup
src/app/(app)/           the app shell + navigation
  browse/                LFG listings and filters
  create/                post a listing
  requests/              incoming and outgoing join requests
  chat/[threadId]/       realtime thread
  profile/               own profile + edit
  u/[username]/          someone else's profile
  verify/                submit a rank screenshot, see status
  admin/                 verification queue (admin only)
src/components/          design system + shared UI
src/lib/                 supabase clients, auth helpers, ranks, types
supabase/migrations/     the schema — source of truth
```

### Cards must never blend post data with live profile data

A listing card reads from two sources, and mixing them is how a Tekken rank
once appeared on an Apex card:

- `post.game`, `post.min_rank`, `post.max_rank` — frozen at creation, always
  correct for that listing
- `profile.rank`, `profile.is_verified` — live, and tied to whatever game the
  poster plays *now*

`LfgCard` therefore shows the poster's rank and seal only while
`profile.main_game === post.game`. On top of that, switching your main game
retires your open listings for the old one (`0004_stale_posts.sql`), because
that listing is no longer relevant to the player’s current game.

`src/lib/ranks.ts` and the two-argument `rank_index(game, rank)` SQL function in
`0012_valorant.sql` must stay in lockstep (the earlier migrations are history): browse filtering uses generated
`min_rank_idx` / `max_rank_idx` columns derived from that function.

Tekken reshuffles its ranked ladder between seasons. Only tier **names** are
stored — never point thresholds — so a season change means editing
`TEKKEN_RANKS` in `src/lib/ranks.ts` and the matching array in the SQL function,
and nothing else.

## Scripts

```bash
npm run dev      # dev server
npm run build    # production build (also typechecks)
npm run lint     # eslint
npm test         # dependency-free rank, challenge and hash regression tests
npm run icons    # regenerate PWA icons from the ping mark
npm run video    # re-render the hero loop (optional; ffmpeg-static required)
```

## Scope

Deliberately excluded, and not to be added without a decision to widen the
product: content feed or clips, likes/comments/follows, communities or servers,
voice or video, teammate ratings, multiple games in the UI, AI match scoring,
tournaments, automated rank checking via API, notification infrastructure, and
payments.

Adding Tekken 8 meant a second game inside the existing loop. It did not
reopen scope on anything else, and a third game would be the same shape: a new
rank ladder, a new entry in `GAMES`, and whatever mechanic differences that
game genuinely needs — never a generic form with irrelevant fields greyed out.


## License and external assets

The repository is being prepared for an open-source release. MIT is the
proposed license for original source code and documentation, pending owner
approval; the proposed text is in [docs/LICENSE-MIT.proposed.txt](docs/LICENSE-MIT.proposed.txt).
No public license has been activated by this preparation branch. Game names,
brand marks, third-party components and externally sourced media are not
licensed by the project's proposed MIT terms. See
[THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) and the
[public-release checklist](docs/RELEASE_CHECKLIST.md).

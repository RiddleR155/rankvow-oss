# Contributing to Rankvow

Rankvow matches verified players according to game-specific team or opponent requirements. Please keep changes within the [documented product scope](README.md#scope).

## Get started

1. Fork or clone the repository once it is publicly available.
2. Use Node.js 24 LTS and its bundled npm.
3. Run `npm ci`, copy `.env.example` to `.env.local`, and create a separate Supabase project following the README.
4. Apply migrations 0001 through 0013 in order. Use only synthetic profiles and screenshots; never connect local development to the live instance.
5. Run `npm run dev`.

## Validate a change

Run these checks before requesting review:

```sh
npm test
npm run lint
npm run build
npm audit --omit=dev
```

The unit tests cover rank-ladder alignment, party sizes, verification challenge formatting and hash distances. They do not replace multi-account database and browser tests. For changes to the trust model, exercise registration, verification, request acceptance, blocking and private chat on a disposable Supabase project as both users and admin. Use `supabase/checks/cross_game_integrity.sql` when changing rank/game behavior.

## Submit a change

- Discuss larger features in an issue before implementation.
- Keep pull requests focused and describe what you changed and how you tested it.
- Update docs and regression tests together. For rank changes, update the TypeScript ladder and the current SQL definition in a new migration, not an already applied migration.
- Respect the privacy boundary: do not log secrets, upload users' evidence or paste production database records.
- Only submit work you are authorized to contribute. Do not include third-party game footage, unlicensed media or credentials.
- Report security issues privately, following [SECURITY.md](SECURITY.md), not as public issues.

The project is MIT-licensed. External contributions will be accepted after the owner approves public release.

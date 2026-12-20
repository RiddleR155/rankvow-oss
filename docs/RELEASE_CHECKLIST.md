# Public-release checklist

Keep the repository private until the owner approves release. Do not treat this checklist as a security certification.

## Verification

- [x] Install exact lockfile dependencies in a clean local test copy (Node 24.24; npm ci --ignore-scripts).
- [x] Validate the proposed source and lockfile locally: six unit tests passed, lint passed, production build passed with placeholder Supabase configuration, and npm audit returned zero known vulnerabilities. Repeat these checks at the final approved release commit.
- [ ] Verify all database migrations on a new, non-production Supabase project.
- [ ] Verify permissions as anonymous, unverified, verified and admin users: cross-game ranks, private evidence, chat, blocking/reporting, and contact-handle access.
- [ ] Test app flows on desktop/mobile using synthetic data and intended auth redirect URLs.

## Privacy and rights

- [ ] Check all refs, commit history and release artifacts for secrets, personal data and proprietary files; rotate any exposed credentials.
- [ ] Review commit author metadata and older removed media files. Obtain any necessary permissions or arrange a separately approved history cleanup.
- [ ] Confirm ownership and redistribution rights for source, generated assets and historical content. Review [third-party notices](../THIRD_PARTY_NOTICES.md).
- [ ] Obtain owner approval for the proposed MIT license and copyright attribution. Move the approved license text to root `LICENSE`, remove the draft status in the README, and re-review the final tree.
- [ ] Review private issues, pull requests, GitHub Actions logs, releases and repository settings; public visibility can expose historical information.
- [ ] Confirm that the production database, privileged keys and real user records will not be shared.

## Release and community

- [ ] Owner reviews and merges the release-preparation changes.
- [ ] Owner explicitly approves changing repository visibility to public.
- [ ] Enable appropriate repository security features and private vulnerability reporting; set description, topics and issue templates.
- [ ] Publish accurate setup instructions and invite genuine testers or contributors. Record real maintenance and adoption; do not create artificial activity.
- [ ] If applying to Codex for Open Source, submit accurate public repository and maintainer information. Do not represent unverified user counts or promise acceptance.

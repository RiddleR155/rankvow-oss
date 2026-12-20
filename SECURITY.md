# Security policy

Rankvow is an early-stage application. Security fixes target the current maintained branch; there is no commitment to support older releases at this stage.

## Report a vulnerability

Please report suspected vulnerabilities privately to the repository maintainer. If GitHub private vulnerability reporting is enabled, use the Security tab's private advisory report. Otherwise, ask the maintainer for a private reporting channel before sharing details.

Include the affected component, expected and observed behavior, reproduction steps on a test instance, and a suggested fix if you have one. Provide only synthetic or redacted data; do not disclose users' rank evidence, personal contact handles, tokens or passwords. Please coordinate disclosure with the maintainer rather than opening a public issue with exploit details.

## Deployment precautions

- Use an isolated Supabase instance for development and testing; never test against a live instance without authorization.
- Enable email confirmation and configure intended Auth redirect URLs.
- Apply the migrations in sequence and verify row-level security and storage policies with multiple test accounts.
- Only the public Supabase client key belongs in browser configuration. Keep privileged credentials server-side and outside version control.
- Review dependency advisories and run the unit tests, lint and production build before deploying.
- Inspect current and historical repository contents for confidential information and licensing restrictions before public release.

Rank verification and perceptual hashes are human-review aids, not guarantees of identity, account ownership, or player skill.

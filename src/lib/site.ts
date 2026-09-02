/**
 * The canonical origin this deployment is served from.
 *
 * Needed because the shared player card renders an OpenGraph image, and OG
 * image URLs must be absolute — a relative one is silently dropped by
 * WhatsApp and Discord, which is exactly where these cards get shared.
 *
 * Preference order matters. VERCEL_URL is per-deployment (rankvow-a1b2c3
 * .vercel.app), so a card shared from production would carry a preview URL
 * that outlives nothing. VERCEL_PROJECT_PRODUCTION_URL is the stable domain.
 * NEXT_PUBLIC_SITE_URL overrides both once there is a real domain.
 */
export function siteUrl(): URL {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL;
  if (explicit) return new URL(explicit);

  const production = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (production) return new URL(`https://${production}`);

  const deployment = process.env.VERCEL_URL;
  if (deployment) return new URL(`https://${deployment}`);

  return new URL("http://localhost:3000");
}

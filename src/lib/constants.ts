import type { PlatformType } from "@/lib/database.types";

export const PLATFORMS: PlatformType[] = ["PC", "PlayStation", "Xbox"];

export const LANGUAGES = ["Urdu", "English", "Roman Urdu"] as const;
export type Language = (typeof LANGUAGES)[number];

/** Language preference on an LFG post — one value, "Any" included. */
export const POST_LANGUAGES = ["Any", ...LANGUAGES] as const;

/**
 * Suggested windows. Free text is still accepted so people can type their own —
 * these exist only to make the common case one tap.
 */
export const AVAILABILITY_WINDOWS = [
  "6PM–9PM",
  "9PM–12AM",
  "9PM–1AM",
  "12AM–3AM",
  "Weekends only",
] as const;

export const DEFAULT_COUNTRY = "Pakistan";
export const DEFAULT_CITY = "Lahore";

export const AVATARS_BUCKET = "avatars";
export const SCREENSHOTS_BUCKET = "rank-screenshots";

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB
export const ACCEPTED_IMAGE_TYPES = [
  "image/png",
  "image/jpeg",
  "image/webp",
] as const;

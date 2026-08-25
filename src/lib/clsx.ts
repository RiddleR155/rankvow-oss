type ClassValue = string | number | false | null | undefined;

/** Tiny class-name joiner — no dependency needed for what this app does. */
export function clsx(...values: ClassValue[]): string {
  return values.filter(Boolean).join(" ");
}

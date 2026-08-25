export type ActionState = {
  error?: string;
  message?: string;
  ok?: boolean;
};

export const idleState: ActionState = {};

/** Reads a trimmed string field, returning null when absent or empty. */
export function text(form: FormData, key: string): string | null {
  const value = form.get(key);
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export function bool(form: FormData, key: string): boolean {
  return form.get(key) === "on" || form.get(key) === "true";
}

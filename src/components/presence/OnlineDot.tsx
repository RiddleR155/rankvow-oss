"use client";

import { usePresence } from "@/components/presence/PresenceProvider";
import { clsx } from "@/lib/clsx";

/**
 * A live dot on somebody's avatar.
 *
 * Rendered from inside server components by dropping this client child next to
 * the avatar — it reads presence from context rather than taking a prop, so a
 * page does not have to thread "who is online" through every layer.
 */
export function OnlineDot({
  userId,
  className,
}: {
  userId: string | null | undefined;
  className?: string;
}) {
  const { isOnline } = usePresence();
  if (!userId || !isOnline(userId)) return null;

  return (
    <span
      title="Online now"
      className={clsx(
        "block size-2.5 rounded-full border-2 border-ink bg-positive",
        "shadow-[0_0_10px_var(--color-positive)]",
        className,
      )}
    />
  );
}

/** Avatar plus its live dot, positioned. */
export function WithOnlineDot({
  userId,
  children,
  className,
}: {
  userId: string | null | undefined;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span className={clsx("relative inline-flex shrink-0", className)}>
      {children}
      <OnlineDot userId={userId} className="absolute -right-0.5 -bottom-0.5" />
    </span>
  );
}

"use client";

import { usePresence } from "@/components/presence/PresenceProvider";
import { CountUp } from "@/components/ui/CountUp";

/** The live headcount in the nav rail. */
export function OnlineCount() {
  const { count } = usePresence();

  return (
    <span className="mt-6 flex items-center gap-2 px-3">
      <span
        className={
          count > 0
            ? "size-1.5 rounded-full bg-positive shadow-[0_0_10px_var(--color-positive)]"
            : "size-1.5 rounded-full bg-faint"
        }
      />
      <span className="font-mono text-micro tracking-[0.16em] text-faint uppercase tabular">
        <CountUp value={count} /> online
      </span>
    </span>
  );
}

import type { Metadata } from "next";

import { Logo } from "@/components/Logo";

export const metadata: Metadata = { title: "Offline" };

export default function OfflinePage() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-5 text-center">
      <div className="flex justify-center">
        <Logo />
      </div>
      <h1 className="mt-8 font-display text-title font-semibold tracking-tight text-paper">
        You&apos;re offline
      </h1>
      <p className="mt-2 text-body text-muted">
        Rankvow needs a connection to show live squads and messages. Reconnect
        and pull down to refresh.
      </p>
    </main>
  );
}

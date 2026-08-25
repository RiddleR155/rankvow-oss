"use client";

import { Button, ButtonLink } from "@/components/ui/Button";

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto max-w-md py-16 text-center">
      <h1 className="font-display text-title font-semibold tracking-tight text-paper">
        That didn&apos;t go through
      </h1>
      <p className="mt-2 text-body text-muted">
        {error.message || "Something broke on our side. Try again."}
      </p>
      <div className="mt-6 flex justify-center gap-3">
        <Button onClick={reset}>Try again</Button>
        <ButtonLink href="/browse" variant="secondary">
          Back to squads
        </ButtonLink>
      </div>
    </div>
  );
}

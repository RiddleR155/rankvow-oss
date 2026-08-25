import { ButtonLink } from "@/components/ui/Button";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-md py-16 text-center">
      <h1 className="font-display text-title font-semibold tracking-tight text-paper">
        Not found
      </h1>
      <p className="mt-2 text-body text-muted">
        That player, listing or conversation isn&apos;t here — or isn&apos;t
        yours to see.
      </p>
      <div className="mt-6 flex justify-center">
        <ButtonLink href="/browse">Back to squads</ButtonLink>
      </div>
    </div>
  );
}

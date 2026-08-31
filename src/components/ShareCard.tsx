"use client";

import { useState } from "react";

import { Button } from "@/components/ui/Button";
import { Spec } from "@/components/ui/Record";

/**
 * Hand the player their own link.
 *
 * The card is the distribution mechanism, so getting the URL has to be one
 * tap. Falls back to a plain selectable field wherever the clipboard is
 * unavailable — insecure origins, older browsers, or a denied permission.
 */
export function ShareCard({ username }: { username: string }) {
  const [copied, setCopied] = useState(false);
  const [failed, setFailed] = useState(false);

  const path = `/p/${username}`;
  const url =
    typeof window === "undefined" ? path : `${window.location.origin}${path}`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setFailed(false);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      setFailed(true);
    }
  }

  return (
    <div>
      <p className="font-mono text-micro tracking-[0.28em] text-faint uppercase">
        Your card
      </p>
      <p className="mt-2 text-body text-muted">
        A public page showing only your verified ranks — no availability, no
        contact details. Paste it wherever you argue about rank.
      </p>

      <div className="slab mt-4 px-3 py-2.5">
        <Spec label="Link">{path}</Spec>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Button size="sm" onClick={copy}>
          {copied ? "Copied" : "Copy link"}
        </Button>
        <a
          href={path}
          target="_blank"
          rel="noreferrer"
          className="font-mono text-micro tracking-[0.16em] text-accent-lite uppercase hover:underline"
        >
          Preview
        </a>
      </div>

      {failed && (
        <input
          readOnly
          value={url}
          onFocus={(event) => event.currentTarget.select()}
          className="mt-3 w-full border border-line bg-ink/70 px-3 py-2 font-mono text-micro text-paper"
        />
      )}
    </div>
  );
}

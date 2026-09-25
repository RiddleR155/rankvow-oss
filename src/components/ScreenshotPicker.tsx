"use client";

import { useRef, useState } from "react";

import { createClient } from "@/lib/supabase/client";
import {
  ACCEPTED_IMAGE_TYPES,
  MAX_UPLOAD_BYTES,
  SCREENSHOTS_BUCKET,
} from "@/lib/constants";
import { averageHash } from "@/lib/image-hash";
import { Button } from "@/components/ui/Button";

/**
 * Uploads the rank screenshot to the private bucket and reports back the
 * storage path. The path — not a URL — is what the verification row stores;
 * viewers get a short-lived signed URL generated server-side.
 */
export function ScreenshotPicker({
  name = "screenshot_url",
  hashName = "screenshot_hash",
  game,
  purpose = "rank",
}: {
  name?: string;
  /** null for shots that are not checked against previous submissions. */
  hashName?: string | null;
  game: string;
  purpose?: "rank" | "challenge";
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [path, setPath] = useState("");
  const [hash, setHash] = useState("");
  const [preview, setPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onPick(file: File) {
    setError(null);

    if (
      !ACCEPTED_IMAGE_TYPES.includes(
        file.type as (typeof ACCEPTED_IMAGE_TYPES)[number],
      )
    ) {
      setError("Use a PNG, JPG or WebP screenshot.");
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setError("That image is over 5 MB.");
      return;
    }

    setBusy(true);
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setError("Your session expired. Log in again.");
      setBusy(false);
      return;
    }

    const ext = file.name.split(".").pop()?.toLowerCase() ?? "jpg";
    const objectPath = `${user.id}/${Date.now()}.${ext}`;

    const { error: uploadError } = await supabase.storage
      .from(SCREENSHOTS_BUCKET)
      .upload(objectPath, file, { contentType: file.type });

    if (uploadError) {
      setError(uploadError.message);
      setBusy(false);
      return;
    }

    setPath(objectPath);
    // Fingerprint travels with the submission so the reviewer is told when the
    // same picture has already been used on another account.
    setHash((await averageHash(file)) ?? "");
    setPreview(URL.createObjectURL(file));
    setBusy(false);
  }

  return (
    <div className="space-y-3">
      <input type="hidden" name={name} value={path} />
      {hashName && <input type="hidden" name={hashName} value={hash} />}
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED_IMAGE_TYPES.join(",")}
        className="sr-only"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void onPick(file);
        }}
      />

      {preview ? (
        <div className="overflow-hidden rounded-card border border-line bg-ink-700">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={preview} alt="Your rank screenshot" className="w-full" />
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="flex w-full flex-col items-center justify-center gap-2 rounded-card border border-dashed border-line bg-ink-700 px-4 py-10 text-center transition-colors hover:border-accent/45"
        >
          <span className="font-display text-body text-paper">
            {busy
              ? "Uploading…"
              : purpose === "challenge"
                ? "Upload your crosshair screen"
                : "Upload your rank screen"}
          </span>
          <span className="max-w-xs text-caption text-muted">
            {purpose === "challenge"
              ? "Show the crosshair profile name with today's code clearly visible."
              : game === "Tekken 8"
                ? "Show your player name, current rank, and today's challenge code."
                : "Show your player name and current rank on the Valorant career screen."}
          </span>
        </button>
      )}

      {preview && (
        <Button
          type="button"
          variant="secondary"
          size="sm"
          disabled={busy}
          onClick={() => inputRef.current?.click()}
        >
          Choose a different screenshot
        </Button>
      )}

      {error && <p className="text-caption text-danger">{error}</p>}
    </div>
  );
}

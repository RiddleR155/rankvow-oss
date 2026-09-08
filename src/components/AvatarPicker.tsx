"use client";

import { useRef, useState } from "react";

import { createClient } from "@/lib/supabase/client";
import {
  ACCEPTED_IMAGE_TYPES,
  AVATARS_BUCKET,
  MAX_UPLOAD_BYTES,
} from "@/lib/constants";
import { Avatar } from "@/components/Avatar";
import { Button } from "@/components/ui/Button";

/**
 * Uploads straight from the browser to Storage (the file never passes through
 * a Server Action, which keeps it off the 1 MB request body limit) and hands
 * the resulting public URL to the surrounding form as a hidden field.
 */
export function AvatarPicker({
  name = "avatar_url",
  initialUrl,
  username,
}: {
  name?: string;
  initialUrl?: string | null;
  username?: string | null;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [url, setUrl] = useState<string | null>(initialUrl ?? null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onPick(file: File) {
    setError(null);

    if (
      !ACCEPTED_IMAGE_TYPES.includes(
        file.type as (typeof ACCEPTED_IMAGE_TYPES)[number],
      )
    ) {
      setError("Use a PNG, JPG or WebP image.");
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
    const path = `${user.id}/avatar-${Date.now()}.${ext}`;

    const { error: uploadError } = await supabase.storage
      .from(AVATARS_BUCKET)
      .upload(path, file, { upsert: true, contentType: file.type });

    if (uploadError) {
      setError(uploadError.message);
      setBusy(false);
      return;
    }

    const { data } = supabase.storage.from(AVATARS_BUCKET).getPublicUrl(path);
    setUrl(data.publicUrl);
    setBusy(false);
  }

  return (
    <div className="flex items-center gap-4">
      <input type="hidden" name={name} value={url ?? ""} />
      <Avatar url={url} username={username} size={56} />

      <div className="min-w-0">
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
        <Button
          type="button"
          variant="secondary"
          size="sm"
          disabled={busy}
          onClick={() => inputRef.current?.click()}
        >
          {busy ? "Uploading…" : url ? "Change photo" : "Upload photo"}
        </Button>
        {error ? (
          <p className="mt-1.5 text-caption text-danger">{error}</p>
        ) : (
          <p className="mt-1.5 text-caption text-muted">
            PNG, JPG or WebP. Max 5 MB.
          </p>
        )}
      </div>
    </div>
  );
}

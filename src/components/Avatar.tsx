import Image from "next/image";

import { clsx } from "@/lib/clsx";

export function Avatar({
  url,
  username,
  size = 40,
  className,
}: {
  url?: string | null;
  username?: string | null;
  size?: number;
  className?: string;
}) {
  const initials = (username ?? "?").slice(0, 2).toUpperCase();

  return (
    <span
      className={clsx(
        "relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-line bg-ink-700",
        className,
      )}
      style={{ width: size, height: size }}
    >
      {url ? (
        <Image
          src={url}
          alt=""
          width={size}
          height={size}
          className="size-full object-cover"
        />
      ) : (
        <span
          className="font-display font-medium text-muted"
          style={{ fontSize: Math.max(10, size * 0.36) }}
        >
          {initials}
        </span>
      )}
    </span>
  );
}

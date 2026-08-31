import { ImageResponse } from "next/og";

import { getPublicCard } from "@/lib/card";
import { rankIntensity, tierColor } from "@/lib/ranks";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "Rankvow verified card";

/**
 * The link preview.
 *
 * This is the actual marketing asset: when somebody drops their card into a
 * Discord server, this is what everybody sees without clicking. So it leads
 * with the rank and the stamp and says who checked it.
 *
 * Drawn with plain layout primitives — `next/og` runs Satori, which supports a
 * flexbox subset rather than the app's CSS, so the record silhouette is
 * rebuilt here rather than reused.
 */
export default async function Image({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  const card = await getPublicCard(username);

  const INK = "#08080C";
  const PAPER = "#F4F4F7";
  const MUTED = "#9A9AAE";
  const FAINT = "#5F5F73";
  const ACCENT = "#8B5CF6";
  const GOLD = "#FFC53D";

  if (!card) {
    return new ImageResponse(
      (
        <div
          style={{
            width: "100%",
            height: "100%",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: INK,
            color: PAPER,
            fontSize: 52,
            fontWeight: 700,
          }}
        >
          Rankvow
        </div>
      ),
      size,
    );
  }

  const top = card.credentials[0];
  const spine = tierColor(top.game, top.rank);
  const elite = rankIntensity(top.game, top.rank) === "elite";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          background: INK,
          backgroundImage:
            "radial-gradient(circle at 12% 0%, rgba(139,92,246,0.30), transparent 55%)",
          padding: 64,
        }}
      >
        {/* The spine, at poster scale. */}
        <div style={{ width: 10, background: spine, marginRight: 48 }} />

        <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <div
              style={{
                fontSize: 22,
                letterSpacing: 8,
                color: ACCENT,
                textTransform: "uppercase",
              }}
            >
              Rankvow · verified player
            </div>
          </div>

          <div
            style={{
              fontSize: 64,
              fontWeight: 700,
              color: PAPER,
              marginTop: 18,
              letterSpacing: -1,
            }}
          >
            {card.username}
          </div>

          <div
            style={{
              fontSize: 24,
              letterSpacing: 6,
              color: FAINT,
              textTransform: "uppercase",
              marginTop: 40,
            }}
          >
            {top.game}
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 28,
              marginTop: 8,
            }}
          >
            <div
              style={{
                fontSize: 116,
                fontWeight: 700,
                color: elite ? "#C4B5FD" : PAPER,
                letterSpacing: -3,
              }}
            >
              {top.rank}
            </div>

            {/* The stamp: a rotated plate inside a ring. */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                width: 84,
                height: 84,
                borderRadius: 999,
                border: `4px solid ${GOLD}`,
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  width: 46,
                  height: 46,
                  transform: "rotate(45deg)",
                  border: `4px solid ${GOLD}`,
                  borderRadius: 6,
                }}
              />
            </div>
          </div>

          <div style={{ display: "flex", marginTop: "auto", gap: 40 }}>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span style={{ fontSize: 18, letterSpacing: 4, color: FAINT }}>
                CHECKED BY
              </span>
              <span style={{ fontSize: 26, color: MUTED, marginTop: 6 }}>
                A person, against a screenshot
              </span>
            </div>

            {card.credentials.length > 1 && (
              <div style={{ display: "flex", flexDirection: "column" }}>
                <span style={{ fontSize: 18, letterSpacing: 4, color: FAINT }}>
                  ALSO VERIFIED IN
                </span>
                <span style={{ fontSize: 26, color: MUTED, marginTop: 6 }}>
                  {card.credentials
                    .slice(1)
                    .map((c) => `${c.game} ${c.rank}`)
                    .join("  ·  ")}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    ),
    size,
  );
}

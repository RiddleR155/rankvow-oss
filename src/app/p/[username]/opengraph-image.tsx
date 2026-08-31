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

  const count = card.credentials.length;
  const newest = card.credentials[0];

  // Every game gets the same treatment; only the type size steps down as more
  // credentials have to share the poster.
  const rankSize = count === 1 ? 116 : count === 2 ? 78 : 56;
  const gap = count === 1 ? 0 : 28;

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
          padding: 60,
        }}
      >
        <div
          style={{
            width: 10,
            background: tierColor(newest.game, newest.rank),
            marginRight: 44,
          }}
        />

        <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
          <div
            style={{
              fontSize: 21,
              letterSpacing: 8,
              color: ACCENT,
              textTransform: "uppercase",
            }}
          >
            {`Rankvow · verified in ${count} ${count === 1 ? "game" : "games"}`}
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 22,
              marginTop: 14,
            }}
          >
            <div
              style={{
                fontSize: 58,
                fontWeight: 700,
                color: PAPER,
                letterSpacing: -1,
              }}
            >
              {card.username}
            </div>

            {/* The stamp: a rotated plate inside a ring. */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                width: 66,
                height: 66,
                borderRadius: 999,
                border: `4px solid ${GOLD}`,
              }}
            >
              <div
                style={{
                  width: 36,
                  height: 36,
                  transform: "rotate(45deg)",
                  border: `4px solid ${GOLD}`,
                  borderRadius: 5,
                }}
              />
            </div>
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap,
              marginTop: 34,
            }}
          >
            {card.credentials.slice(0, 3).map((credential) => (
              <div
                key={credential.game}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  borderLeft: `4px solid ${tierColor(credential.game, credential.rank)}`,
                  paddingLeft: 22,
                }}
              >
                <div
                  style={{
                    fontSize: 21,
                    letterSpacing: 6,
                    color: FAINT,
                    textTransform: "uppercase",
                  }}
                >
                  {credential.game}
                </div>
                <div
                  style={{
                    fontSize: rankSize,
                    fontWeight: 700,
                    letterSpacing: -2,
                    color:
                      rankIntensity(credential.game, credential.rank) === "elite"
                        ? "#C4B5FD"
                        : PAPER,
                  }}
                >
                  {credential.rank}
                </div>
              </div>
            ))}
          </div>

          <div style={{ display: "flex", marginTop: "auto", flexDirection: "column" }}>
            <span style={{ fontSize: 17, letterSpacing: 4, color: FAINT }}>
              CHECKED BY
            </span>
            <span style={{ fontSize: 24, color: MUTED, marginTop: 6 }}>
              A person, against a screenshot
            </span>
          </div>
        </div>
      </div>
    ),
    size,
  );
}

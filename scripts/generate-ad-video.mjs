/**
 * Builds the Rankvow ad from the frames in scripts/ad/.
 *
 *   npm run ad
 *
 * HOW THE FRAMES GET HERE
 * -----------------------
 * scripts/ad/frames.html renders one 1080×1920 frame per `?f=N`, using the
 * product's own tokens so the ad and the landing page look like the same
 * thing. Rendering them in a browser rather than drawing them here buys real
 * type — Space Grotesk and JetBrains Mono, kerned properly — which is most of
 * what makes a still frame read as designed rather than generated.
 *
 * Serve the folder and capture each frame headlessly:
 *
 *   python -m http.server 4599
 *   msedge --headless=new --window-size=1080,1920 --virtual-time-budget=6000 \
 *     --screenshot=scripts/ad/out/f1.png "http://127.0.0.1:4599/scripts/ad/frames.html?f=1"
 *
 * WHY STILLS AND NOT GENERATED VIDEO
 * ----------------------------------
 * A gaming audience spots an AI cinematic immediately and discounts whatever
 * it is selling. Six composed frames with a slow push and clean cuts read as
 * deliberate, cost nothing, and every word in them is ours to change.
 *
 * ffmpeg-static is not a dependency; `npm run ad` fetches it on demand.
 */

import { spawn } from "node:child_process";
import { existsSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import ffmpegPath from "ffmpeg-static";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const FRAMES = join(ROOT, "scripts", "ad", "out");
const OUT_DIR = join(ROOT, "scripts", "ad");

const FRAME_COUNT = 6;
const FPS = 30;
/** Seconds each frame holds, before the overlap is subtracted. */
const HOLD = 3;
/** Crossfade length. Long enough to feel intentional, short enough to keep pace. */
const FADE = 0.5;

const paths = Array.from({ length: FRAME_COUNT }, (_, i) =>
  join(FRAMES, `f${i + 1}.png`),
);

const missing = paths.filter((p) => !existsSync(p));
if (missing.length > 0) {
  console.error("Missing frames:\n  " + missing.join("\n  "));
  console.error("\nCapture them first — see the comment at the top of this file.");
  process.exit(1);
}

mkdirSync(OUT_DIR, { recursive: true });

/**
 * A slow push on every frame.
 *
 * zoompan works per input frame, so a still has to be told how many output
 * frames to produce. Alternating the direction stops six pushes in a row from
 * feeling like a slideshow on rails.
 */
function push(index) {
  const frames = HOLD * FPS;
  const inward = index % 2 === 0;
  const z = inward
    ? `min(1+0.0009*on,1.09)`
    : `max(1.09-0.0009*on,1)`;
  return (
    `zoompan=z='${z}':d=${frames}:s=1080x1920:fps=${FPS}` +
    `:x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)'`
  );
}

const inputs = paths.flatMap((p) => ["-loop", "1", "-t", String(HOLD), "-i", p]);

const chains = paths.map((_, i) => `[${i}:v]${push(i)},setsar=1[v${i}]`);

// Each crossfade overlaps the two clips by FADE, so every clip after the
// first starts (HOLD - FADE) later than the one before it.
let filter = chains.join(";");
let last = "[v0]";
for (let i = 1; i < FRAME_COUNT; i += 1) {
  const offset = (i * (HOLD - FADE)).toFixed(2);
  const label = i === FRAME_COUNT - 1 ? "[out]" : `[x${i}]`;
  filter += `;${last}[v${i}]xfade=transition=fade:duration=${FADE}:offset=${offset}${label}`;
  last = label;
}

const output = join(OUT_DIR, "rankvow-ad.mp4");

const args = [
  "-y",
  ...inputs,
  "-filter_complex",
  filter,
  "-map",
  "[out]",
  "-c:v",
  "libx264",
  "-profile:v",
  "high",
  "-pix_fmt",
  "yuv420p",
  "-preset",
  "slow",
  "-crf",
  "20",
  "-movflags",
  "+faststart",
  "-r",
  String(FPS),
  output,
];

const proc = spawn(ffmpegPath, args, { stdio: ["ignore", "ignore", "pipe"] });

let stderr = "";
proc.stderr.on("data", (chunk) => {
  stderr += chunk;
});

proc.on("close", (code) => {
  if (code !== 0) {
    console.error(stderr.split("\n").slice(-25).join("\n"));
    process.exit(code ?? 1);
  }
  const seconds = FRAME_COUNT * HOLD - (FRAME_COUNT - 1) * FADE;
  console.log(`Wrote ${output} — ${seconds.toFixed(1)}s, 1080x1920`);
});

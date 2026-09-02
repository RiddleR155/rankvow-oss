/**
 * Renders Rankvow's original looping hero video and encodes it with ffmpeg.
 *
 *   npm run video
 *
 * ffmpeg-static is not a dependency of this project. It is an ~80MB binary
 * needed once, to produce files that are committed under public/media — so
 * carrying it in devDependencies made every deploy download it for nothing.
 * The npm script fetches it on demand instead.
 *
 * WHY THIS IS GENERATED RATHER THAN SOURCED
 * -----------------------------------------
 * Apex Legends and Tekken 8 footage belongs to EA/Respawn and Bandai Namco.
 * Using it on a live product is a real legal exposure, and "found it on a
 * wallpaper site" is not a commercial licence. Everything here is computed
 * from scratch, so the loop is ours outright — no attribution, no licence,
 * no takedown risk.
 *
 * HOW IT WORKS
 * ------------
 * Each frame is evaluated as a distance field: for every pixel we ask how far
 * it sits from the radar sweep, the ping rings and the HUD grid, then blend
 * violet light over ink-black. Clean anti-aliasing with no rasteriser,
 * and raw RGB frames are piped straight into ffmpeg — no intermediate PNGs.
 *
 * Every animation completes a whole number of cycles across the loop, so the
 * last frame flows back into the first with no visible seam.
 */
import { spawn } from "node:child_process";
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import ffmpegPath from "ffmpeg-static";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT_DIR = join(ROOT, "public", "media");

const W = 960;
const H = 540;
const FPS = 24;
const SECONDS = 8;
const FRAMES = FPS * SECONDS;

// Ink-black base, electric violet light. The app's token layer, exactly.
const BASE = [0x08, 0x08, 0x0c];
const DEEP = [0x0e, 0x0e, 0x18];
const GREEN = [139, 92, 246];
const GREEN_PALE = [196, 181, 253];

const ORIGIN_X = W * 0.18;
const ORIGIN_Y = H * 0.84;
const HORIZON = H * 0.58;
const MAX_R = Math.hypot(W, H) * 1.05;
const TAU = Math.PI * 2;

/** Soft peak wherever `value` lands near a whole number. */
function gridLine(value, softness) {
  const d = Math.abs(value - Math.round(value));
  return Math.exp(-((d / softness) ** 2));
}

/** Particles drift upward and wrap twice per loop, so the cycle is seamless. */
const PARTICLES = Array.from({ length: 90 }, (_, i) => {
  // Deterministic pseudo-random, so re-running produces an identical file.
  const r1 = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1;
  const r2 = Math.abs(Math.sin(i * 78.233) * 12345.6789) % 1;
  const r3 = Math.abs(Math.sin(i * 39.425) * 24634.6345) % 1;
  return { x0: r1 * W, y0: r2 * H, z: 0.35 + r3 * 0.65, sway: r1 * TAU };
});

function renderFrame(frameIndex, buffer) {
  const p = frameIndex / FRAMES;
  const sweepAngle = p * TAU;
  const scanY = ((p * 2) % 1) * (H + 300) - 150;

  for (let y = 0; y < H; y += 1) {
    // Row-constant terms, hoisted out of the inner loop.
    const dy = y - ORIGIN_Y;
    const belowHorizon = y > HORIZON;
    const t = belowHorizon ? (y - HORIZON) / (H - HORIZON) : 0;
    const depth = belowHorizon ? Math.sqrt(t) : 0;
    const horizontals = belowHorizon
      ? gridLine(depth * 7 - p * 2, 0.045) * (0.25 + depth * 0.75)
      : 0;
    const scan = Math.exp(-(((y - scanY) / 110) ** 2)) * 0.16;
    const vertical = y - HORIZON;

    for (let x = 0; x < W; x += 1) {
      const i = (y * W + x) * 3;

      // --- ground: navy with a slow vertical grade -----------------------
      const g = y / H;
      let r = BASE[0] + (DEEP[0] - BASE[0]) * g;
      let gr = BASE[1] + (DEEP[1] - BASE[1]) * g;
      let b = BASE[2] + (DEEP[2] - BASE[2]) * g;

      const dx = x - ORIGIN_X;
      const dist = Math.hypot(dx, dy);

      // --- violet light pooled around the radar origin --------------------
      let light = Math.exp(-((dist / (MAX_R * 0.55)) ** 2)) * 0.1;

      // --- HUD grid -------------------------------------------------------
      if (belowHorizon) {
        let grid = horizontals;
        // Perspective verticals: constant along each converging ray, so the
        // ray index is just the screen slope from the vanishing point.
        const u = (x - W * 0.5) / Math.max(vertical, 1);
        grid = Math.max(grid, gridLine(u * 3.2, 0.05) * (0.2 + depth * 0.8));
        light += grid * 0.16;
      }

      // --- radar sweep: a trailing wedge behind the leading edge -----------
      let ang = Math.atan2(dy, dx);
      if (ang < 0) ang += TAU;
      let delta = sweepAngle - ang;
      delta -= Math.floor(delta / TAU) * TAU;
      const falloff = dist < MAX_R ? 1 - dist / MAX_R : 0;
      light += Math.exp(-delta * 2.4) * 0.3 * falloff;
      // Leading edge, brighter and tight.
      light += Math.exp(-((delta / 0.02) ** 2)) * 0.35 * falloff;

      // --- ping rings ------------------------------------------------------
      for (let k = 0; k < 3; k += 1) {
        const ph = (p + k / 3) % 1;
        const ringR = ph * MAX_R;
        light += Math.exp(-(((dist - ringR) / 2.6) ** 2)) * (1 - ph) * 0.5;
      }

      // --- scanline ---------------------------------------------------------
      light += scan;

      // --- vignette, so hero text keeps its contrast ------------------------
      const vx = (x / W - 0.5) * 2;
      const vy = (y / H - 0.5) * 2;
      const vig = Math.max(0, 1 - (vx * vx + vy * vy) * 0.55);
      light *= 0.35 + vig * 0.65;

      const mix = Math.min(light, 1);
      const pale = Math.min(light * 0.55, 1);
      r += (GREEN[0] - r) * mix * 0.85 + (GREEN_PALE[0] - r) * pale * 0.15;
      gr += (GREEN[1] - gr) * mix * 0.85 + (GREEN_PALE[1] - gr) * pale * 0.15;
      b += (GREEN[2] - b) * mix * 0.85 + (GREEN_PALE[2] - b) * pale * 0.15;

      buffer[i] = r < 0 ? 0 : r > 255 ? 255 : r;
      buffer[i + 1] = gr < 0 ? 0 : gr > 255 ? 255 : gr;
      buffer[i + 2] = b < 0 ? 0 : b > 255 ? 255 : b;
    }
  }

  // --- particles, drawn into their own small bounding boxes ---------------
  for (const particle of PARTICLES) {
    const px = particle.x0 + Math.sin(particle.sway + p * TAU) * 14;
    const py = (((particle.y0 - p * H * 2) % H) + H) % H;
    const radius = particle.z * 1.9;
    const alpha = 0.16 + particle.z * 0.42;
    const span = Math.ceil(radius + 1.6);

    for (let oy = -span; oy <= span; oy += 1) {
      const y = Math.round(py) + oy;
      if (y < 0 || y >= H) continue;
      for (let ox = -span; ox <= span; ox += 1) {
        const x = Math.round(px) + ox;
        if (x < 0 || x >= W) continue;
        const d = Math.hypot(x - px, y - py);
        const cover = Math.max(0, Math.min(1, radius + 0.7 - d)) * alpha;
        if (cover <= 0) continue;
        const i = (y * W + x) * 3;
        buffer[i] += (GREEN_PALE[0] - buffer[i]) * cover;
        buffer[i + 1] += (GREEN_PALE[1] - buffer[i + 1]) * cover;
        buffer[i + 2] += (GREEN_PALE[2] - buffer[i + 2]) * cover;
      }
    }
  }
}

function encode(args, label) {
  return new Promise((resolve, reject) => {
    const proc = spawn(ffmpegPath, args, { stdio: ["pipe", "ignore", "pipe"] });
    let stderr = "";
    proc.stderr.on("data", (chunk) => {
      stderr += chunk.toString();
    });
    proc.on("error", reject);
    // The poster pass asks for a single frame, so ffmpeg closes the pipe long
    // before we stop writing. That EPIPE is expected, not a failure.
    proc.stdin.on("error", () => {});
    proc.on("close", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`${label} failed (${code}):\n${stderr.slice(-1500)}`));
    });

    const buffer = Buffer.alloc(W * H * 3);
    let frame = 0;

    const pump = () => {
      while (frame < FRAMES) {
        if (proc.stdin.destroyed || proc.stdin.writableEnded) return;
        renderFrame(frame, buffer);
        frame += 1;
        if (!proc.stdin.write(Buffer.from(buffer))) {
          proc.stdin.once("drain", pump);
          return;
        }
      }
      if (!proc.stdin.destroyed) proc.stdin.end();
    };

    pump();
  });
}

const input = [
  "-y",
  "-f", "rawvideo",
  "-pix_fmt", "rgb24",
  "-s", `${W}x${H}`,
  "-r", String(FPS),
  "-i", "pipe:0",
];

mkdirSync(OUT_DIR, { recursive: true });

console.log(`rendering ${FRAMES} frames at ${W}x${H}…`);

await encode(
  [
    ...input,
    "-an",
    "-c:v", "libx264",
    "-profile:v", "high",
    "-pix_fmt", "yuv420p",
    "-crf", "30",
    "-preset", "slow",
    "-movflags", "+faststart",
    join(OUT_DIR, "hero-loop.mp4"),
  ],
  "mp4",
);
console.log("wrote public/media/hero-loop.mp4");

await encode(
  [
    ...input,
    "-an",
    "-c:v", "libvpx-vp9",
    "-pix_fmt", "yuv420p",
    "-crf", "40",
    "-b:v", "0",
    "-row-mt", "1",
    "-deadline", "good",
    join(OUT_DIR, "hero-loop.webm"),
  ],
  "webm",
);
console.log("wrote public/media/hero-loop.webm");

// A poster frame so the first paint is never an empty rectangle, and so
// reduced-motion visitors still get the artwork.
await encode(
  [
    ...input,
    "-frames:v", "1",
    "-q:v", "5",
    join(OUT_DIR, "hero-poster.jpg"),
  ],
  "poster",
);
console.log("wrote public/media/hero-poster.jpg");

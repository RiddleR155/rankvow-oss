/**
 * Renders scripts/ad/motion.html into an mp4, one frame at a time.
 *
 *   npm run ad
 *
 * WHY FRAME-BY-FRAME AND NOT A SCREEN RECORDING
 * ---------------------------------------------
 * A recording captures whatever the machine managed that second — dropped
 * frames, GC pauses, a slow font. Here the page exposes seek(t) and every
 * visual property is a pure function of t, so the clock is held still, a frame
 * is taken, and the clock advances exactly 1/30s. The result is exact at any
 * frame rate, on any machine.
 *
 * Neither puppeteer-core nor ffmpeg is a dependency of this project — ffmpeg
 * alone is an ~80MB binary, and every deploy would pay for it. Install them
 * only when you actually render:
 *
 *   npm i --no-save ffmpeg-static puppeteer-core
 *
 * Edge ships with Windows, so nothing has to download a browser. Any
 * Chromium-family binary works — set AD_BROWSER to override.
 */

import { spawn } from "node:child_process";
import { existsSync, writeFileSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { renderSoundtrack, SAMPLE_RATE } from "./ad/soundtrack.mjs";
let puppeteer, ffmpegPath;
try {
  puppeteer = (await import("puppeteer-core")).default;
  ffmpegPath = (await import("ffmpeg-static")).default;
} catch {
  console.error(
    [
      "Missing render tools. They are deliberately not dependencies:",
      "",
      "  npm i --no-save ffmpeg-static puppeteer-core",
    ].join("\n"),
  );
  process.exit(1);
}

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const PAGE = join(ROOT, "scripts", "ad", "motion.html");
const OUT = join(ROOT, "scripts", "ad", "rankvow-ad.mp4");

const FPS = 30;
const WIDTH = 1080;
const HEIGHT = 1920;

const CANDIDATES = [
  process.env.AD_BROWSER,
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
].filter(Boolean);

const executablePath = CANDIDATES.find((p) => existsSync(p));
if (!executablePath) {
  console.error("No Chromium-family browser found. Set AD_BROWSER to one.");
  process.exit(1);
}

const browser = await puppeteer.launch({
  executablePath,
  headless: "new",
  args: [
    "--headless=new",
    "--hide-scrollbars",
    "--disable-gpu",
    "--force-device-scale-factor=1",
    `--window-size=${WIDTH},${HEIGHT}`,
  ],
});

const page = await browser.newPage();
await page.setViewport({ width: WIDTH, height: HEIGHT, deviceScaleFactor: 1 });
await page.goto(pathToFileURL(PAGE).href, { waitUntil: "networkidle0" });

// Google Fonts arrive over the network. Capturing before they land would bake
// the fallback face into the first second of the video.
await page.evaluate(() => document.fonts.ready);
await new Promise((r) => setTimeout(r, 400));

const duration = await page.evaluate(() => window.AD_DURATION);
const marks = await page.evaluate(() => window.AD_MARKS ?? {});
const total = Math.round(duration * FPS);

// The soundtrack is synthesised against the same cut list the picture uses, so
// every impact lands on the frame the scene changes rather than near it.
const PCM = join(ROOT, "scripts", "ad", ".soundtrack.pcm");
writeFileSync(PCM, renderSoundtrack(duration, marks));

const ffmpeg = spawn(ffmpegPath, [
  "-y",
  "-f",
  "image2pipe",
  "-framerate",
  String(FPS),
  "-i",
  "-",
  "-f",
  "s16le",
  "-ar",
  String(SAMPLE_RATE),
  "-ac",
  "2",
  "-i",
  PCM,
  "-c:a",
  "aac",
  "-b:a",
  "192k",
  "-shortest",
  "-c:v",
  "libx264",
  "-profile:v",
  "high",
  "-pix_fmt",
  "yuv420p",
  "-preset",
  "slow",
  "-crf",
  "19",
  "-movflags",
  "+faststart",
  "-r",
  String(FPS),
  OUT,
]);

let stderr = "";
ffmpeg.stderr.on("data", (c) => {
  stderr += c;
});

const done = new Promise((resolve, reject) => {
  ffmpeg.on("close", (code) =>
    code === 0
      ? resolve()
      : reject(new Error(stderr.split("\n").slice(-20).join("\n"))),
  );
});

process.stdout.write(`Rendering ${total} frames at ${FPS}fps…\n`);

for (let i = 0; i < total; i += 1) {
  await page.evaluate((t) => window.seek(t), i / FPS);
  const shot = await page.screenshot({ type: "png", optimizeForSpeed: true });

  if (!ffmpeg.stdin.write(shot)) {
    await new Promise((r) => ffmpeg.stdin.once("drain", r));
  }

  if (i % 60 === 0) {
    process.stdout.write(`  ${i}/${total}\n`);
  }
}

ffmpeg.stdin.end();
await browser.close();
await done;
rmSync(PCM, { force: true });

console.log(`Wrote ${OUT} — ${duration}s, ${WIDTH}x${HEIGHT}, ${FPS}fps`);

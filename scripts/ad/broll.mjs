/**
 * Stock footage behind the ad.
 *
 * WHY REAL FOOTAGE AND NOT AI VIDEO
 * ---------------------------------
 * The ad is about not having anyone to play with, and every version of it so
 * far contained no people at all — just type and boxes on black, which is why
 * it read cold. Footage of actual players fixes that. AI video was the other
 * option and is worse here: it still mangles hands and faces, and an ad is
 * exactly where that gets noticed. Pexels clips are real, 4K, and licensed for
 * commercial use.
 *
 * WHERE IT IS AND ISN'T USED
 * --------------------------
 * Only on the emotional beats — the loneliness at the top, the friends in the
 * middle, the city at the end. The scenes that carry information (the record,
 * the code, the feature cards) stay on clean black, because footage behind
 * small type is just noise. Feeling gets pictures; facts get quiet.
 *
 * Needs PEXELS_API_KEY in .env.local. Without it the render simply falls back
 * to the plain background, so nothing breaks.
 */

import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const CACHE = join(HERE, ".broll");

/**
 * Which scenes get footage, and what to look for.
 *
 * `at`/`until` come from the cut list in motion.html. `dim` is how far the
 * clip is pushed down so white type still reads over it — the information is
 * the point, the footage is atmosphere.
 */
export const SHOTS = [
  {
    at: 0.0,
    until: 4.5,
    query: "man playing computer game alone at night",
    dim: 0.62,
  },
  {
    at: 4.5,
    until: 9.0,
    query: "gaming setup neon lights keyboard",
    dim: 0.66,
  },
  { at: 9.0, until: 13.5, query: "frustrated gamer headset", dim: 0.68 },
  {
    at: 31.0,
    until: 34.5,
    query: "friends playing video games together",
    dim: 0.66,
  },
  { at: 38.0, until: 41.5, query: "esports team playing computer", dim: 0.66 },
  {
    at: 50.5,
    until: 54.0,
    query: "friends laughing playing games night",
    dim: 0.58,
  },
  { at: 54.0, until: 58.0, query: "city street night lights", dim: 0.7 },
];

export function hasKey() {
  return Boolean(readKey());
}

function readKey() {
  if (process.env.PEXELS_API_KEY) return process.env.PEXELS_API_KEY;
  const env = join(HERE, "..", "..", ".env.local");
  if (!existsSync(env)) return null;
  const line = readFileSync(env, "utf8")
    .split(/\r?\n/)
    .find((l) => l.startsWith("PEXELS_API_KEY="));
  return line ? line.slice("PEXELS_API_KEY=".length).trim() : null;
}

/** Portrait first, then whatever is closest — a landscape clip cropped to 9:16
 *  loses most of its frame, so it is a last resort rather than a default. */
function pickFile(files) {
  const usable = files.filter((f) => f.width && f.height && f.link);
  const portrait = usable.filter((f) => f.height > f.width);
  const pool = portrait.length ? portrait : usable;
  /* Big enough to crop from, small enough not to spend a minute downloading. */
  return (
    pool
      .filter((f) => f.height >= 1080)
      .sort((a, b) => a.height - b.height)[0] ??
    pool.sort((a, b) => b.height - a.height)[0]
  );
}

async function fetchClip(query, key) {
  mkdirSync(CACHE, { recursive: true });
  const id = createHash("sha1").update(query).digest("hex").slice(0, 12);
  const out = join(CACHE, `${id}.mp4`);
  if (existsSync(out)) return out;

  const url =
    "https://api.pexels.com/videos/search?per_page=8&size=medium" +
    `&orientation=portrait&query=${encodeURIComponent(query)}`;

  const res = await fetch(url, { headers: { Authorization: key } });
  if (!res.ok) throw new Error(`Pexels ${res.status} for "${query}"`);

  const body = await res.json();
  const videos = body.videos ?? [];
  if (videos.length === 0) return null;

  /* Longest clip wins: a scene runs three to four seconds and a one-second
     clip would have to loop, which always looks like a loop. */
  const video = [...videos].sort(
    (a, b) => (b.duration ?? 0) - (a.duration ?? 0),
  )[0];
  const file = pickFile(video.video_files ?? []);
  if (!file) return null;

  const data = Buffer.from(await (await fetch(file.link)).arrayBuffer());
  writeFileSync(out, data);
  return out;
}

/**
 * Build the background track: every shot cropped to 1080x1920, graded down,
 * and laid on black for the stretches that stay clean.
 */
export async function buildBackground(ffmpegPath, duration, outPath) {
  const key = readKey();
  if (!key) return null;

  const clips = [];
  for (const shot of SHOTS) {
    try {
      const file = await fetchClip(shot.query, key);
      if (!file) {
        console.log(`  ✗ ${shot.query}: no portrait clip found`);
        continue;
      }
      clips.push({ ...shot, file });
      console.log(`  ✓ ${shot.query}`);
    } catch (err) {
      console.log(`  ✗ ${shot.query}: ${err.message}`);
    }
  }
  if (clips.length === 0) return null;

  /* Build the timeline as an ordered list of segments and concat them.
   *
   * The first attempt overlaid each clip onto a full-length black bed with
   * enable='between(...)'. That looks right and is not: overlay pairs frames
   * from two streams, so a clip whose frames all sit near PTS 0 has nothing
   * left to give by the time its window opens, and only the shot starting at
   * zero ever appeared. Concat has no such coupling — every segment is simply
   * laid end to end, and a gap is an explicit piece of black. */
  const ordered = [...clips].sort((a, b) => a.at - b.at);
  const segments = [];
  let cursor = 0;

  for (const c of ordered) {
    if (c.at > cursor + 0.01) segments.push({ black: c.at - cursor });
    segments.push({ clip: c, length: c.until - c.at });
    cursor = c.until;
  }
  if (cursor < duration - 0.01) segments.push({ black: duration - cursor });

  const args = ["-y"];
  const parts = [];

  segments.forEach((seg, i) => {
    if (seg.black) {
      args.push(
        "-f",
        "lavfi",
        "-t",
        seg.black.toFixed(2),
        "-i",
        "color=c=#08080c:s=1080x1920:r=30",
      );
      parts.push(`[${i}:v]setsar=1,fps=30[s${i}]`);
      return;
    }

    const c = seg.clip;
    const len = seg.length.toFixed(2);
    args.push("-stream_loop", "-1", "-t", len, "-i", c.file);
    parts.push(
      `[${i}:v]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,` +
        `eq=brightness=${(-c.dim * 0.22).toFixed(3)}:saturation=0.6:contrast=1.05,` +
        `colorbalance=rs=-0.06:bs=0.16:gs=-0.04,` +
        `fade=t=in:st=0:d=0.5,fade=t=out:st=${(seg.length - 0.5).toFixed(2)}:d=0.5,` +
        `setsar=1,fps=30,trim=0:${len},setpts=PTS-STARTPTS[s${i}]`,
    );
  });

  parts.push(
    segments.map((_, i) => `[s${i}]`).join("") +
      `concat=n=${segments.length}:v=1:a=0[bg]`,
  );

  args.push(
    "-filter_complex",
    parts.join(";"),
    "-map",
    "[bg]",
    "-t",
    String(duration),
    "-c:v",
    "libx264",
    "-preset",
    "veryfast",
    "-crf",
    "20",
    "-pix_fmt",
    "yuv420p",
    "-r",
    "30",
    outPath,
  );

  const res = spawnSync(ffmpegPath, args, {
    encoding: "utf8",
    maxBuffer: 1 << 28,
  });
  if (res.status !== 0) {
    console.log(res.stderr?.split("\n").slice(-12).join("\n"));
    return null;
  }
  return outPath;
}

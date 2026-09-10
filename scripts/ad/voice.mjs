/**
 * The ad's voiceover.
 *
 * Microsoft's neural voices, reached through Edge's read-aloud endpoint —
 * genuinely free, no account and no API key, which is why this is wired in
 * rather than ElevenLabs. Requires `pip install edge-tts` once.
 *
 * WHY ONE CLIP PER LINE
 * ---------------------
 * Synthesising the whole script as a single file would leave the timing to
 * whatever pauses the model felt like. Instead each line is its own clip and
 * is placed at an exact second, so the voice lands with the cut it belongs to
 * rather than drifting further out of step as the ad goes on.
 *
 * Clips are cached by a hash of voice + rate + text, so re-rendering the video
 * after a visual change does not re-synthesise anything.
 */

import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const CACHE = join(HERE, ".vo");

const VOICE = "en-US-ChristopherNeural";
/* Slightly quick: ad reads flat at natural pace, and every line has a slot. */
const RATE = "+8%";

/**
 * The script. `at` is when the line starts, in seconds.
 *
 * Every line starts a beat after its cut so the picture lands first — the
 * viewer should see the change and then be told about it, never the reverse.
 * Lengths are budgeted against the gap to the next line at roughly three
 * words a second, which is what this voice does at +8%.
 */
/*
 * Some words are spelled for the ear rather than the page.
 *
 * "queue" came out as "kwe": the voice is reading English orthography, and
 * that word is a trap in it. "cue" is the same sound and reads correctly.
 * Changing voices does not help — every Edge voice shares one text-to-phoneme
 * frontend, so they all make the same mistake. The fix is always the spelling.
 */
export const SCRIPT = [
  { at: 0.55, text: "No friends to play ranked with?" },
  { at: 4.95, text: "Solo cue. Random teammates. Every single night." },
  { at: 9.45, text: "Or worse. Someone who bought their rank." },
  { at: 13.95, text: "Don't worry." },
  { at: 16.95, text: "Rank vow. Verified rank, real matches." },
  {
    at: 20.45,
    text: "We give you a code only you can use. Put it in game, send the screenshot.",
  },
  {
    at: 25.95,
    text: "Then a real person checks it. Not an A P I. Not an honour system.",
  },
  { at: 31.35, text: "See who's online right now." },
  { at: 34.95, text: "Tekken 8, one v one. Valorant, five stack." },
  { at: 38.45, text: "Squad Nights. Everyone turns up at once." },
  { at: 41.85, text: "After the match, both sides confirm." },
  { at: 44.85, text: "Your handles stay private until you match." },
  { at: 47.85, text: "And share your verified card." },
  { at: 50.85, text: "Find a squad. Make new friends. Play tonight." },
  { at: 54.35, text: "Rank vow dot ver sell dot app. It's free." },
];

function synthesise(text) {
  mkdirSync(CACHE, { recursive: true });
  const key = createHash("sha1")
    .update(`${VOICE}|${RATE}|${text}`)
    .digest("hex")
    .slice(0, 16);
  const mp3 = join(CACHE, `${key}.mp3`);

  if (!existsSync(mp3)) {
    const res = spawnSync(
      "python",
      [
        "-m",
        "edge_tts",
        "--voice",
        VOICE,
        "--rate",
        RATE,
        "--text",
        text,
        "--write-media",
        mp3,
      ],
      { encoding: "utf8" },
    );
    if (res.status !== 0 || !existsSync(mp3)) {
      throw new Error(
        `edge-tts failed for "${text.slice(0, 40)}…"\n` +
          `Install it once with: pip install edge-tts\n${res.stderr ?? ""}`,
      );
    }
  }
  return mp3;
}

/** Decode to raw mono float-friendly PCM at the given rate. */
function decode(ffmpegPath, mp3, rate) {
  const res = spawnSync(
    ffmpegPath,
    [
      "-v",
      "quiet",
      "-i",
      mp3,
      "-f",
      "s16le",
      "-ar",
      String(rate),
      "-ac",
      "1",
      "-",
    ],
    { maxBuffer: 1 << 28 },
  );
  if (res.status !== 0) throw new Error(`Could not decode ${mp3}`);
  return res.stdout;
}

/**
 * Build the whole voice track.
 *
 * Returns mono Float32 at `rate`, length `duration * rate`. Mono because a
 * voiceover belongs dead centre; widening it only makes it harder to hear
 * against music.
 */
export function renderVoice(ffmpegPath, duration, rate) {
  const total = Math.ceil(duration * rate);
  const track = new Float32Array(total);

  for (const line of SCRIPT) {
    const pcm = decode(ffmpegPath, synthesise(line.text), rate);
    const start = Math.floor(line.at * rate);
    const samples = Math.floor(pcm.length / 2);

    for (let i = 0; i < samples; i += 1) {
      const at = start + i;
      if (at >= total) break;
      /* 8ms ramps at both ends: edge-tts clips can start on a non-zero
         sample, which reads as a tick under a quiet music bed. */
      const ramp = Math.min(
        1,
        i / (rate * 0.008),
        (samples - i) / (rate * 0.008),
      );
      track[at] += (pcm.readInt16LE(i * 2) / 32768) * ramp;
    }
  }

  return track;
}

/**
 * How hard to pull the music down, per sample.
 *
 * Fast to duck and slow to recover, which is how a broadcast mix behaves: the
 * bed gets out of the way the instant a word starts and eases back rather than
 * pumping between syllables.
 */
export function duckEnvelope(voice, rate, depth = 0.34) {
  const env = new Float32Array(voice.length);
  const attack = Math.exp(-1 / (rate * 0.02));
  const release = Math.exp(-1 / (rate * 0.28));

  let follow = 0;
  for (let i = 0; i < voice.length; i += 1) {
    const level = Math.abs(voice[i]);
    follow =
      level > follow
        ? level + attack * (follow - level)
        : level + release * (follow - level);
    /* Anything above a whisper ducks fully; the curve between is gentle. */
    const amount = Math.min(1, follow * 9);
    env[i] = 1 - (1 - depth) * amount;
  }
  return env;
}

export const VOICE_NAME = VOICE;

/**
 * The ad's soundtrack, synthesised from scratch.
 *
 * WHY NOT A LIBRARY TRACK
 * -----------------------
 * The same reason the hero video is generated rather than sourced: a track
 * lifted from YouTube or a "free" pack is a licensing problem the day the ad
 * starts running, and Meta will flag it. Everything below is computed, so it
 * is ours outright — no attribution, no claim, no takedown.
 *
 * WHAT IT IS
 * ----------
 * A minor-key electronic bed at 128 BPM: sub bass on the root, a four-on-the-
 * floor kick, offbeat hats, and a slow pad on Am–F–C–G. On top of that, two
 * things that are placed rather than looped — a noise riser into every scene
 * change, and an impact on each one, so the picture and the sound cut together
 * instead of merely coexisting.
 *
 * Returns signed 16-bit stereo PCM at 44.1kHz, which ffmpeg takes on stdin.
 */

const RATE = 44100;
const BPM = 128;
const BEAT = 60 / BPM;
const BAR = BEAT * 4;

/** Am – F – C – G, one bar each, repeating. */
const PROGRESSION = [
  { bass: 55.0, chord: [220.0, 261.63, 329.63] }, // Am
  { bass: 43.65, chord: [174.61, 220.0, 261.63] }, // F
  { bass: 65.41, chord: [196.0, 261.63, 329.63] }, // C
  { bass: 49.0, chord: [196.0, 246.94, 293.66] }, // G
];

/* Deterministic noise: a rendered track should be identical every time. */
let seed = 0x9e3779b9;
function noise() {
  seed ^= seed << 13;
  seed ^= seed >>> 17;
  seed ^= seed << 5;
  seed |= 0;
  return (seed / 0x7fffffff) % 1;
}

/** Exponential decay envelope, 1 at t=0. */
const decay = (t, tau) => (t < 0 ? 0 : Math.exp(-t / tau));

/** Attack then decay, for anything that should not click on entry. */
function pluck(t, attack, tau) {
  if (t < 0) return 0;
  if (t < attack) return t / attack;
  return decay(t - attack, tau);
}

const saw = (phase) => 2 * (phase - Math.floor(phase + 0.5));
const sine = (phase) => Math.sin(phase * Math.PI * 2);

/**
 * @param {number} duration seconds
 * @param {{ hits?: number[], risers?: number[], dropAt?: number }} marks
 *   hits    — scene changes, each gets an impact
 *   risers  — a rise resolving at this time
 *   dropAt  — before this, drums stay out; the bed is pad and bass only
 */
export function renderSoundtrack(duration, marks = {}) {
  const hits = marks.hits ?? [];
  const risers = marks.risers ?? [];
  const dropAt = marks.dropAt ?? 0;

  const frames = Math.ceil(duration * RATE);
  const out = Buffer.alloc(frames * 4); // stereo, 2 bytes per sample

  for (let i = 0; i < frames; i += 1) {
    const t = i / RATE;
    const bar = Math.floor(t / BAR);
    const step = PROGRESSION[bar % PROGRESSION.length];
    const inBeat = t % BEAT;
    const beatIndex = Math.floor(t / BEAT);

    let left = 0;
    let right = 0;

    /* Sub bass — the floor everything else sits on. Slightly overdriven so it
       survives a phone speaker, which has no bottom end at all. */
    const bassEnv = 0.55 + 0.45 * decay(inBeat, 0.18);
    const bass = Math.tanh(sine(t * step.bass) * 1.6) * 0.34 * bassEnv;
    left += bass;
    right += bass;

    /* Pad — three detuned saws, filtered by simply keeping them quiet and
       letting the sub carry the weight. Panned slightly apart for width. */
    let padL = 0;
    let padR = 0;
    step.chord.forEach((f, n) => {
      const drift = 1 + (n - 1) * 0.0016;
      padL += saw(t * f * drift) * 0.06;
      padR += saw(t * f * (2 - drift)) * 0.06;
    });
    const padSwell = 0.6 + 0.4 * Math.sin((t / BAR) * Math.PI);
    left += padL * padSwell;
    right += padR * padSwell;

    if (t >= dropAt) {
      /* Kick — pitch drops from 130Hz to the root in 70ms, which is what makes
         it read as a kick rather than a low beep. */
      const k = t - beatIndex * BEAT;
      const kf = 45 + 85 * decay(k, 0.02);
      const kick = sine(beatIndex * BEAT * kf + k * kf) * decay(k, 0.09) * 0.5;
      left += kick;
      right += kick;

      /* Hats on the offbeat, alternating accent, panned narrow. */
      const half = t % (BEAT / 2);
      const eighth = Math.floor(t / (BEAT / 2));
      if (eighth % 2 === 1) {
        const h =
          noise() * decay(half, 0.012) * (eighth % 4 === 1 ? 0.1 : 0.06);
        left += h * 0.8;
        right += h;
      }
    }

    /* Risers — 1.2s of noise climbing into the cut, plus a tone sweeping up
       with it so the ear tracks the arrival rather than just the hiss. */
    for (const r of risers) {
      const d = t - (r - 1.2);
      if (d > 0 && d < 1.2) {
        const k = d / 1.2;
        const sweep = sine(t * (200 + 1400 * k * k)) * 0.05 * k * k;
        const hiss = noise() * 0.11 * k * k * k;
        left += sweep + hiss;
        right += sweep + hiss * 0.9;
      }
    }

    /* Impacts on every cut: a low thump under a short burst of air. */
    for (const h of hits) {
      const d = t - h;
      if (d >= 0 && d < 1.2) {
        const thump =
          sine(d * (38 + 60 * decay(d, 0.05))) * decay(d, 0.16) * 0.5;
        const air = noise() * decay(d, 0.09) * 0.13;
        const tail = sine(d * 110) * decay(d, 0.5) * 0.07;
        left += thump + air + tail;
        right += thump + air * 0.85 + tail;
      }
    }

    /* Fade the last bar so the loop does not end on a cliff. */
    const fade = t > duration - 1.6 ? Math.max(0, (duration - t) / 1.6) : 1;
    /* And ease in, so frame one is not a click. */
    const rise = Math.min(1, t / 0.6);

    const g = fade * rise * 0.82;
    const l = Math.max(-1, Math.min(1, Math.tanh(left * g)));
    const r2 = Math.max(-1, Math.min(1, Math.tanh(right * g)));

    out.writeInt16LE((l * 32767) | 0, i * 4);
    out.writeInt16LE((r2 * 32767) | 0, i * 4 + 2);
  }

  return out;
}

export const SAMPLE_RATE = RATE;

/**
 * The ad's soundtrack, synthesised from scratch.
 *
 * WHY NOT A LIBRARY TRACK
 * -----------------------
 * A track lifted from a "free" pack becomes a claim the day the ad starts
 * running, and Meta will flag it. Everything here is computed, so it is ours.
 * Dropping an mp3 at scripts/ad/music.mp3 replaces all of this, and a proper
 * track from Pixabay Music — free and licensed for commercial use, unlike
 * Suno's free tier — will beat it.
 *
 * WHAT CHANGED, AND WHY IT MATTERS
 * --------------------------------
 * The first version was harsh: naive saws, no filters, and a kick that
 * recomputed its phase every sample so it clicked. The second fixed the tone
 * but was still one four-bar loop repeated for fifty-eight seconds, which is
 * the difference between a bed and a track. This one has an arrangement that
 * follows the picture:
 *
 *   0.0   Intro      pad and sub only, filter almost shut. Nothing has
 *                    happened yet and the music should not pretend otherwise.
 *   13.5  Drop       "Don't worry." Drums and the motif arrive on the exact
 *                    frame the answer does.
 *   20.0  Verse      pulled back so the voiceover owns the middle.
 *   31.0  Groove     full kit under the feature run.
 *   44.5  Breakdown  drums out, motif alone. Contrast is what makes the last
 *                    section feel like a lift rather than more of the same.
 *   50.5  Lift       everything returns for "make new friends".
 *   56.5  Outro      filter closes.
 *
 * There is also a four-note motif rather than only an arpeggio, so the track
 * has something to remember, and a small reverb so it has room. Both are what
 * separates "electronic bed" from something that sounds written.
 *
 * Returns signed 16-bit stereo PCM at 44.1kHz.
 */

const RATE = 44100;
const BPM = 124;
const BEAT = 60 / BPM;
const BAR = BEAT * 4;

const N = {
  A1: 55.0,
  F1: 43.65,
  C2: 65.41,
  G1: 49.0,
  A3: 220.0,
  B3: 246.94,
  C4: 261.63,
  D4: 293.66,
  E4: 329.63,
  F4: 349.23,
  G4: 392.0,
  A4: 440.0,
  C5: 523.25,
  E5: 659.26,
};

/** Am – F – C – G. */
const PROG = [
  { root: N.A1, chord: [N.A3, N.C4, N.E4], arp: [N.A3, N.C4, N.E4, N.A4] },
  {
    root: N.F1,
    chord: [N.F4 / 2, N.A3, N.C4],
    arp: [N.F4 / 2, N.A3, N.C4, N.E4],
  },
  {
    root: N.C2,
    chord: [N.G4 / 2, N.C4, N.E4],
    arp: [N.C4, N.E4, N.G4 / 2, N.C5],
  },
  {
    root: N.G1,
    chord: [N.G4 / 2, N.B3, N.D4],
    arp: [N.G4 / 2, N.B3, N.D4, N.G4],
  },
];

/** The hook: four notes, one per bar, sitting above the chord. */
const MOTIF = [N.E5, N.C5, N.D4 * 2, N.C5];

/**
 * Sections, in order. `drums` and `motif` decide who is playing; `cut` is how
 * far open the filters sit, which is most of what makes a section feel like a
 * different place rather than the same loop at a different volume.
 */
const SECTIONS = [
  { at: 0.0, drums: 0, motif: 0, arp: 0, cut: 0.14, pad: 0.75 },
  { at: 13.5, drums: 1, motif: 1, arp: 0.8, cut: 1.0, pad: 1.0 },
  { at: 20.0, drums: 0.7, motif: 0.35, arp: 0.55, cut: 0.62, pad: 0.85 },
  { at: 31.0, drums: 1, motif: 0.75, arp: 0.9, cut: 0.92, pad: 0.95 },
  { at: 44.5, drums: 0, motif: 1, arp: 0.3, cut: 0.5, pad: 1.0 },
  { at: 50.5, drums: 1, motif: 1, arp: 1, cut: 1.0, pad: 1.0 },
  { at: 56.5, drums: 0.5, motif: 0.5, arp: 0.3, cut: 0.3, pad: 0.8 },
];

let seed = 0x9e3779b9;
function noise() {
  seed ^= seed << 13;
  seed ^= seed >>> 17;
  seed ^= seed << 5;
  seed |= 0;
  return seed / 0x80000000;
}

const TAU = Math.PI * 2;
const decay = (t, tau) => (t < 0 ? 0 : Math.exp(-t / tau));

/** Band-limited saw: a fixed partial count, so nothing aliases back down. */
function saw(phase, parts) {
  let s = 0;
  for (let h = 1; h <= parts; h += 1) s += Math.sin(TAU * phase * h) / h;
  return s * 0.55;
}

/** Two-pole state-variable low-pass; state is [low, band]. */
function svf(state, input, cutoff, q) {
  const f = 2 * Math.sin((Math.PI * Math.min(cutoff, RATE * 0.45)) / RATE);
  const high = input - state[0] - q * state[1];
  state[1] += f * high;
  state[0] += f * state[1];
  return state[0];
}

/** Section values, smoothed so a change is a transition and not a jolt. */
function sectionAt(t) {
  let cur = SECTIONS[0];
  let next = null;
  for (let i = 0; i < SECTIONS.length; i += 1) {
    if (t >= SECTIONS[i].at) {
      cur = SECTIONS[i];
      next = SECTIONS[i + 1] ?? null;
    }
  }
  /* Half a second of glide into each new section. */
  const k = Math.min(1, (t - cur.at) / 0.5);
  const prev = SECTIONS[SECTIONS.indexOf(cur) - 1] ?? cur;
  const mix = (a, b) => a + (b - a) * k;
  void next;
  return {
    drums: mix(prev.drums, cur.drums),
    motif: mix(prev.motif, cur.motif),
    arp: mix(prev.arp, cur.arp),
    cut: mix(prev.cut, cur.cut),
    pad: mix(prev.pad, cur.pad),
  };
}

export function renderSoundtrack(duration, marks = {}) {
  const hits = marks.hits ?? [];
  const risers = marks.risers ?? [];

  const frames = Math.ceil(duration * RATE);
  const out = Buffer.alloc(frames * 4);

  let kickPhase = 0,
    bassPhase = 0,
    subPhase = 0,
    arpPhase = 0,
    motifPhase = 0;
  const padPhase = [0, 0, 0];

  const fBass = [0, 0],
    fPadL = [0, 0],
    fPadR = [0, 0];
  const fArp = [0, 0],
    fHat = [0, 0],
    fClap = [0, 0],
    fMotif = [0, 0];

  /* Dotted-eighth delay on the melodic parts. */
  const dLen = Math.floor(BEAT * 0.75 * RATE);
  const dL = new Float32Array(dLen),
    dR = new Float32Array(dLen);
  let dIdx = 0;

  /* A small Schroeder reverb: four combs into two allpasses. Cheap, and the
     difference between a dry track and one that sounds like it is in a room. */
  const combLens = [1687, 1801, 1951, 2053];
  const combs = combLens.map((n) => ({ buf: new Float32Array(n), i: 0 }));
  const apLens = [389, 127];
  const aps = apLens.map((n) => ({ buf: new Float32Array(n), i: 0 }));

  function reverb(x) {
    let acc = 0;
    for (const c of combs) {
      const y = c.buf[c.i];
      c.buf[c.i] = x + y * 0.78;
      c.i = (c.i + 1) % c.buf.length;
      acc += y;
    }
    acc *= 0.25;
    for (const a of aps) {
      const y = a.buf[a.i];
      const v = acc + y * -0.6;
      a.buf[a.i] = v;
      a.i = (a.i + 1) % a.buf.length;
      acc = y + v * 0.6;
    }
    return acc;
  }

  let limiter = 1;

  for (let i = 0; i < frames; i += 1) {
    const t = i / RATE;
    const S = sectionAt(t);
    const bar = Math.floor(t / BAR);
    const step = PROG[bar % 4];
    const beatIndex = Math.floor(t / BEAT);
    const sinceKick = t - beatIndex * BEAT;

    const duck = 1 - 0.6 * S.drums * decay(sinceKick, 0.1);

    let L = 0,
      R = 0,
      send = 0;

    /* Sub ------------------------------------------------------------- */
    subPhase += step.root / RATE;
    const sub = Math.sin(TAU * subPhase) * 0.3 * duck * (0.5 + 0.5 * S.cut);
    L += sub;
    R += sub;

    /* Bass ------------------------------------------------------------- */
    bassPhase += (step.root * 2) / RATE;
    const bassCut = 150 + 500 * S.cut + 240 * decay(sinceKick, 0.09);
    const bass =
      svf(fBass, saw(bassPhase, 6), bassCut, 1.1) * 0.26 * duck * S.cut;
    L += bass;
    R += bass;

    /* Pad -------------------------------------------------------------- */
    let padL = 0,
      padR = 0;
    step.chord.forEach((f, n) => {
      padPhase[n] += (f * (1 + (n - 1) * 0.0022)) / RATE;
      const v = saw(padPhase[n], 7);
      padL += v * (n === 2 ? 0.78 : 1);
      padR += v * (n === 0 ? 0.78 : 1);
    });
    const padCut = 340 + 1700 * S.cut;
    const swell = 0.64 + 0.36 * Math.sin((t / (BAR * 2)) * Math.PI);
    const pl = svf(fPadL, padL, padCut, 1.3) * 0.07 * swell * duck * S.pad;
    const pr =
      svf(fPadR, padR, padCut * 1.03, 1.3) * 0.07 * swell * duck * S.pad;
    L += pl;
    R += pr;
    send += (pl + pr) * 0.22;

    /* Motif — one note a bar, bell-like: a sine with an octave above it and
       a fast decay, which is what reads as "plucked" rather than "held". */
    if (S.motif > 0.02) {
      const note = MOTIF[bar % MOTIF.length];
      const inBar = t % BAR;
      motifPhase += note / RATE;
      const env = decay(inBar, 0.55) * (1 - Math.exp(-inBar / 0.006));
      const tone =
        (Math.sin(TAU * motifPhase) + 0.35 * Math.sin(TAU * motifPhase * 2)) *
        env;
      const m =
        svf(fMotif, tone, 1200 + 2600 * S.cut, 0.7) * 0.2 * S.motif * duck;
      L += m * 0.95;
      R += m;
      send += m * 0.5;
    }

    /* Arp --------------------------------------------------------------- */
    let arpOut = 0;
    if (S.arp > 0.02) {
      const eighth = Math.floor(t / (BEAT / 2));
      const inStep = t % (BEAT / 2);
      arpPhase += step.arp[eighth % step.arp.length] / RATE;
      const env = decay(inStep, 0.07) * (eighth % 4 === 0 ? 1 : 0.6);
      arpOut =
        svf(
          fArp,
          saw(arpPhase, 5) * env,
          800 + 2600 * decay(inStep, 0.06),
          0.9,
        ) *
        0.13 *
        S.arp;
    }

    const dl = dL[dIdx],
      dr = dR[dIdx];
    dL[dIdx] = arpOut * 0.9 + dr * 0.33;
    dR[dIdx] = arpOut * 0.7 + dl * 0.33;
    dIdx = (dIdx + 1) % dLen;
    L += (arpOut + dl * 0.5) * duck;
    R += (arpOut + dr * 0.5) * duck;
    send += (dl + dr) * 0.12;

    /* Drums ------------------------------------------------------------- */
    if (S.drums > 0.02) {
      const kf = 48 + 104 * decay(sinceKick, 0.028);
      kickPhase += kf / RATE;
      const kick =
        (Math.sin(TAU * kickPhase) * decay(sinceKick, 0.11) +
          noise() * decay(sinceKick, 0.004) * 0.32) *
        0.7 *
        S.drums;
      L += kick;
      R += kick;

      if (beatIndex % 4 === 1 || beatIndex % 4 === 3) {
        const spread =
          decay(sinceKick, 0.006) +
          decay(sinceKick - 0.011, 0.006) +
          decay(sinceKick - 0.022, 0.05);
        const c = svf(fClap, noise() * spread, 2600, 0.8) * 0.36 * S.drums;
        L += c * 1.06;
        R += c * 0.94;
        send += c * 0.4;
      }

      const sxt = Math.floor(t / (BEAT / 4));
      const inSxt = t % (BEAT / 4);
      const vel = sxt % 4 === 2 ? 0.46 : sxt % 2 === 1 ? 0.26 : 0.14;
      const n = noise();
      const hat =
        (n - svf(fHat, n, 7000, 0.7)) *
        decay(inSxt, 0.014) *
        vel *
        0.28 *
        S.drums;
      L += hat * 0.85;
      R += hat;
    }

    /* Risers and impacts, placed against the picture's own cut list. */
    for (const r of risers) {
      const d = t - (r - 1.5);
      if (d > 0 && d < 1.5) {
        const k = (d / 1.5) ** 3;
        const sweep = Math.sin(TAU * t * (260 + 1500 * k)) * 0.03 * k;
        const air = (noise() - svf(fClap, noise(), 3000, 0.9)) * 0.06 * k;
        L += sweep + air;
        R += sweep + air * 0.92;
      }
    }
    for (const h of hits) {
      const d = t - h;
      if (d >= 0 && d < 1.6) {
        const boom =
          Math.sin(TAU * (38 * d + 12 * (1 - decay(d, 0.06)))) *
          decay(d, 0.34) *
          0.45;
        L += boom;
        R += boom;
      }
    }

    /* Reverb return ----------------------------------------------------- */
    const wet = reverb(send) * 0.3;
    L += wet;
    R += wet * 0.94;

    /* Master ------------------------------------------------------------- */
    const peak = Math.max(Math.abs(L), Math.abs(R));
    const target = peak > 0.95 ? 0.95 / peak : 1;
    limiter += (target - limiter) * (target < limiter ? 0.4 : 0.0008);

    const fade = t > duration - 1.4 ? Math.max(0, (duration - t) / 1.4) : 1;
    const g = limiter * 0.9 * fade * Math.min(1, t / 0.4);

    out.writeInt16LE((Math.max(-1, Math.min(1, L * g)) * 32767) | 0, i * 4);
    out.writeInt16LE((Math.max(-1, Math.min(1, R * g)) * 32767) | 0, i * 4 + 2);
  }

  return out;
}

export const SAMPLE_RATE = RATE;

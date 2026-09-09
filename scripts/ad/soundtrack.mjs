/**
 * The ad's soundtrack, synthesised from scratch.
 *
 * WHY NOT A LIBRARY TRACK
 * -----------------------
 * The same reason the hero video is generated rather than sourced: a track
 * lifted from YouTube or a "free" pack becomes a claim the day the ad starts
 * running, and Meta will flag it. Everything here is computed, so it is ours
 * outright.
 *
 * WHAT MAKES IT NOT HURT
 * ----------------------
 * The first attempt at this was raw saw waves with no filter, which is the
 * harshest thing you can put in someone's ears: every harmonic up to Nyquist,
 * aliasing on top, and a kick whose phase was recomputed each sample so it
 * clicked. Everything below is the fix for that, and each piece matters:
 *
 *   - Oscillators are additive and band-limited. A saw is built from a fixed
 *     number of sine partials, so nothing above the harmonics we asked for
 *     exists to fold back down as alias noise.
 *   - Every voice runs through a state-variable low-pass. Cutoff moves with
 *     the arrangement, which is most of what "produced" sounds like.
 *   - Phase is accumulated, never recomputed from t. That is what stops the
 *     kick clicking when its pitch sweeps.
 *   - The bass, pad and arp duck under every kick. Sidechain is the single
 *     biggest difference between a demo and something that sounds finished.
 *   - The arp runs into a feedback delay, so the track has depth rather than
 *     sitting flat against the speaker.
 *   - The master bus is a soft limiter, not a tanh on each voice. Distorting
 *     parts individually is what made the last one buzz.
 *
 * Returns signed 16-bit stereo PCM at 44.1kHz.
 */

const RATE = 44100;
const BPM = 124;
const BEAT = 60 / BPM;
const BAR = BEAT * 4;

/* A minor, natural. Root, then the chord tones the arp walks. */
const N = {
  A1: 55.0, F1: 43.65, C2: 65.41, G1: 49.0,
  A3: 220.0, C4: 261.63, E4: 329.63, F3: 174.61,
  G3: 196.0, B3: 246.94, D4: 293.66, A4: 440.0,
};

/** Am – F – C – G, one bar each. */
const PROG = [
  { root: N.A1, chord: [N.A3, N.C4, N.E4], arp: [N.A3, N.C4, N.E4, N.A4] },
  { root: N.F1, chord: [N.F3, N.A3, N.C4], arp: [N.F3, N.A3, N.C4, N.E4] },
  { root: N.C2, chord: [N.G3, N.C4, N.E4], arp: [N.C4, N.E4, N.G3, N.C4] },
  { root: N.G1, chord: [N.G3, N.B3, N.D4], arp: [N.G3, N.B3, N.D4, N.G3] },
];

/* Deterministic white noise in [-1, 1]; a render should be byte-identical. */
let seed = 0x9e3779b9;
function noise() {
  seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; seed |= 0;
  return seed / 0x80000000;
}

const decay = (t, tau) => (t < 0 ? 0 : Math.exp(-t / tau));
const TAU = Math.PI * 2;

/**
 * Band-limited saw from `parts` sine partials.
 *
 * Naive `2*(x - floor(x+0.5))` contains every harmonic there is, and the ones
 * above 22kHz fold back down as inharmonic noise. Summing a fixed count keeps
 * the spectrum where we put it.
 */
function saw(phase, parts) {
  let s = 0;
  for (let h = 1; h <= parts; h += 1) s += Math.sin(TAU * phase * h) / h;
  return s * 0.55;
}

/** Two-pole state-variable low-pass. State is [low, band]. */
function svf(state, input, cutoff, q) {
  const f = 2 * Math.sin((Math.PI * Math.min(cutoff, RATE * 0.45)) / RATE);
  const high = input - state[0] - q * state[1];
  state[1] += f * high;
  state[0] += f * state[1];
  return state[0];
}

/**
 * @param {number} duration seconds
 * @param {{ hits?: number[], risers?: number[], dropAt?: number }} marks
 */
export function renderSoundtrack(duration, marks = {}) {
  const hits = marks.hits ?? [];
  const risers = marks.risers ?? [];
  const dropAt = marks.dropAt ?? 0;

  const frames = Math.ceil(duration * RATE);
  const out = Buffer.alloc(frames * 4);

  /* Phase accumulators — never derived from t, so pitch can sweep cleanly. */
  let kickPhase = 0;
  let bassPhase = 0;
  let subPhase = 0;
  const padPhase = [0, 0, 0];
  let arpPhase = 0;

  /* Filter states. */
  const fBass = [0, 0];
  const fPadL = [0, 0];
  const fPadR = [0, 0];
  const fArp = [0, 0];
  const fHat = [0, 0];
  const fSnare = [0, 0];

  /* Feedback delay for the arp: a dotted eighth, the classic. */
  const delayLen = Math.floor(BEAT * 0.75 * RATE);
  const dL = new Float32Array(delayLen);
  const dR = new Float32Array(delayLen);
  let dIdx = 0;

  /* Master limiter envelope. */
  let limiter = 1;

  for (let i = 0; i < frames; i += 1) {
    const t = i / RATE;
    const bar = Math.floor(t / BAR);
    const step = PROG[bar % 4];
    const beatIndex = Math.floor(t / BEAT);
    const sinceKick = t - beatIndex * BEAT;

    /* Arrangement: how open the filters are, section by section. */
    const dropped = t >= dropAt;
    const intro = Math.min(1, t / 6);
    const outro = t > duration - 5 ? Math.max(0, (duration - t) / 5) : 1;
    const openness = dropped ? 1 : 0.28;

    /* Sidechain: everything but the drums dips under each kick. */
    const duck = dropped ? 1 - 0.68 * decay(sinceKick, 0.11) : 1;

    let L = 0;
    let R = 0;

    /* --- Sub ---------------------------------------------------------- */
    subPhase += step.root / RATE;
    const sub = Math.sin(TAU * subPhase) * 0.32 * duck * intro * outro;
    L += sub; R += sub;

    /* --- Bass: a filtered saw an octave up from the sub ---------------- */
    bassPhase += (step.root * 2) / RATE;
    const bassRaw = saw(bassPhase, 6);
    const bassCut = 180 + 420 * openness + 260 * decay(sinceKick, 0.09);
    const bass = svf(fBass, bassRaw, bassCut, 1.1) * 0.3 * duck * intro * outro;
    L += bass; R += bass;

    /* --- Pad: three detuned partials, wide, well behind everything ----- */
    let padL = 0;
    let padR = 0;
    step.chord.forEach((f, n) => {
      padPhase[n] += (f * (1 + (n - 1) * 0.0022)) / RATE;
      const v = saw(padPhase[n], 7);
      padL += v * (n === 2 ? 0.8 : 1);
      padR += v * (n === 0 ? 0.8 : 1);
    });
    const padCut = 420 + 1500 * openness;
    const swell = 0.62 + 0.38 * Math.sin((t / (BAR * 2)) * Math.PI);
    const pl = svf(fPadL, padL, padCut, 1.3) * 0.075 * swell * duck * intro * outro;
    const pr = svf(fPadR, padR, padCut * 1.03, 1.3) * 0.075 * swell * duck * intro * outro;
    L += pl; R += pr;

    /* --- Arp: the part that makes it a track and not a drone ----------- */
    let arpOut = 0;
    if (dropped) {
      const sixteenth = Math.floor(t / (BEAT / 2));
      const inStep = t % (BEAT / 2);
      const note = step.arp[sixteenth % step.arp.length];
      arpPhase += note / RATE;
      const env = decay(inStep, 0.075) * (sixteenth % 4 === 0 ? 1 : 0.62);
      const raw = saw(arpPhase, 5) * env;
      arpOut = svf(fArp, raw, 900 + 2400 * decay(inStep, 0.06), 0.9) * 0.16;
    }

    /* Delay taps read before the write, so feedback is one buffer old. */
    const dl = dL[dIdx];
    const dr = dR[dIdx];
    dL[dIdx] = arpOut * 0.9 + dr * 0.34;
    dR[dIdx] = arpOut * 0.7 + dl * 0.34;
    dIdx = (dIdx + 1) % delayLen;

    L += (arpOut + dl * 0.55) * duck * outro;
    R += (arpOut + dr * 0.55) * duck * outro;

    /* --- Drums --------------------------------------------------------- */
    if (dropped) {
      /* Kick: pitch sweeps 150Hz → 48Hz. Accumulated phase, so no click. */
      const kf = 48 + 102 * decay(sinceKick, 0.028);
      kickPhase += kf / RATE;
      const body = Math.sin(TAU * kickPhase) * decay(sinceKick, 0.11);
      const click = noise() * decay(sinceKick, 0.004) * 0.35;
      const kick = (body + click) * 0.72 * outro;
      L += kick; R += kick;

      /* Clap on 2 and 4: three quick noise bursts, then a tail. */
      if (beatIndex % 4 === 1 || beatIndex % 4 === 3) {
        const spread =
          decay(sinceKick, 0.006) +
          decay(sinceKick - 0.011, 0.006) +
          decay(sinceKick - 0.022, 0.05);
        const c = svf(fSnare, noise() * spread, 2600, 0.8) * 0.4 * outro;
        L += c * 1.05; R += c * 0.95;
      }

      /* Hats on sixteenths, accented, high-passed by subtracting the low. */
      const sxt = Math.floor(t / (BEAT / 4));
      const inSxt = t % (BEAT / 4);
      const vel = sxt % 4 === 2 ? 0.5 : sxt % 2 === 1 ? 0.28 : 0.16;
      const n = noise();
      const hatLow = svf(fHat, n, 7000, 0.7);
      const hat = (n - hatLow) * decay(inSxt, 0.014) * vel * 0.3 * outro;
      L += hat * 0.85; R += hat;
    }

    /* --- Risers into each cut ------------------------------------------ */
    for (const r of risers) {
      const d = t - (r - 1.5);
      if (d > 0 && d < 1.5) {
        const k = d / 1.5;
        const shaped = k * k * k;
        const sweepPhase = 260 + 1500 * shaped;
        const sweep = Math.sin(TAU * t * sweepPhase) * 0.035 * shaped;
        const air = (noise() - svf(fSnare, noise(), 3000, 0.9)) * 0.07 * shaped;
        L += sweep + air; R += sweep + air * 0.92;
      }
    }

    /* --- Impacts on every cut ------------------------------------------ */
    for (const h of hits) {
      const d = t - h;
      if (d >= 0 && d < 1.6) {
        const boom = Math.sin(TAU * (38 * d + 12 * (1 - decay(d, 0.06)))) * decay(d, 0.34) * 0.5;
        const air = noise() * decay(d, 0.11) * 0.1;
        L += boom + air; R += boom + air * 0.85;
      }
    }

    /* --- Master --------------------------------------------------------- */
    /* A real limiter: track the peak and pull the whole bus down smoothly,
       rather than clipping each voice and calling the result loudness. */
    const peak = Math.max(Math.abs(L), Math.abs(R));
    const target = peak > 0.95 ? 0.95 / peak : 1;
    limiter += (target - limiter) * (target < limiter ? 0.4 : 0.0008);

    const fadeOut = t > duration - 1.2 ? Math.max(0, (duration - t) / 1.2) : 1;
    const g = limiter * 0.9 * fadeOut * Math.min(1, t / 0.35);

    const l = Math.max(-1, Math.min(1, L * g));
    const r2 = Math.max(-1, Math.min(1, R * g));

    out.writeInt16LE((l * 32767) | 0, i * 4);
    out.writeInt16LE((r2 * 32767) | 0, i * 4 + 2);
  }

  return out;
}

export const SAMPLE_RATE = RATE;

/**
 * Generates the PWA icon set from the Rankvow ping mark.
 *
 * Written as a tiny PNG encoder rather than pulling in an image library —
 * the mark is three concentric shapes, and this keeps the install footprint
 * of the project to what the app itself actually needs.
 *
 *   node scripts/generate-icons.mjs
 */
import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const OUT_DIR = join(dirname(fileURLToPath(import.meta.url)), "..", "public", "icons");

const BASE = [0x08, 0x08, 0x0c];
const ACCENT = [0x8b, 0x5c, 0xf6];

const CRC_TABLE = (() => {
  const table = new Int32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c;
  }
  return table;
})();

function crc32(buffer) {
  let c = -1;
  for (const byte of buffer) c = CRC_TABLE[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ -1) >>> 0;
}

function chunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, "latin1"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([length, body, crc]);
}

function encodePng(size, rgb) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type: truecolour
  const raw = Buffer.alloc(size * (size * 3 + 1));
  for (let y = 0; y < size; y += 1) {
    const rowStart = y * (size * 3 + 1);
    raw[rowStart] = 0; // filter: none
    for (let x = 0; x < size; x += 1) {
      const i = (y * size + x) * 3;
      raw[rowStart + 1 + x * 3] = rgb[i];
      raw[rowStart + 1 + x * 3 + 1] = rgb[i + 1];
      raw[rowStart + 1 + x * 3 + 2] = rgb[i + 2];
    }
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

/** Coverage of a stroked ring at distance `d` from the centre. */
function ringCoverage(d, radius, halfWidth, feather) {
  const edge = Math.abs(d - radius) - halfWidth;
  if (edge <= -feather) return 1;
  if (edge >= feather) return 0;
  return (feather - edge) / (2 * feather);
}

function render(size) {
  const rgb = Buffer.alloc(size * size * 3);
  const c = (size - 1) / 2;
  const feather = size / 200;

  // The mark: a filled dot plus two rings, echoing the in-app ping logo.
  const shapes = [
    { radius: 0, halfWidth: size * 0.095, alpha: 1 },
    { radius: size * 0.205, halfWidth: size * 0.028, alpha: 0.8 },
    { radius: size * 0.315, halfWidth: size * 0.026, alpha: 0.5 },
  ];

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const d = Math.hypot(x - c, y - c);

      let a = 0;
      for (const shape of shapes) {
        a = Math.max(a, ringCoverage(d, shape.radius, shape.halfWidth, feather) * shape.alpha);
      }

      const i = (y * size + x) * 3;
      for (let ch = 0; ch < 3; ch += 1) {
        rgb[i + ch] = Math.round(BASE[ch] * (1 - a) + ACCENT[ch] * a);
      }
    }
  }

  return encodePng(size, rgb);
}

mkdirSync(OUT_DIR, { recursive: true });

for (const [name, size] of [
  ["icon-192.png", 192],
  ["icon-512.png", 512],
  ["apple-touch-icon.png", 180],
  ["icon-maskable-512.png", 512],
]) {
  writeFileSync(join(OUT_DIR, name), render(size));
  console.log(`wrote icons/${name} (${size}px)`);
}

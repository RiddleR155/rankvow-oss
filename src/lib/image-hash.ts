/**
 * Average hash (aHash) of an image, as 16 hex characters.
 *
 * Cheap perceptual fingerprint: shrink to 8x8, convert to grey, and record
 * which pixels sit above the mean. Two visually similar images land on similar
 * bit patterns, so re-uploading a friend's screenshot — or the same picture
 * cropped, rescaled or lightly recompressed — still collides.
 *
 * It is not a security boundary on its own; it is a cheap flag for the human
 * reviewer, who makes the actual call.
 */
const SIZE = 8;

export async function averageHash(file: File): Promise<string | null> {
  try {
    const bitmap = await createImageBitmap(file);
    const canvas = document.createElement("canvas");
    canvas.width = SIZE;
    canvas.height = SIZE;

    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return null;

    ctx.drawImage(bitmap, 0, 0, SIZE, SIZE);
    bitmap.close();

    const { data } = ctx.getImageData(0, 0, SIZE, SIZE);

    const grey: number[] = [];
    for (let i = 0; i < data.length; i += 4) {
      // Rec. 601 luma — closer to perceived brightness than a flat average.
      grey.push(0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]);
    }

    const mean = grey.reduce((sum, value) => sum + value, 0) / grey.length;

    let hex = "";
    for (let nibble = 0; nibble < grey.length; nibble += 4) {
      let bits = 0;
      for (let bit = 0; bit < 4; bit += 1) {
        if (grey[nibble + bit] >= mean) bits |= 1 << (3 - bit);
      }
      hex += bits.toString(16);
    }

    return hex;
  } catch {
    // A hash is a nice-to-have; never block a submission over it.
    return null;
  }
}

/** Differing bits between two hashes. Under ~6 means "probably the same shot". */
export function hammingDistance(a: string, b: string): number {
  if (a.length !== b.length) return Number.MAX_SAFE_INTEGER;

  let distance = 0;
  for (let i = 0; i < a.length; i += 1) {
    let diff = parseInt(a[i], 16) ^ parseInt(b[i], 16);
    while (diff) {
      distance += diff & 1;
      diff >>= 1;
    }
  }
  return distance;
}

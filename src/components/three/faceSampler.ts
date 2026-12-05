/**
 * Turns the background-removed portrait into a grid of "ASCII cells".
 *
 * The image is drawn onto a tiny canvas (cols × rows), so the browser's downscaling
 * averages each cell for us. A cell becomes a particle when it is mostly opaque
 * (alpha = body shape, so the black suit is kept even though it is dark).
 */
export type FaceSample = {
  count: number;
  cols: number;
  rows: number;
  /** cell positions in cell units, centred, y up: (x, y, 0) per particle */
  positions: Float32Array;
  /** 0..1 contrast-stretched luminance per particle */
  luminance: Float32Array;
};

export async function sampleFace(src: string, cols: number, cropBottom = 0.56): Promise<FaceSample> {
  const img = new Image();
  img.src = src;
  await img.decode();

  // crop to head + torso so the face gets more of the frame
  const cropH = img.naturalHeight * cropBottom;
  const rows = Math.round((cols * cropH) / img.naturalWidth);

  const canvas = document.createElement("canvas");
  canvas.width = cols;
  canvas.height = rows;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, 0, 0, img.naturalWidth, cropH, 0, 0, cols, rows);
  const px = ctx.getImageData(0, 0, cols, rows).data;

  // raw luminance grid + body mask
  const grid = new Float32Array(cols * rows);
  const mask = new Uint8Array(cols * rows);
  for (let k = 0; k < cols * rows; k++) {
    const i = k * 4;
    grid[k] = (0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2]) / 255;
    mask[k] = px[i + 3] >= 140 ? 1 : 0;
  }

  // Local contrast (unsharp mask): compare each cell with the mean of its 5×5 neighbourhood
  // inside the body, then amplify the difference. This is what makes eyes, nose and mouth
  // stand out instead of the whole face reading as one flat bright area.
  const R = 2;
  const AMOUNT = 2.4;
  const pos: number[] = [];
  const lum: number[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const k = r * cols + c;
      if (!mask[k]) continue;
      let sum = 0;
      let n = 0;
      for (let dr = -R; dr <= R; dr++) {
        for (let dc = -R; dc <= R; dc++) {
          const rr = r + dr;
          const cc = c + dc;
          if (rr < 0 || cc < 0 || rr >= rows || cc >= cols) continue;
          const kk = rr * cols + cc;
          if (!mask[kk]) continue;
          sum += grid[kk];
          n++;
        }
      }
      const mean = sum / n;
      pos.push(c - cols / 2 + 0.5, rows / 2 - r - 0.5, 0);
      lum.push(mean * 0.6 + grid[k] * 0.4 + (grid[k] - mean) * AMOUNT);
    }
  }

  // Histogram equalisation: each cell's value = its brightness RANK (0..1), so every level is
  // used evenly; a gamma > 1 then keeps most cells mid-dark and lets the features pop.
  const order = lum.map((v, i) => [v, i] as const).sort((a, b) => a[0] - b[0]);
  const luminance = new Float32Array(lum.length);
  const last = Math.max(order.length - 1, 1);
  order.forEach(([, i], rank) => (luminance[i] = Math.pow(rank / last, 1.35)));

  return { count: lum.length, cols, rows, positions: new Float32Array(pos), luminance };
}

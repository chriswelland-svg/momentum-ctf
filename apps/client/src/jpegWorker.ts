/**
 * Compresses pictures for one player. On the main thread Chromium only does this in idle
 * moments, which a busy renderer doesn't have; in a worker it starts at once.
 */
export interface JpegJob {
  pixels: Uint8ClampedArray<ArrayBuffer>;
  width: number;
  height: number;
  quality: number;
}

// Main memory, not graphics memory: the pixels come from and go to the CPU.
const ctx = new OffscreenCanvas(1, 1).getContext('2d', { alpha: false, willReadFrequently: true })!;

self.onmessage = async (e: MessageEvent<JpegJob>) => {
  const { pixels, width, height, quality } = e.data;
  if (ctx.canvas.width !== width || ctx.canvas.height !== height) Object.assign(ctx.canvas, { width, height });
  ctx.putImageData(new ImageData(pixels, width, height), 0, 0);
  const blob = await ctx.canvas.convertToBlob({ type: 'image/jpeg', quality });
  const data = await blob.arrayBuffer();
  self.postMessage(data, { transfer: [data] });
};

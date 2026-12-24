/**
 * Copies a finished drawing out of WebGL. Handing the canvas itself to the video encoder
 * goes through several asynchronous stages in Chromium and, without a graphics card, costs
 * several frames of delay; a direct read is done when it returns.
 */
export class PixelReader {
  private raw: Uint8Array<ArrayBuffer> = new Uint8Array(0);
  private upright: Uint8ClampedArray<ArrayBuffer> = new Uint8ClampedArray(0);

  constructor(private readonly gl: WebGL2RenderingContext) {}

  /** RGBA, top row first. Reused by the next call, so copy or encode it before then. */
  read(): { data: Uint8ClampedArray<ArrayBuffer>; width: number; height: number } {
    const { gl } = this;
    const width = gl.drawingBufferWidth;
    const height = gl.drawingBufferHeight;
    const row = width * 4;
    if (this.raw.length !== row * height) {
      this.raw = new Uint8Array(row * height);
      this.upright = new Uint8ClampedArray(row * height);
    }
    gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, this.raw);
    // WebGL's first row is the bottom one.
    for (let y = 0; y < height; y++) {
      this.upright.set(this.raw.subarray(y * row, (y + 1) * row), (height - 1 - y) * row);
    }
    return { data: this.upright, width, height };
  }
}

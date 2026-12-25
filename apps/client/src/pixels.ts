export interface Picture {
  /** RGBA, top row first. */
  data: Uint8ClampedArray<ArrayBuffer>;
  width: number;
  height: number;
}

interface PendingRead {
  buffer: WebGLBuffer;
  sync: WebGLSync;
  width: number;
  height: number;
  done: (picture: Picture) => void;
}

/**
 * Copies finished drawings out of WebGL without waiting for the graphics card. Each copy is
 * queued behind the drawing and collected a few milliseconds later, so the card can work on
 * the next player's picture meanwhile. The card also turns the picture the right way up:
 * WebGL's first row is the bottom one.
 */
export class PixelReader {
  private readonly pending: PendingRead[] = [];
  private spare: WebGLBuffer[] = [];
  private width = 0;
  private height = 0;
  private readonly flipped: { framebuffer: WebGLFramebuffer; color: WebGLRenderbuffer };
  /**
   * Smoothed edges have to be resolved before a picture can be flipped. Copying to a texture
   * does that whatever format the driver gave the canvas; a blit silently fails if they differ.
   */
  private readonly resolved: { framebuffer: WebGLFramebuffer; color: WebGLTexture } | null;

  constructor(private readonly gl: WebGL2RenderingContext) {
    this.flipped = { framebuffer: gl.createFramebuffer(), color: gl.createRenderbuffer() };
    this.resolved = gl.getContextAttributes()?.antialias
      ? { framebuffer: gl.createFramebuffer(), color: gl.createTexture() }
      : null;
  }

  /** Call right after drawing. `done` runs from a later collect(). */
  request(done: (picture: Picture) => void): void {
    const { gl } = this;
    const width = gl.drawingBufferWidth;
    const height = gl.drawingBufferHeight;
    if (width !== this.width || height !== this.height) this.resize(width, height);

    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null);
    if (this.resolved) {
      const before = gl.getParameter(gl.TEXTURE_BINDING_2D) as WebGLTexture | null;
      gl.bindTexture(gl.TEXTURE_2D, this.resolved.color);
      gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 0, 0, width, height);
      gl.bindTexture(gl.TEXTURE_2D, before);
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.resolved.framebuffer);
    }
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, this.flipped.framebuffer);
    gl.blitFramebuffer(0, 0, width, height, 0, height, width, 0, gl.COLOR_BUFFER_BIT, gl.NEAREST);

    let buffer = this.spare.pop();
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.flipped.framebuffer);
    if (buffer) gl.bindBuffer(gl.PIXEL_PACK_BUFFER, buffer);
    else {
      buffer = gl.createBuffer();
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, buffer);
      gl.bufferData(gl.PIXEL_PACK_BUFFER, width * height * 4, gl.STREAM_READ);
    }
    gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, 0);
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)!;
    gl.flush();
    // Leave things as the 3D renderer expects them.
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    this.pending.push({ buffer, sync, width, height, done });
  }

  /** Hand over every copy that has finished, oldest first. */
  collect(): void {
    const { gl } = this;
    while (this.pending.length > 0) {
      const { buffer, sync, width, height, done } = this.pending[0]!;
      if (gl.getSyncParameter(sync, gl.SYNC_STATUS) !== gl.SIGNALED) return;
      this.pending.shift();
      gl.deleteSync(sync);
      const data = new Uint8ClampedArray(width * height * 4);
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, buffer);
      gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, data);
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
      if (width === this.width && height === this.height) this.spare.push(buffer);
      else gl.deleteBuffer(buffer);
      done({ data, width, height });
    }
  }

  private resize(width: number, height: number): void {
    const { gl } = this;
    this.width = width;
    this.height = height;
    for (const b of this.spare) gl.deleteBuffer(b);
    this.spare = [];
    gl.bindRenderbuffer(gl.RENDERBUFFER, this.flipped.color);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.RGBA8, width, height);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.flipped.framebuffer);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, this.flipped.color);
    if (this.resolved) {
      const before = gl.getParameter(gl.TEXTURE_BINDING_2D) as WebGLTexture | null;
      gl.bindTexture(gl.TEXTURE_2D, this.resolved.color);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB8, width, height, 0, gl.RGB, gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.resolved.framebuffer);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.resolved.color, 0);
      gl.bindTexture(gl.TEXTURE_2D, before);
    }
    gl.bindRenderbuffer(gl.RENDERBUFFER, null);
  }
}

/** Rolling window of samples with simple stats. */
export class Samples {
  private readonly buf: Float64Array;
  private n = 0;
  private i = 0;
  constructor(size: number) {
    this.buf = new Float64Array(size);
  }
  push(v: number): void {
    this.buf[this.i] = v;
    this.i = (this.i + 1) % this.buf.length;
    this.n = Math.min(this.n + 1, this.buf.length);
  }
  get count(): number {
    return this.n;
  }
  last(): number {
    return this.n ? this.buf[(this.i - 1 + this.buf.length) % this.buf.length]! : NaN;
  }
  mean(): number {
    if (!this.n) return NaN;
    let s = 0;
    for (let k = 0; k < this.n; k++) s += this.buf[k]!;
    return s / this.n;
  }
  max(): number {
    let m = -Infinity;
    for (let k = 0; k < this.n; k++) m = Math.max(m, this.buf[k]!);
    return this.n ? m : NaN;
  }
  percentile(p: number): number {
    if (!this.n) return NaN;
    const sorted = Array.from(this.buf.subarray(0, this.n)).sort((a, b) => a - b);
    return sorted[Math.min(this.n - 1, Math.floor(p * this.n))]!;
  }
  /** Oldest → newest. */
  forEach(fn: (v: number, k: number) => void): void {
    for (let k = 0; k < this.n; k++) fn(this.buf[(this.i - this.n + k + this.buf.length) % this.buf.length]!, k);
  }
}

const GRAPH_TICKS = 300; // 5 s at 60 Hz
const GRAPH_MAX = 8; // m/s

/** Speed over the last 5 s: total speed, |vx|, |vy|, with reference lines. */
export class SpeedGraph {
  private readonly ctx: CanvasRenderingContext2D;
  readonly speed = new Samples(GRAPH_TICKS);
  readonly vx = new Samples(GRAPH_TICKS);
  readonly vy = new Samples(GRAPH_TICKS);

  constructor(private readonly canvas: HTMLCanvasElement) {
    this.ctx = canvas.getContext('2d')!;
  }

  push(vx: number, vy: number): void {
    this.speed.push(Math.hypot(vx, vy));
    this.vx.push(Math.abs(vx));
    this.vy.push(Math.abs(vy));
  }

  draw(topSpeed: number): void {
    const { ctx, canvas } = this;
    const w = canvas.width;
    const h = canvas.height;
    const pad = 18;
    const y = (v: number) => h - pad - (Math.min(v, GRAPH_MAX) / GRAPH_MAX) * (h - pad * 1.6);
    const x = (k: number) => 30 + (k / (GRAPH_TICKS - 1)) * (w - 40);
    ctx.clearRect(0, 0, w, h);
    ctx.font = '10px ui-monospace, monospace';

    const ref = (v: number, label: string, color: string) => {
      ctx.strokeStyle = color;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(30, y(v));
      ctx.lineTo(w - 10, y(v));
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = color;
      ctx.fillText(label, 2, y(v) + 3);
    };
    ref(topSpeed, topSpeed.toFixed(2), 'rgba(255,255,255,0.35)');
    ref(topSpeed * Math.SQRT2, 'diag', 'rgba(255,255,255,0.18)');
    ref(7.5, 'boost', 'rgba(255,201,60,0.35)');

    const line = (s: Samples, color: string, width: number) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      s.forEach((v, k) => (k ? ctx.lineTo(x(k), y(v)) : ctx.moveTo(x(k), y(v))));
      ctx.stroke();
    };
    line(this.vx, 'rgba(120,180,255,0.6)', 1);
    line(this.vy, 'rgba(255,140,200,0.6)', 1);
    line(this.speed, '#ffffff', 2);
    ctx.lineWidth = 1;

    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.fillText('speed m/s, last 5 s', 30, 11);
    ctx.fillStyle = '#ffffff';
    ctx.fillText('|v|', 170, 11);
    ctx.fillStyle = 'rgba(120,180,255,0.95)';
    ctx.fillText('|vx|', 200, 11);
    ctx.fillStyle = 'rgba(255,140,200,0.95)';
    ctx.fillText('|vy|', 236, 11);
  }
}

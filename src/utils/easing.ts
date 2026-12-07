export function createCubicBezier(
  x1: number,
  y1: number,
  x2: number,
  y2: number
): (t: number) => number {
  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;

  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;

  const sampleX = (u: number) => ((ax * u + bx) * u + cx) * u;
  const sampleY = (u: number) => ((ay * u + by) * u + cy) * u;
  const sampleDerivativeX = (u: number) => (3 * ax * u + 2 * bx) * u + cx;

  return (t: number): number => {
    if (t <= 0) return 0;
    if (t >= 1) return 1;

    let u = t;
    for (let i = 0; i < 6; i++) {
      const err = sampleX(u) - t;
      if (Math.abs(err) < 1e-6) return sampleY(u);
      const d = sampleDerivativeX(u);
      if (Math.abs(d) < 1e-6) break;
      u -= err / d;
    }

    let lo = 0;
    let hi = 1;
    u = t;
    for (let i = 0; i < 14; i++) {
      const x = sampleX(u);
      if (Math.abs(x - t) < 1e-6) break;
      if (t > x) lo = u;
      else hi = u;
      u = (lo + hi) * 0.5;
    }
    return sampleY(u);
  };
}

export const CAROUSEL_EASE = createCubicBezier(0.51, 0, 0, 0.98);
export const CAROUSEL_DURATION_MS = 1400;

export class WheelStepFilter {
  private accum = 0;
  private lastEventTime = 0;
  private lastTriggerTime = 0;
  private lastDir = 0;
  private prevAbs = 0;
  private inertiaLocked = false;
  private peakDecayAbs = 0;

  private readonly THRESHOLD = 22;
  private readonly COOLDOWN_MS = 380;
  private readonly GESTURE_GAP_MS = 160;

  public reset(): void {
    this.accum = 0;
    this.inertiaLocked = false;
    this.prevAbs = 0;
    this.peakDecayAbs = 0;
  }

  public feed(event: WheelEvent): -1 | 0 | 1 {
    const now = performance.now();
    const dt = now - this.lastEventTime;
    this.lastEventTime = now;

    let scale = 1;
    if (event.deltaMode === 1) scale = 16;
    else if (event.deltaMode === 2) scale = 800;

    const dx = event.deltaX * scale;
    const dy = event.deltaY * scale;
    const raw = Math.abs(dy) >= Math.abs(dx) ? dy : dx;

    if (Math.abs(raw) < 0.01) return 0;

    const dir: -1 | 1 = raw > 0 ? 1 : -1;
    const abs = Math.abs(raw);

    if (dt > this.GESTURE_GAP_MS) {
      this.accum = 0;
      this.inertiaLocked = false;
      this.prevAbs = 0;
      this.peakDecayAbs = 0;
    }

    if (this.lastDir !== 0 && dir !== this.lastDir) {
      this.accum = 0;
      this.inertiaLocked = false;
      this.prevAbs = 0;
      this.peakDecayAbs = 0;
    }

    if (this.inertiaLocked) {
      const sinceTrigger = now - this.lastTriggerTime;
      const isFreshImpulse =
        sinceTrigger > this.COOLDOWN_MS &&
        abs > Math.max(this.prevAbs * 1.45 + 6, 18) &&
        abs > this.peakDecayAbs * 1.15;

      this.prevAbs = abs;
      if (abs < this.peakDecayAbs) {
        this.peakDecayAbs = abs;
      }

      if (!isFreshImpulse) {
        return 0;
      }
      this.inertiaLocked = false;
      this.accum = 0;
    }

    this.lastDir = dir;
    this.prevAbs = abs;
    this.accum += raw;

    if (Math.abs(this.accum) >= this.THRESHOLD) {
      const step: -1 | 1 = this.accum > 0 ? 1 : -1;
      this.accum = 0;
      this.lastTriggerTime = now;
      this.inertiaLocked = true;
      this.peakDecayAbs = abs;
      return step;
    }

    return 0;
  }
}

export function catmullRom(
  y0: number,
  y1: number,
  y2: number,
  y3: number,
  t: number,
): number {
  const a = -0.5 * y0 + 1.5 * y1 - 1.5 * y2 + 0.5 * y3;
  const b = y0 - 2.5 * y1 + 2 * y2 - 0.5 * y3;
  const c = -0.5 * y0 + 0.5 * y2;
  return ((a * t + b) * t + c) * t + y1;
}

export function readSample(channel: Float32Array, position: number): number {
  const last = channel.length - 1;
  if (last < 0) {
    return 0;
  }
  if (position <= 0) {
    return channel[0] ?? 0;
  }
  if (position >= last) {
    return channel[last] ?? 0;
  }
  const index = Math.floor(position);
  const t = position - index;
  const y0 = channel[Math.max(0, index - 1)] ?? 0;
  const y1 = channel[index] ?? 0;
  const y2 = channel[Math.min(last, index + 1)] ?? 0;
  const y3 = channel[Math.min(last, index + 2)] ?? 0;
  return catmullRom(y0, y1, y2, y3, t);
}

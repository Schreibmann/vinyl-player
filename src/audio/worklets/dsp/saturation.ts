export function saturate(sample: number, drive: number): number {
  const driven = sample * drive;
  const clipped = Math.tanh(driven);
  const makeup = Math.tanh(drive);
  if (makeup === 0) {
    return 0;
  }
  return clipped / makeup;
}

export function softLimit(sample: number): number {
  if (sample > 1) {
    return 1 - Math.exp(1 - sample) * 0.05;
  }
  if (sample < -1) {
    return -1 + Math.exp(1 + sample) * 0.05;
  }
  return sample;
}

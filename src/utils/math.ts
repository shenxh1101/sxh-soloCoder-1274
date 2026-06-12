export const lerp = (a: number, b: number, t: number): number => {
  return a + (b - a) * t;
};

export const inverseLerp = (a: number, b: number, v: number): number => {
  if (a === b) return 0;
  return (v - a) / (b - a);
};

export const mapRange = (
  v: number,
  inMin: number,
  inMax: number,
  outMin: number,
  outMax: number
): number => {
  return ((v - inMin) * (outMax - outMin)) / (inMax - inMin) + outMin;
};

export const clamp = (v: number, min: number, max: number): number => {
  return Math.min(Math.max(v, min), max);
};

export const quantize = (value: number, grid: number): number => {
  if (grid <= 0) return value;
  return Math.round(value / grid) * grid;
};

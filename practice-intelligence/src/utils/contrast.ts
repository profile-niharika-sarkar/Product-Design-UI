type Rgb = [number, number, number];

const parse = (hex: string): Rgb => {
  const value = hex.trim().replace('#', '');
  return [0, 2, 4].map((i) => parseInt(value.slice(i, i + 2), 16)) as Rgb;
};

const luminance = (rgb: Rgb) => {
  const [r, g, b] = rgb.map((channel) => {
    const v = channel / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  }) as Rgb;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

/** WCAG contrast of `text` on `surface`. With `tint`, the surface is first overlaid with that colour. */
export function contrast(text: string, surface: string, tint?: { color: string; alpha: number }): number {
  let base = parse(surface);
  if (tint) {
    const over = parse(tint.color);
    base = base.map((v, i) => v * (1 - tint.alpha) + over[i]! * tint.alpha) as Rgb;
  }
  const [hi, lo] = [luminance(parse(text)), luminance(base)].sort((a, b) => b - a) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

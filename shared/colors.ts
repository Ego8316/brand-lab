import { isHexColor } from "./types";
export type Hsl = { h: number; s: number; l: number };
const clamp = (value: number) => Math.min(100, Math.max(0, value));
export function toHsl(hex: string): Hsl {
  if (!isHexColor(hex)) throw new Error("Expected a six-digit HEX color");
  const [r, g, b] = [1, 3, 5].map(
    (index) => parseInt(hex.slice(index, index + 2), 16) / 255,
  );
  const max = Math.max(r, g, b),
    min = Math.min(r, g, b),
    delta = max - min;
  const l = (max + min) / 2;
  if (!delta) return { h: 0, s: 0, l: l * 100 };
  const hue =
    max === r
      ? (g - b) / delta
      : max === g
        ? (b - r) / delta + 2
        : (r - g) / delta + 4;
  return {
    h: (hue * 60 + 360) % 360,
    s: (delta / (1 - Math.abs(2 * l - 1))) * 100,
    l: l * 100,
  };
}
export function toHex({ h, s, l }: Hsl) {
  const hue = (((h % 360) + 360) % 360) / 60;
  const light = clamp(l) / 100;
  const chroma = ((1 - Math.abs(2 * light - 1)) * clamp(s)) / 100;
  const x = chroma * (1 - Math.abs((hue % 2) - 1));
  const rgb = [
    [chroma, x, 0],
    [x, chroma, 0],
    [0, chroma, x],
    [0, x, chroma],
    [x, 0, chroma],
    [chroma, 0, x],
  ][Math.floor(hue)];
  return (
    "#" +
    rgb
      .map((channel) =>
        Math.round((channel + light - chroma / 2) * 255)
          .toString(16)
          .padStart(2, "0"),
      )
      .join("")
      .toUpperCase()
  );
}
export function variants(value: Hsl) {
  return {
    Lighter: toHex({ ...value, l: value.l + 12 }),
    Darker: toHex({ ...value, l: value.l - 12 }),
    "More saturated": toHex({ ...value, s: value.s + 15 }),
    "Less saturated": toHex({ ...value, s: value.s - 15 }),
    "Shift hue": toHex({ ...value, h: value.h + 20 }),
  };
}

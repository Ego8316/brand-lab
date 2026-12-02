import type { StyleGuide } from "./styleGuide";
import type { VisualLanguage } from "./visualLanguage";
export const paletteRoles = [
  "text",
  "background",
  "primary",
  "secondary",
  "accent",
] as const;
export type PaletteRole = (typeof paletteRoles)[number];
export type Palette = Record<PaletteRole, string>;

export interface ReferenceItem {
  id: string;
  image: string;
  title: string;
  sourceUrl?: string;
  attribution?: string;
  description: string;
}

export interface Moodboard {
  id: string;
  name: string;
  description: string;
  tags: string[];
  palette: Palette;
  paletteVariations?: PaletteVariations;
  visualLanguage?: VisualLanguage;
  styleGuide?: StyleGuide;
  typography: {
    heading: string;
    body: string;
    headingWeight?: number;
    bodyWeight?: number;
  };
  designNotes: string[];
  references: ReferenceItem[];
  createdAt: string;
  updatedAt: string;
}

export interface MoodboardInput extends Omit<
  Moodboard,
  "id" | "createdAt" | "updatedAt"
> {
  id?: string;
}

export const isHexColor = (value: string): boolean =>
  /^#[0-9a-f]{6}$/i.test(value);

export function normalizeHex(value: string): string | null {
  const trimmed = value.trim();
  const expanded = /^#[0-9a-f]{3}$/i.test(trimmed)
    ? `#${trimmed
        .slice(1)
        .split("")
        .map((char) => char + char)
        .join("")}`
    : trimmed;
  return isHexColor(expanded) ? expanded.toUpperCase() : null;
}

const luminance = (hex: string) => {
  const channels = [1, 3, 5]
    .map((start) => parseInt(hex.slice(start, start + 2), 16) / 255)
    .map((channel) =>
      channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4,
    );
  return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
};

export function contrastRatio(foreground: string, background: string): number {
  if (!isHexColor(foreground) || !isHexColor(background)) return 1;
  const values = [luminance(foreground), luminance(background)].sort(
    (a, b) => b - a,
  );
  return (values[0] + 0.05) / (values[1] + 0.05);
}
import type { PaletteVariations } from "./paletteVariations";

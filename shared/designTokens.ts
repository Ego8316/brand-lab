import { bundledCatalog, validFamily, validWeight } from "./fontCatalog";
import {
  parsePalette,
  parseVariations,
  variationsOf,
} from "./paletteVariations";
import { validateVisual } from "./visualLanguage";
import type { Moodboard } from "./types";

const fallback = "system-ui, sans-serif";
const radius = { square: "0px", rounded: "14px", bubbly: "28px" } as const;
export const tokenFormats = {
  json: "JSON tokens",
  css: "CSS custom properties",
  panda: "Panda CSS starter config",
} as const;
export type TokenFormat = keyof typeof tokenFormats;

export function designTokens(board: Moodboard, variationId: string) {
  const set = parseVariations(variationsOf(board));
  const variation = set.items.find((item) => item.id === variationId);
  if (!variation)
    throw new Error("Select a palette variation before exporting");
  const colors = parsePalette(variation.colors);
  const visual = validateVisual(board.visualLanguage);
  function font(role: "heading" | "body") {
    const value = board.typography?.[role];
    const family = validFamily(value) ? value : null;
    const requested = board.typography?.[`${role}Weight`];
    const bundled = bundledCatalog.find((font) => font.family === family);
    return {
      family,
      fallback,
      weight:
        family &&
        validWeight(requested) &&
        (!bundled || bundled.weights.includes(requested))
          ? requested
          : 400,
    };
  }
  const outline = visual.outline === "dark" ? "#171717" : colors.secondary;
  const offsetX = visual.offset * (visual.direction === "left" ? -1 : 1);
  const surfaceShadow =
    visual.shadow === "hard"
      ? `${offsetX}px ${visual.offset}px 0 ${outline}`
      : visual.shadow === "soft"
        ? "0 5px 16px rgb(0 0 0 / 20%)"
        : "none";
  return {
    version: 1,
    kind: "brand-lab-design-tokens",
    variation: { id: variation.id, name: variation.name },
    colors: { ...colors, outline },
    typography: { heading: font("heading"), body: font("body") },
    radii: { surface: radius[visual.radius] },
    border: {
      width: `${visual.borderWidth}px`,
      style: "solid",
      color: outline,
      treatment: visual.outline,
    },
    shadows: {
      surface: surfaceShadow,
      button: visual.button === "raised" ? surfaceShadow : "none",
    },
    button: {
      treatment: visual.button,
      background:
        visual.button === "outlined" ? colors.background : colors.primary,
      text: visual.button === "outlined" ? colors.text : colors.background,
    },
    motion: {
      intensity: visual.motion,
      duration: visual.motion === "none" ? "0ms" : "140ms",
      respectReducedMotion: true,
    },
    decoration: { pattern: visual.pattern, icons: visual.icons },
  } as const;
}
type Tokens = ReturnType<typeof designTokens>;
function fontStack(font: Tokens["typography"]["heading"]) {
  return font.family ? `"${font.family}", ${font.fallback}` : font.fallback;
}
function cssTokens(tokens: Tokens) {
  return {
    ...Object.fromEntries(
      Object.entries(tokens.colors).map(([key, value]) => [
        `color-${key}`,
        value,
      ]),
    ),
    "font-heading": fontStack(tokens.typography.heading),
    "font-body": fontStack(tokens.typography.body),
    "weight-heading": tokens.typography.heading.weight,
    "weight-body": tokens.typography.body.weight,
    "radius-surface": tokens.radii.surface,
    "border-width": tokens.border.width,
    "border-style": tokens.border.style,
    "shadow-surface": tokens.shadows.surface,
    "shadow-button": tokens.shadows.button,
    "button-background": tokens.button.background,
    "button-text": tokens.button.text,
    "motion-duration": tokens.motion.duration,
  };
}
const tokenValues = <T extends string | number>(entries: Record<string, T>) =>
  Object.fromEntries(
    Object.entries(entries).map(([key, value]) => [key, { value }]),
  );
export function pandaTheme(tokens: Tokens) {
  return {
    extend: {
      tokens: {
        colors: {
          brand: tokenValues({
            ...tokens.colors,
            buttonBackground: tokens.button.background,
            buttonText: tokens.button.text,
          }),
        },
        fonts: tokenValues({
          brandHeading: fontStack(tokens.typography.heading),
          brandBody: fontStack(tokens.typography.body),
        }),
        fontWeights: tokenValues({
          brandHeading: tokens.typography.heading.weight,
          brandBody: tokens.typography.body.weight,
        }),
        radii: tokenValues({ brandSurface: tokens.radii.surface }),
        borderWidths: tokenValues({ brand: tokens.border.width }),
        shadows: tokenValues({
          brandSurface: tokens.shadows.surface,
          brandButton: tokens.shadows.button,
        }),
        durations: tokenValues({ brand: tokens.motion.duration }),
      },
    },
  };
}
export function tokenArtifact(tokens: Tokens, format: TokenFormat) {
  const stem = `brand-${tokens.variation.id.toLowerCase()}`;
  if (format === "json")
    return {
      filename: `${stem}.tokens.json`,
      mime: "application/json",
      text: JSON.stringify(tokens, null, 2) + "\n",
    };
  if (format === "css") {
    const properties = Object.entries(cssTokens(tokens))
      .map(([key, value]) => `  --brand-${key}: ${value};`)
      .join("\n");
    return {
      filename: `${stem}.tokens.css`,
      mime: "text/css",
      text: `:root {\n${properties}\n}\n\n.brand-heading {\n  font-family: var(--brand-font-heading);\n  font-weight: var(--brand-weight-heading);\n}\n\n.brand-button {\n  background: var(--brand-button-background);\n  color: var(--brand-button-text);\n  border-radius: var(--brand-radius-surface);\n  transition-duration: var(--brand-motion-duration);\n}\n\n@media (prefers-reduced-motion: reduce) {\n  :root { --brand-motion-duration: 0ms; }\n}\n`,
    };
  }
  return {
    filename: `${stem}.panda.ts`,
    mime: "text/plain",
    text: `import { defineConfig } from "@pandacss/dev";\n\n// Merge theme.extend.tokens into your existing Panda config.\nexport default defineConfig(${JSON.stringify({ theme: pandaTheme(tokens) }, null, 2)});\n`,
  };
}

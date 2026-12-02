import type { Moodboard } from "./types";
export const guideFields = {
  aesthetic: "Aesthetic",
  shapes: "Shape rules",
  surfaces: "Outline and shadow rules",
  palette: "Palette rules",
  typography: "Typography rules",
  dos: "Do",
  donts: "Avoid",
  examples: "Examples",
  prompt: "Image prompt backbone",
  negative: "Negative guidance",
  generation: "Generation notes",
};
export type StyleGuide = Partial<Record<keyof typeof guideFields, string>>;
export function validateStyleGuide(value: unknown): StyleGuide {
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw new Error("styleGuide must be an object");
  const guide = value as Record<string, unknown>;
  const result: StyleGuide = {};
  for (const key of Object.keys(guideFields) as (keyof StyleGuide)[]) {
    const text = guide[key];
    if (text === undefined) continue;
    if (typeof text !== "string" || text.length > 4000)
      throw new Error(`styleGuide.${key} must be text up to 4,000 characters`);
    if (text) result[key] = text;
  }
  return result;
}
export function styleBrief(board: Moodboard, brief = false) {
  const guide = board.styleGuide ?? {};
  return [
    `${brief ? "Asset brief" : "Style prompt"} for ${board.name}`,
    board.description,
    `Palette: ${Object.entries(board.palette)
      .map(([role, hex]) => `${role} ${hex}`)
      .join(", ")}`,
    `Typography: ${board.typography.heading} / ${board.typography.body}`,
    ...(board.visualLanguage
      ? [
          `Visual language: ${Object.entries(board.visualLanguage)
            .map(([key, value]) => `${key} ${value}`)
            .join(", ")}`,
        ]
      : []),
    ...Object.entries(guideFields).flatMap(([key, label]) =>
      guide[key as keyof StyleGuide]
        ? [`${label}: ${guide[key as keyof StyleGuide]}`]
        : [],
    ),
  ]
    .filter(Boolean)
    .join("\n");
}

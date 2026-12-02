import { validateStyleGuide } from "./styleGuide";
import { validateVisual } from "./visualLanguage";
import type { MoodboardInput, Moodboard } from "./types";
import {
  activeVariation,
  parsePalette,
  parseVariations,
} from "./paletteVariations";

import { bundledFamilies, validFamily, validWeight } from "./fontCatalog";

export const fonts = bundledFamilies;
export const weights = (font: string) =>
  ["Lilita One", "Titan One"].includes(font) ? [400] : [400, 700];
export const defaults = { heading: "Lilita One", body: "Fredoka" };
export const newBoard: MoodboardInput = {
  name: "",
  description: "",
  tags: [],
  designNotes: [],
  references: [],
  typography: defaults,
  palette: {
    text: "#FFFFFF",
    background: "#2C1464",
    primary: "#FF5CB8",
    secondary: "#35D9FF",
    accent: "#FFE14D",
  },
};

function record(value: unknown, path: string): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw new Error(`${path} must be an object`);
  return value as Record<string, unknown>;
}
function string(value: unknown, path: string, max: number): string {
  if (typeof value !== "string" || value.length > max)
    throw new Error(`${path} must be text up to ${max} characters`);
  return value;
}
function array(value: unknown, path: string, max: number): unknown[] {
  if (!Array.isArray(value) || value.length > max)
    throw new Error(`${path} must be an array with up to ${max} items`);
  return value;
}
export function sourceUrl(value: string) {
  try {
    return ["https:", "http:"].includes(new URL(value).protocol);
  } catch {
    return false;
  }
}
export const assetName =
  /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\.(png|jpg|webp)$/;
export const imagePath = (value: string) =>
  /^\/demo\/[\w-]+\.svg$/.test(value) ||
  (value.startsWith("/local-assets/") && assetName.test(value.slice(14)));

export function validateBoard(value: unknown, legacy = false): MoodboardInput {
  const board = record(value, "moodboard");
  const name = string(board.name, "name", 120).trim();
  if (!name) throw new Error("name must not be blank");
  const paletteVariations =
    board.paletteVariations === undefined
      ? undefined
      : parseVariations(board.paletteVariations);
  const legacyPalette =
    board.palette === undefined && paletteVariations
      ? undefined
      : parsePalette(board.palette);
  const palette = paletteVariations
    ? activeVariation(paletteVariations).colors
    : legacyPalette!;
  const type = record(board.typography ?? defaults, "typography");
  const typography: MoodboardInput["typography"] = { ...defaults };
  for (const role of ["heading", "body"] as const) {
    const font = type[role] ?? defaults[role];
    if (!validFamily(font))
      throw new Error(`typography.${role} must be a valid font family name`);
    typography[role] = font;
    const key = `${role}Weight` as const;
    const weight = type[key];
    if (weight !== undefined) {
      if (
        !validWeight(weight) ||
        (fonts.includes(font) && !weights(font).includes(weight))
      )
        throw new Error(`typography.${key} is unsupported for ${font}`);
      typography[key] = weight;
    }
  }
  const ids = new Set<string>();
  return {
    name,
    description: string(board.description, "description", 2000),
    tags: array(board.tags, "tags", 20).map((tag, i) =>
      string(tag, `tags[${i}]`, 40),
    ),
    palette,
    ...(paletteVariations ? { paletteVariations } : {}),
    typography,
    ...(board.visualLanguage === undefined
      ? {}
      : { visualLanguage: validateVisual(board.visualLanguage) }),
    ...(board.styleGuide === undefined
      ? {}
      : { styleGuide: validateStyleGuide(board.styleGuide) }),
    designNotes: array(board.designNotes, "designNotes", 30).map((note, i) =>
      string(note, `designNotes[${i}]`, 500),
    ),
    references: array(board.references, "references", 100).map((value, i) => {
      const path = `references[${i}]`;
      const ref = record(value, path);
      const image = string(ref.image ?? "", `${path}.image`, 500);
      if (image && !imagePath(image) && !legacy)
        throw new Error(`${path}.image must be a bundled or local asset path`);
      const url = string(ref.sourceUrl ?? "", `${path}.sourceUrl`, 2000);
      if (url && !sourceUrl(url))
        throw new Error(`${path}.sourceUrl must be an HTTP or HTTPS URL`);
      let id = typeof ref.id === "string" && ref.id.length <= 120 ? ref.id : "";
      if (!id || ids.has(id)) {
        id = `reference-${i + 1}`;
        while (ids.has(id)) id += "-copy";
      }
      ids.add(id);
      return {
        id,
        image: imagePath(image) ? image : "",
        title: string(ref.title, `${path}.title`, 200),
        description: string(ref.description, `${path}.description`, 2000),
        sourceUrl: url || undefined,
        attribution:
          string(ref.attribution ?? "", `${path}.attribution`, 200) ||
          undefined,
      };
    }),
  };
}

export function importDocument(value: unknown): MoodboardInput[] {
  if (Array.isArray(value)) {
    if (!value.length || value.length > 100)
      throw new Error("Legacy import must contain 1 to 100 moodboards");
    return value.map((board, i) => {
      try {
        return validateBoard(board, true);
      } catch (error) {
        throw new Error(`Moodboard ${i + 1}: ${(error as Error).message}`, {
          cause: error,
        });
      }
    });
  }
  const object = record(value, "document");
  if (!("version" in object)) return [validateBoard(object, true)];
  if (object.version !== 1)
    throw new Error(
      "Unsupported schema version. Export as Brand Lab version 1.",
    );
  return [validateBoard(object.moodboard)];
}

export function parseDocument(text: string) {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch (error) {
    throw new Error(`Invalid JSON: ${(error as Error).message}`, {
      cause: error,
    });
  }
  return importDocument(value);
}

export function exportDocument(board: Moodboard) {
  return (
    JSON.stringify(
      {
        version: 1,
        moodboard: {
          id: board.id,
          createdAt: board.createdAt,
          updatedAt: board.updatedAt,
          ...validateBoard(board, true),
        },
      },
      null,
      2,
    ) + "\n"
  );
}

export const exampleDocument = JSON.stringify(
  {
    version: 1,
    moodboard: {
      ...newBoard,
      name: "Midnight Arcade",
      description: "Bright controls on a dark arcade backdrop.",
      tags: ["playful", "retro"],
      designNotes: ["Use the accent for the countdown."],
      references: [],
    },
  },
  null,
  2,
);

export function aiPrompt(style: string) {
  return `Create a coherent visual identity moodboard for Brand Lab. Style direction: ${style.trim() || "Choose a distinctive direction."}
Return valid JSON only, without Markdown fences, using exactly this versioned structure:
${exampleDocument}
Include a name, short description, mood tags, concise design notes, and five six-digit HEX colors. Choose heading and body fonts from: ${fonts.join(", ")}.
For verified inspiration links, references may contain objects with title, description, sourceUrl and optional attribution. Never invent source URLs. Leave references empty if no links are verified. Omit IDs, timestamps, image paths and machine-specific fields.`;
}

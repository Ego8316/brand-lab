import { toHex, toHsl } from "./colors";
import {
  isHexColor,
  paletteRoles,
  type Palette,
  type PaletteRole,
} from "./types";

export interface PaletteVariation {
  id: string;
  name: string;
  notes?: string;
  colors: Palette;
}
export interface PaletteVariations {
  version: 1;
  activeId: string;
  items: PaletteVariation[];
}
export type PaletteBoard = {
  palette: Palette;
  paletteVariations?: PaletteVariations;
};
export function variationsOf(board: PaletteBoard): PaletteVariations {
  return (
    board.paletteVariations ?? {
      version: 1,
      activeId: "default",
      items: [{ id: "default", name: "Default", colors: board.palette }],
    }
  );
}
export function activeVariation(set: PaletteVariations) {
  return set.items.find((item) => item.id === set.activeId) ?? set.items[0];
}
export function withVariations<T extends PaletteBoard>(
  board: T,
  set: PaletteVariations,
): T {
  const active = activeVariation(set);
  return {
    ...board,
    palette: active.colors,
    paletteVariations: { ...set, activeId: active.id },
  };
}
export function deleteVariation(
  set: PaletteVariations,
  id: string,
): PaletteVariations {
  if (set.items.length <= 1) return set;
  const items = set.items.filter((item) => item.id !== id);
  return {
    ...set,
    items,
    activeId: items.some((item) => item.id === set.activeId)
      ? set.activeId
      : items[0].id,
  };
}
export function withPalette<T extends PaletteBoard>(board: T, colors: Palette) {
  const set = variationsOf(board);
  return withVariations(board, {
    ...set,
    items: set.items.map((item) =>
      item.id === set.activeId ? { ...item, colors } : item,
    ),
  });
}
export function parsePalette(value: unknown, path = "palette"): Palette {
  const colors = value as Partial<Palette> | undefined;
  return Object.fromEntries(
    paletteRoles.map((role) => {
      const color = colors?.[role];
      if (typeof color !== "string" || !isHexColor(color))
        throw new Error(`${path}.${role} must be a six-digit HEX color`);
      return [role, color.toUpperCase()];
    }),
  ) as Palette;
}
export function parseVariations(value: unknown): PaletteVariations {
  const set = value as Partial<PaletteVariations> | null;
  if (
    set?.version !== 1 ||
    !Array.isArray(set.items) ||
    !set.items.length ||
    set.items.length > 40
  )
    throw new Error("paletteVariations must be version 1 with 1–40 items");
  const ids = new Set<string>();
  const items = set.items.map((item, index) => {
    if (
      !item ||
      typeof item.id !== "string" ||
      !/^[\w-]{1,100}$/.test(item.id) ||
      ids.has(item.id)
    )
      throw new Error(`paletteVariations item ${index + 1} needs a unique ID`);
    if (
      typeof item.name !== "string" ||
      !item.name.trim() ||
      item.name.length > 80
    )
      throw new Error("Variation name must contain 1–80 characters");
    if (
      item.notes !== undefined &&
      (typeof item.notes !== "string" || item.notes.length > 1000)
    )
      throw new Error("Variation notes must be at most 1,000 characters");
    ids.add(item.id);
    return {
      id: item.id,
      name: item.name.trim(),
      notes: item.notes,
      colors: parsePalette(
        item.colors,
        `paletteVariations.items[${index}].colors`,
      ),
    };
  });
  return {
    version: 1,
    items,
    activeId:
      typeof set.activeId === "string" && ids.has(set.activeId)
        ? set.activeId
        : items[0].id,
  };
}
export function paletteSuggestions(
  colors: Palette,
  locked: ReadonlySet<PaletteRole>,
) {
  return [
    { name: "Cooler hue", h: -15, s: 0, l: 0 },
    { name: "Softer color", h: 0, s: -12, l: 5 },
    { name: "Brighter color", h: 0, s: 8, l: 8 },
  ].map((step) => ({
    name: step.name,
    colors: Object.fromEntries(
      paletteRoles.map((role) => {
        if (locked.has(role)) return [role, colors[role]];
        const color = toHsl(colors[role]);
        return [
          role,
          toHex({
            h: color.h + step.h,
            s: color.s + step.s,
            l: color.l + step.l,
          }),
        ];
      }),
    ) as Palette,
  }));
}

import { expect, test } from "bun:test";
import {
  exportDocument,
  newBoard,
  parseDocument,
  validateBoard,
} from "../shared/document";
import {
  activeVariation,
  deleteVariation,
  paletteSuggestions,
  variationsOf,
  withPalette,
  withVariations,
} from "../shared/paletteVariations";
import {
  editHistory,
  isDirty,
  moveHistory,
  startHistory,
} from "../shared/history";
import { isHexColor } from "../shared/types";

test("legacy palettes become a default and variation edits isolate colors", () => {
  const original = {
    ...newBoard,
    name: "Board",
    id: "example",
    createdAt: "",
    updatedAt: "",
  };
  const legacy = variationsOf(original);
  expect(activeVariation(legacy).colors).toEqual(original.palette);
  expect(deleteVariation(legacy, "default")).toBe(legacy);
  const board = withVariations(original, {
    ...legacy,
    activeId: "alternate",
    items: [
      ...legacy.items,
      { id: "alternate", name: "Alternate", colors: legacy.items[0].colors },
    ],
  });
  const changed = withPalette(board, { ...board.palette, accent: "#FF0000" });
  const history = editHistory(startHistory(board), changed);
  expect(isDirty(history.present, board)).toBe(true);
  expect(moveHistory(history, "undo").present).toEqual(board);
  expect(changed.paletteVariations?.items[0].colors).toEqual(original.palette);
  expect(parseDocument(exportDocument(changed))[0].paletteVariations).toEqual(
    changed.paletteVariations,
  );
  expect(
    validateBoard({
      ...changed,
      paletteVariations: { ...changed.paletteVariations, activeId: "missing" },
    }).palette,
  ).toEqual(original.palette);
  expect(deleteVariation(variationsOf(changed), "alternate").activeId).toBe(
    "default",
  );
});

test("suggestions are deterministic, bounded, and honor role locks", () => {
  const locked = new Set(["primary"] as const);
  const suggestions = paletteSuggestions(newBoard.palette, locked);
  expect(suggestions).toEqual(paletteSuggestions(newBoard.palette, locked));
  for (const { colors } of suggestions) {
    expect(colors.primary).toBe(newBoard.palette.primary);
    expect(Object.values(colors).every(isHexColor)).toBe(true);
  }
});

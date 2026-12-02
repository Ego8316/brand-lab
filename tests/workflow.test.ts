import { expect, test } from "bun:test";
import {
  editHistory,
  isDirty,
  moveHistory,
  startHistory,
} from "../shared/history";
import {
  fontOptions,
  googleFontUrl,
  parseCatalog,
} from "../shared/fontCatalog";
import { toHex, toHsl, variants } from "../shared/colors";
import { comparisonIds, previewVariables } from "../shared/preview";
import { defaults, newBoard, parseDocument } from "../shared/document";

test("groups edits, preserves a saved checkpoint and clears redo on branching", () => {
  const original = { name: "A" };
  const group = {};
  let history = editHistory(startHistory(original), { name: "Ab" }, group);
  const saved = { name: "About" };
  history = editHistory(history, saved, group);
  expect(history.past).toEqual([original]);
  expect(isDirty(history.present, saved)).toBe(false);
  history = moveHistory(history, "undo");
  expect(history.present).toEqual(original);
  expect(isDirty(history.present, saved)).toBe(true);
  expect(isDirty(moveHistory(history, "redo").present, saved)).toBe(false);
  expect(editHistory(history, { name: "Another" }).future).toHaveLength(0);
});

test("history is bounded and switching or importing a board starts a fresh session", () => {
  let history = startHistory(0);
  for (let value = 1; value <= 150; value++)
    history = editHistory(history, value);
  expect(history.past).toHaveLength(100);
  const another = startHistory(500);
  expect(moveHistory(another, "undo")).toBe(another);
  expect(moveHistory(another, "redo")).toBe(another);
});

test("parses normal Google Fonts and constructs URLs only for catalog members", () => {
  const catalog = parseCatalog([
    {
      type: "google",
      family: "Roboto Mono",
      styles: ["normal"],
      category: "monospace",
      weights: [700, 400, 400, -1],
    },
    { type: "google", family: "Bad&font", styles: ["normal"], weights: [400] },
    { type: "other", family: "Private", styles: ["normal"], weights: [400] },
  ]);
  expect(catalog).toEqual([
    { family: "Roboto Mono", category: "monospace", weights: [400, 700] },
  ]);
  expect(googleFontUrl(catalog, "Roboto Mono", 700)).toBe(
    "https://fonts.googleapis.com/css2?family=Roboto+Mono%3Awght%40700&display=swap",
  );
  expect(googleFontUrl(catalog, "Unknown", 400)).toBeNull();
  expect(googleFontUrl(catalog, "Roboto Mono", 500)).toBeNull();
  expect(googleFontUrl(catalog, "Lilita One", 400)).toBeNull();
  expect(fontOptions([], "Lilita One")?.weights).toEqual([400]);
  expect(() => parseCatalog([])).toThrow();
  const typography = {
    heading: "Roboto Mono",
    body: "Fredoka",
    headingWeight: 700,
  };
  expect(
    parseDocument(
      JSON.stringify({ ...newBoard, name: "Online", typography }),
    )[0].typography,
  ).toEqual(typography);
});

test("HEX and HSL round-trip and variants make bounded, predictable changes", () => {
  for (const hex of [
    "#FFFFFF",
    "#000000",
    "#FF0000",
    "#808080",
    "#11AAFF",
    "#2C1464",
  ]) {
    expect(toHex(toHsl(hex))).toBe(hex);
  }
  const original = toHsl("#885544");
  const options = variants(original);
  expect(toHsl(options.Lighter).l).toBeGreaterThan(original.l);
  expect(toHsl(options.Darker).l).toBeLessThan(original.l);
  expect(toHsl(options["More saturated"]).s).toBeGreaterThan(original.s);
  expect(toHsl(options["Less saturated"]).s).toBeLessThan(original.s);
  expect(options["Shift hue"]).not.toBe("#885544");
});

test("comparison selects existing IDs and preview variables are independent", () => {
  expect(comparisonIds(["a", "b"], ["", "missing"])).toEqual(["a", "b"]);
  expect(comparisonIds(["a", "b"], ["b", "a"])).toEqual(["b", "a"]);
  expect(comparisonIds(["a"], ["b", "a"])).toEqual(["a", "a"]);
  const a = previewVariables(newBoard.palette, defaults);
  const b = previewVariables(
    { ...newBoard.palette, background: "#000000" },
    { ...defaults, heading: "Outfit" },
  );
  expect(a["--preview-background"]).not.toBe(b["--preview-background"]);
  expect(a["--preview-heading"]).not.toBe(b["--preview-heading"]);
  expect(a["--preview-body"]).toBe(b["--preview-body"]);
});

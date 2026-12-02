import { expect, test } from "bun:test";
import {
  defaults,
  exampleDocument,
  exportDocument,
  newBoard,
  parseDocument,
} from "../shared/document";

test("example and older documents use the default typography", () => {
  expect(parseDocument(exampleDocument)[0].typography).toEqual(defaults);
  expect(
    parseDocument(
      JSON.stringify([{ ...newBoard, name: "Old", typography: undefined }]),
    )[0].typography,
  ).toEqual(defaults);
});

test("exports Unicode and portable image references with saved metadata", () => {
  const image = "/local-assets/00000000-0000-0000-0000-000000000000.webp";
  const board = {
    ...newBoard,
    name: "Étoiles 🎨",
    id: "board",
    createdAt: "2026-01-01",
    updatedAt: "2026-01-02",
    typography: { heading: "Outfit", body: "DM Sans", bodyWeight: 700 },
    references: [
      { id: "asset", title: "Local", description: "", image },
      {
        id: "unsafe",
        title: "Old",
        description: "",
        image: "/private/picture.png",
      },
    ],
  };
  const output = exportDocument(board);
  expect(JSON.parse(output)).toMatchObject({
    version: 1,
    moodboard: { id: "board", name: board.name, createdAt: board.createdAt },
  });
  expect(output).not.toContain("/private/");
  expect(parseDocument(output)[0].references[0].image).toBe(image);
  expect(parseDocument(output)[0].typography).toEqual(board.typography);
});

test("reports malformed JSON, unknown versions and specific invalid fields", () => {
  expect(() => parseDocument("{")).toThrow("Invalid JSON");
  expect(() => parseDocument('{"version":2}')).toThrow(
    "Unsupported schema version",
  );
  expect(() =>
    parseDocument(exampleDocument.replace("#FFFFFF", "red")),
  ).toThrow("palette.text");
  expect(() =>
    parseDocument(exampleDocument.replace("Lilita One", "Invalid;Font")),
  ).toThrow("typography.heading");
});

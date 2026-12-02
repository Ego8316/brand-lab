import { expect, test } from "bun:test";
import {
  moveReference,
  referenceImageStatus,
  resolvePreviewContent,
} from "../shared/workspace";
import { newBoard, validateBoard } from "../shared/document";

test("reference reorder stays immutable and survives document validation", () => {
  const references = ["a", "b"].map((id) => ({
    id,
    title: id,
    image: "",
    description: "",
  }));
  const ordered = moveReference(references, 1, -1);
  expect(
    validateBoard({
      ...newBoard,
      name: "Board",
      references: ordered,
    }).references.map((ref) => ref.id),
  ).toEqual(["b", "a"]);
  expect(references.map((ref) => ref.id)).toEqual(["a", "b"]);
  expect(moveReference(references, 0, -1)).toBe(references);
});

test("missing and remote images resolve to a visible placeholder", () => {
  expect(referenceImageStatus("/demo/toy-blocks.svg", false)).toBeNull();
  expect(referenceImageStatus("/demo/toy-blocks.svg", true)).toBe(
    "Image unavailable",
  );
  expect(referenceImageStatus("https://example.com/a.png", false)).toBe(
    "Image unavailable",
  );
  expect(referenceImageStatus("", false)).toBe("Source link only");
});

test("local preview content has independent defaults and leaves the board alone", () => {
  expect(
    resolvePreviewContent({ title: "Demo", players: "One, Two", cta: "Join" }),
  ).toEqual({
    title: "Demo",
    players: ["One", "Two"],
    cta: "Join",
    room: "PLAY",
  });
  expect(newBoard.name).toBe("");
  expect(resolvePreviewContent().title).toBe("Ready to play?");
});

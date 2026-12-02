import { expect, test } from "bun:test";
import {
  defaultVisual,
  validateVisual,
  visualPresets,
  visualVariables,
} from "../shared/visualLanguage";
import { exportDocument, newBoard, parseDocument } from "../shared/document";
import { editHistory, moveHistory, startHistory } from "../shared/history";

test("legacy defaults and bounded portable settings", () => {
  const board = {
    ...newBoard,
    name: "Example",
    id: "id",
    createdAt: "",
    updatedAt: "",
  };
  expect(validateVisual(undefined)).toEqual(defaultVisual);
  expect(() => validateVisual({ shadow: "url(unsafe)" })).toThrow("shadow");
  expect(() => validateVisual({ offset: 100 })).toThrow("offset");
  const visualLanguage = visualPresets["Chunky cartoon"];
  const edited = { ...board, visualLanguage };
  expect(parseDocument(exportDocument(edited))[0].visualLanguage).toEqual(
    visualLanguage,
  );
  expect(
    moveHistory(editHistory(startHistory(board), edited), "undo").present,
  ).toEqual(board);
});

test("isolated preview variables and reduced motion", () => {
  const settings = visualPresets["Chunky cartoon"];
  expect(visualVariables(settings)["--visual-radius"]).toBe("28px");
  expect(visualVariables()["--visual-radius"]).toBe("14px");
  expect(visualVariables(settings)["--visual-hover"]).not.toBe("none");
  expect(visualVariables(settings, true)["--visual-hover"]).toBe("none");
});

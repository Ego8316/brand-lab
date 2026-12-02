import { expect, test } from "bun:test";
import { canvasScale, stepZoom } from "../shared/canvas";
import {
  bestInk,
  contrastLevel,
  panelBackground,
  previewContrast,
} from "../shared/previewContrast";
import { editHistory, moveHistory, startHistory } from "../shared/history";
import {
  featuredPresets,
  matchingPreset,
  visualPresets,
} from "../shared/visualLanguage";
import { normalizeHex } from "../shared/types";

test("Fit adapts to available width while explicit zoom scales the same artboard", () => {
  expect(canvasScale(1000, "Fit")).toEqual({ width: 1000, scale: 1 });
  expect(canvasScale(840, "Fit", true)).toEqual({ width: 640, scale: 1 });
  expect(canvasScale(330, "Fit")).toEqual({ width: 360, scale: 330 / 360 });
  expect(canvasScale(330, 75)).toEqual({ width: 360, scale: 0.75 });
  expect(canvasScale(330, 100)).toEqual({ width: 360, scale: 1 });
  expect(stepZoom("Fit", 0.9, 1)).toBe(100);
  expect(stepZoom(198, 1, 1)).toBe(200);
  expect(stepZoom(28, 1, -1)).toBe(25);
});

test("preset matching follows exact settings and supports undo", () => {
  expect(featuredPresets).toHaveLength(4);
  const sample = visualPresets["Bubble Pop"];
  const changed = { ...sample, borderWidth: 3 };
  const history = editHistory(startHistory(sample), changed);
  expect(matchingPreset(changed)).toBeUndefined();
  expect(matchingPreset(moveHistory(history, "undo").present)?.label).toBe(
    "Bubble Pop",
  );
});

test("contrast uses rendered panels, button treatment and appropriate thresholds", () => {
  const palette = {
    text: "#777777",
    background: "#FFFFFF",
    primary: "#DDDDDD",
    secondary: "#0000FF",
    accent: "#000000",
  };
  expect(panelBackground("#000000")).toBe("#212121");
  expect(contrastLevel(4.499)).toBe("AA large text only");
  expect(
    previewContrast(palette, "lobby").find(
      (pair) => pair.name === "Player names on panel",
    )?.warning,
  ).toBe(true);
  expect(previewContrast(palette, "results", true)[1].background).toBe(
    "#FFFFFF",
  );
  expect(bestInk(["#FFFFFF", "#DDDDDD"])).toBe("#000000");
  expect(normalizeHex("#12")).toBeNull();
  expect(normalizeHex("#abc")).toBe("#AABBCC");
  expect(normalizeHex("#123456")).toBe("#123456");
});

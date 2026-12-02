import { describe, expect, test } from "bun:test";
import { contrastRatio, isHexColor, normalizeHex } from "../shared/types";

describe("palette utilities", () => {
  test("validates strict six-digit colors", () => {
    expect(isHexColor("#A1b2C3")).toBe(true);
    expect(isHexColor("red")).toBe(false);
    expect(isHexColor("#1234")).toBe(false);
  });
  test("normalizes shorthand and casing", () => {
    expect(normalizeHex(" #f0a ")).toBe("#FF00AA");
    expect(normalizeHex("#ab12ef")).toBe("#AB12EF");
    expect(normalizeHex("oops")).toBeNull();
  });
  test("calculates known contrast ratios", () => {
    expect(contrastRatio("#FFFFFF", "#000000")).toBeCloseTo(21);
    expect(contrastRatio("#777777", "#FFFFFF")).toBeCloseTo(4.48, 1);
  });
});

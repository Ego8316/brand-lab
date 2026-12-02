import { contrastRatio, type Palette, type PaletteRole } from "./types";
import type { Scenario } from "./preview";

export const playerPanelTint = 0.13;
export function panelBackground(background: string) {
  return (
    "#" +
    [1, 3, 5]
      .map((index) =>
        Math.round(
          parseInt(background.slice(index, index + 2), 16) *
            (1 - playerPanelTint) +
            255 * playerPanelTint,
        )
          .toString(16)
          .padStart(2, "0"),
      )
      .join("")
      .toUpperCase()
  );
}
export function contrastLevel(ratio: number) {
  return ratio >= 4.5
    ? "AA normal text"
    : ratio >= 3
      ? "AA large text only"
      : "Below AA for text";
}
export function bestInk(backgrounds: string[]) {
  const lowest = (ink: string) =>
    Math.min(...backgrounds.map((bg) => contrastRatio(ink, bg)));
  return lowest("#000000") >= lowest("#FFFFFF") ? "#000000" : "#FFFFFF";
}
export function previewContrast(
  palette: Palette,
  scenario: Scenario,
  outlined = false,
) {
  function pair(
    name: string,
    foreground: PaletteRole,
    background: string,
    large = false,
  ) {
    const ratio = contrastRatio(palette[foreground], background);
    return {
      name,
      foreground,
      background,
      ratio,
      warning: ratio < (large ? 3 : 4.5),
    };
  }
  return [
    pair(
      scenario === "lobby" ? "Body & room label" : "Body text",
      "text",
      palette.background,
    ),
    ...(scenario === "lobby"
      ? [
          pair(
            "Player names on panel",
            "text",
            panelBackground(palette.background),
          ),
        ]
      : []),
    pair(
      "Primary button label",
      outlined ? "text" : "background",
      outlined ? palette.background : palette.primary,
    ),
    ...(scenario === "lobby"
      ? [
          pair("Player number · primary", "background", palette.primary),
          pair("Player number · secondary", "background", palette.secondary),
          pair("Countdown", "background", palette.accent, true),
        ]
      : []),
    ...(scenario === "results"
      ? [pair("Score", "accent", palette.background, true)]
      : []),
  ];
}

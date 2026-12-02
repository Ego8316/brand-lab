import {
  isHexColor,
  paletteRoles,
  type Moodboard,
  type Palette,
} from "./types";
import { validFamily } from "./fontCatalog";

export const scenarios = {
  lobby: "Game Lobby",
  selection: "Game Selection",
  results: "Results Screen",
} as const;
export type Scenario = keyof typeof scenarios;

export function previewVariables(
  palette: Palette,
  typography: Moodboard["typography"],
) {
  const variables: Record<string, string | number> = {};
  for (const role of paletteRoles)
    variables[`--preview-${role}`] = isHexColor(palette[role])
      ? palette[role]
      : "#808080";
  for (const role of ["heading", "body"] as const) {
    const family = typography[role];
    variables[`--preview-${role}`] = validFamily(family)
      ? `"${family}", system-ui, sans-serif`
      : "system-ui, sans-serif";
    const weight = typography[`${role}Weight`];
    variables[`--preview-${role}-weight`] =
      weight && Number.isInteger(weight) && weight >= 100 && weight <= 900
        ? weight
        : 400;
  }
  return variables;
}

export function comparisonIds(
  ids: string[],
  selected: [string, string],
): [string, string] {
  const left = ids.includes(selected[0]) ? selected[0] : (ids[0] ?? "");
  return [
    left,
    ids.includes(selected[1])
      ? selected[1]
      : (ids.find((id) => id !== left) ?? left),
  ];
}

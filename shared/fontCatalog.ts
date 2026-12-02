export const bundledFamilies = [
  "Lilita One",
  "Fredoka",
  "Nunito",
  "Outfit",
  "Titan One",
  "Bricolage Grotesque",
  "DM Sans",
];
export interface CatalogFont {
  family: string;
  category: string;
  weights: number[];
}
export const validFamily = (value: unknown): value is string =>
  typeof value === "string" &&
  /^[\p{L}\p{N}][\p{L}\p{N} -]{0,99}$/u.test(value) &&
  value.trim() === value;
export const validWeight = (value: unknown): value is number =>
  typeof value === "number" &&
  Number.isInteger(value) &&
  value >= 100 &&
  value <= 900;
export const bundledCatalog: CatalogFont[] = bundledFamilies.map((family) => ({
  family,
  category: ["Lilita One", "Titan One"].includes(family)
    ? "display"
    : "sans-serif",
  weights: ["Lilita One", "Titan One"].includes(family) ? [400] : [400, 700],
}));
export function parseCatalog(value: unknown): CatalogFont[] {
  if (!Array.isArray(value)) throw new Error("Invalid Fontsource catalog");
  const families = new Map<string, CatalogFont>();
  for (const item of value) {
    if (
      !item ||
      item.type !== "google" ||
      !validFamily(item.family) ||
      !Array.isArray(item.styles) ||
      !item.styles.includes("normal") ||
      !Array.isArray(item.weights)
    )
      continue;
    const weights: number[] = [
      ...new Set<number>(item.weights.filter(validWeight)),
    ].sort((a, b) => a - b);
    if (weights.length)
      families.set(item.family, {
        family: item.family,
        category: typeof item.category === "string" ? item.category : "other",
        weights,
      });
  }
  if (!families.size) throw new Error("No usable Google Fonts in catalog");
  return [...families.values()].sort((a, b) =>
    a.family.localeCompare(b.family),
  );
}
export function fontOptions(catalog: CatalogFont[], family: string) {
  return (
    bundledCatalog.find((font) => font.family === family) ??
    catalog.find((font) => font.family === family)
  );
}
export function googleFontUrl(
  catalog: CatalogFont[],
  family: string,
  weight: number,
) {
  if (
    !validFamily(family) ||
    !validWeight(weight) ||
    bundledFamilies.includes(family) ||
    !catalog.some(
      (font) => font.family === family && font.weights.includes(weight),
    )
  )
    return null;
  const query = new URLSearchParams({
    family: `${family}:wght@${weight}`,
    display: "swap",
  });
  return `https://fonts.googleapis.com/css2?${query}`;
}

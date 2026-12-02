import { imagePath } from "./document";

export function moveReference<T>(
  items: T[],
  index: number,
  offset: -1 | 1,
): T[] {
  const next = index + offset;
  if (index < 0 || index >= items.length || next < 0 || next >= items.length)
    return items;
  const ordered = [...items];
  [ordered[index], ordered[next]] = [ordered[next], ordered[index]];
  return ordered;
}

export function referenceImageStatus(image: string, failed: boolean) {
  return !image
    ? "Source link only"
    : failed || !imagePath(image)
      ? "Image unavailable"
      : null;
}

export const previewDefaults = { title: "", players: "", cta: "", room: "" };
export type PreviewContent = typeof previewDefaults;
export function resolvePreviewContent(content: Partial<PreviewContent> = {}) {
  return {
    title: content.title?.trim() || "Ready to play?",
    players:
      content.players
        ?.split(",")
        .map((name) => name.trim())
        .filter(Boolean)
        .slice(0, 4) ?? [],
    cta: content.cta?.trim() || "Add player",
    room: content.room?.trim() || "PLAY",
  };
}

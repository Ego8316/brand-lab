import { assetName, sourceUrl } from "./document";
import type { Moodboard } from "./types";
export const assetCategories = [
  "logos",
  "icons",
  "mascots",
  "stickers",
  "backgrounds",
  "references",
  "other",
] as const;
export type Category = (typeof assetCategories)[number];
export interface AssetMetadata {
  title: string;
  description: string;
  tags: string[];
  category: Category;
  credit: string;
  source: string;
  licensing: string;
  prompt: string;
  tool: string;
}
export interface LocalAsset extends AssetMetadata {
  id: string;
  missing: boolean;
}
export const assetPath = (id: string) => `/local-assets/${id}`;
export function checkedAssetId(id: string) {
  if (!assetName.test(id)) throw new Error("Invalid local asset ID");
  return id;
}
export function assetMetadata(value: unknown): AssetMetadata {
  if (!value || typeof value !== "object")
    throw new Error("Invalid asset metadata");
  const data = value as Record<string, unknown>;
  function field(key: string, max: number) {
    const item = data[key] ?? "";
    if (typeof item !== "string" || item.length > max)
      throw new Error(`${key} must be text of at most ${max} characters`);
    return item.trim();
  }
  const title = field("title", 180);
  if (!title) throw new Error("Asset title is required");
  const source = field("source", 2000);
  if (source && !sourceUrl(source))
    throw new Error("Use an HTTP or HTTPS source URL");
  const category = data.category ?? "other";
  if (!assetCategories.includes(category as Category))
    throw new Error("Invalid asset category");
  const tags = data.tags ?? [];
  if (
    !Array.isArray(tags) ||
    tags.length > 30 ||
    tags.some((tag) => typeof tag !== "string" || tag.length > 60)
  )
    throw new Error("Use up to 30 tags of at most 60 characters");
  return {
    title,
    source,
    category: category as Category,
    tags,
    description: field("description", 2000),
    credit: field("credit", 180),
    licensing: field("licensing", 2000),
    prompt: field("prompt", 4000),
    tool: field("tool", 180),
  };
}
export function assetUsers(boards: Moodboard[], id: string) {
  return boards.filter((board) =>
    board.references.some((ref) => ref.image === assetPath(id)),
  );
}
export function filterAssets(
  assets: LocalAsset[],
  query: string,
  category: Category | "",
) {
  const term = query.trim().toLowerCase();
  return assets.filter(
    (asset) =>
      (!category || asset.category === category) &&
      [asset.title, ...asset.tags].some((value) =>
        value.toLowerCase().includes(term),
      ),
  );
}
export function attachAsset(board: Moodboard, asset: LocalAsset): Moodboard {
  if (assetUsers([board], asset.id).length) return board;
  return {
    ...board,
    references: [
      ...board.references,
      {
        id: crypto.randomUUID(),
        image: assetPath(asset.id),
        title: asset.title.slice(0, 180),
        description: asset.description,
        attribution: asset.credit || undefined,
        sourceUrl: asset.source || undefined,
      },
    ],
  };
}
export function detachAsset(board: Moodboard, id: string): Moodboard {
  return {
    ...board,
    references: board.references.filter((ref) => ref.image !== assetPath(id)),
  };
}

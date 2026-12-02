import {
  lstat,
  readFile,
  readdir,
  rename,
  unlink,
  writeFile,
} from "node:fs/promises";
import { join } from "node:path";
import sharp from "sharp";
import {
  assetMetadata,
  assetUsers,
  checkedAssetId,
  type AssetMetadata,
  type LocalAsset,
} from "../shared/assets";
import { assetName } from "../shared/document";
import {
  ASSET_ROOT,
  DATA_ROOT,
  ensureStore,
  listMoodboards,
  transaction,
} from "./store";

const indexPath = join(DATA_ROOT, "assets.json");
const mime = {
  png: "image/png",
  jpeg: "image/jpeg",
  webp: "image/webp",
} as const;
export async function decodeUpload(file: File) {
  const bytes = Buffer.from(await file.arrayBuffer());
  if (!bytes.length || bytes.length > 5 * 1024 * 1024)
    throw new Error("Images must be between 1 byte and 5 MB");
  try {
    const decoder = sharp(bytes, {
      limitInputPixels: 20_000_000,
      failOn: "warning",
    });
    const { format, width, height, pages } = await decoder.metadata();
    if (
      (format !== "png" && format !== "jpeg" && format !== "webp") ||
      file.type !== mime[format]
    )
      throw new Error("Unsupported image type");
    if (
      !width ||
      !height ||
      width > 6000 ||
      height > 6000 ||
      width * height > 20_000_000 ||
      (pages ?? 1) > 1
    )
      throw new Error("Unsupported image dimensions or frames");
    await decoder.raw().toBuffer();
    return {
      bytes,
      ext: format === "jpeg" ? "jpg" : format,
      mime: mime[format],
    };
  } catch (error) {
    throw new Error(
      "Only valid single-frame PNG, JPEG and WebP images up to 6,000 pixels per side and 20 megapixels are accepted",
      { cause: error },
    );
  }
}
async function metadataIndex(): Promise<Record<string, AssetMetadata>> {
  await ensureStore();
  try {
    return JSON.parse(await readFile(indexPath, "utf8"));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    return {};
  }
}
async function writeIndex(data: Record<string, AssetMetadata>) {
  const temporary = `${indexPath}.${crypto.randomUUID()}.tmp`;
  try {
    await writeFile(temporary, JSON.stringify(data, null, 2) + "\n", {
      flag: "wx",
    });
    await rename(temporary, indexPath);
  } finally {
    await unlink(temporary).catch(() => {});
  }
}
export async function listAssets(): Promise<LocalAsset[]> {
  const index = await metadataIndex();
  const files = await readdir(ASSET_ROOT, { withFileTypes: true });
  const ids = new Set(
    files
      .filter((file) => file.isFile() && assetName.test(file.name))
      .map((file) => file.name),
  );
  const referenced = (await listMoodboards()).flatMap(
    (board) => board.references,
  );
  const labels = new Map(
    referenced
      .filter((ref) => ref.image.startsWith("/local-assets/"))
      .map((ref) => [ref.image.slice(14), ref.title]),
  );
  return [...new Set([...ids, ...Object.keys(index), ...labels.keys()])]
    .filter((id) => assetName.test(id))
    .map((id) => ({
      id,
      missing: !ids.has(id),
      ...(index[id] ??
        assetMetadata({ title: labels.get(id) || id, category: "references" })),
    }));
}
export function saveAsset(id: string, data: unknown) {
  checkedAssetId(id);
  const metadata = assetMetadata(data);
  return transaction(async () => {
    const index = await metadataIndex();
    index[id] = metadata;
    await writeIndex(index);
    return { id, ...metadata };
  });
}
export function removeAsset(id: string) {
  checkedAssetId(id);
  return transaction(async () => {
    if (assetUsers(await listMoodboards(), id).length)
      throw new Error(
        "Detach this image from every moodboard before deleting it",
      );
    const index = await metadataIndex();
    const path = join(ASSET_ROOT, id);
    const stat = await lstat(path).catch((error) => {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
      return null;
    });
    if (stat && !stat.isFile()) throw new Error("Asset is not a regular file");
    if (stat) await unlink(path);
    delete index[id];
    await writeIndex(index);
    return { removed: true };
  });
}

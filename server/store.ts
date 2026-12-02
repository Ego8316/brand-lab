import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { Moodboard, MoodboardInput } from "../shared/types";
import { isHexColor, paletteRoles } from "../shared/types";

export const DATA_ROOT = join(process.cwd(), ".brand-lab");
export const DATA_FILE = join(DATA_ROOT, "moodboards.json");
export const ASSET_ROOT = join(DATA_ROOT, "local-assets");
const SEED_FILE = join(process.cwd(), "seed", "moodboards.json");

export function assertMoodboard(
  value: unknown,
): asserts value is MoodboardInput {
  if (!value || typeof value !== "object")
    throw new Error("Moodboard must be an object");
  const item = value as Record<string, unknown>;
  if (typeof item.name !== "string" || !item.name.trim())
    throw new Error("Name is required");
  if (typeof item.description !== "string")
    throw new Error("Description is required");
  if (
    !Array.isArray(item.tags) ||
    !item.tags.every((tag) => typeof tag === "string")
  )
    throw new Error("Tags must be strings");
  const palette = item.palette as Record<string, unknown> | undefined;
  if (
    !palette ||
    !paletteRoles.every(
      (role) => typeof palette[role] === "string" && isHexColor(palette[role]),
    )
  )
    throw new Error("Palette colors must be six-digit HEX values");
  const typography = item.typography as Record<string, unknown> | undefined;
  if (
    !typography ||
    typeof typography.heading !== "string" ||
    typeof typography.body !== "string"
  )
    throw new Error("Typography is required");
  if (
    !Array.isArray(item.designNotes) ||
    !item.designNotes.every((note) => typeof note === "string")
  )
    throw new Error("Design notes must be strings");
  if (!Array.isArray(item.references))
    throw new Error("References must be an array");
  for (const reference of item.references as Array<Record<string, unknown>>) {
    if (
      !reference ||
      typeof reference.id !== "string" ||
      typeof reference.image !== "string" ||
      typeof reference.title !== "string" ||
      typeof reference.description !== "string"
    )
      throw new Error(
        "Each reference needs an id, image, title and description",
      );
    if (
      reference.sourceUrl &&
      (typeof reference.sourceUrl !== "string" ||
        !/^https?:\/\//.test(reference.sourceUrl))
    )
      throw new Error("Source URLs must use HTTP or HTTPS");
  }
}

async function seeds(): Promise<Moodboard[]> {
  return JSON.parse(await readFile(SEED_FILE, "utf8")) as Moodboard[];
}

export async function ensureStore(): Promise<void> {
  await mkdir(ASSET_ROOT, { recursive: true });
  try {
    await readFile(DATA_FILE);
  } catch {
    await writeFile(DATA_FILE, JSON.stringify(await seeds(), null, 2) + "\n");
  }
}

export async function listMoodboards(): Promise<Moodboard[]> {
  await ensureStore();
  return JSON.parse(await readFile(DATA_FILE, "utf8")) as Moodboard[];
}

async function save(items: Moodboard[]): Promise<void> {
  await ensureStore();
  const temp = `${DATA_FILE}.tmp`;
  await writeFile(temp, JSON.stringify(items, null, 2) + "\n");
  await Bun.write(DATA_FILE, Bun.file(temp));
  await Bun.file(temp).delete();
}

export async function createMoodboard(
  input: MoodboardInput,
): Promise<Moodboard> {
  assertMoodboard(input);
  const items = await listMoodboards();
  const now = new Date().toISOString();
  const board: Moodboard = {
    ...input,
    id: crypto.randomUUID(),
    createdAt: now,
    updatedAt: now,
  };
  items.push(board);
  await save(items);
  return board;
}

export async function updateMoodboard(
  id: string,
  input: MoodboardInput,
): Promise<Moodboard | null> {
  assertMoodboard(input);
  const items = await listMoodboards();
  const index = items.findIndex((item) => item.id === id);
  if (index < 0) return null;
  const board: Moodboard = {
    ...input,
    id,
    createdAt: items[index].createdAt,
    updatedAt: new Date().toISOString(),
  };
  items[index] = board;
  await save(items);
  return board;
}

export async function deleteMoodboard(id: string): Promise<boolean> {
  const items = await listMoodboards();
  const next = items.filter((item) => item.id !== id);
  if (next.length === items.length) return false;
  await save(next);
  return true;
}

export async function replaceMoodboards(input: unknown): Promise<Moodboard[]> {
  if (!Array.isArray(input) || input.length === 0)
    throw new Error("Import must contain at least one moodboard");
  const now = new Date().toISOString();
  const boards = input.map((raw) => {
    assertMoodboard(raw);
    return {
      ...raw,
      id: typeof raw.id === "string" && raw.id ? raw.id : crypto.randomUUID(),
      createdAt:
        typeof (raw as Partial<Moodboard>).createdAt === "string"
          ? (raw as Moodboard).createdAt
          : now,
      updatedAt: now,
    } as Moodboard;
  });
  await save(boards);
  return boards;
}

export async function resetMoodboards(): Promise<Moodboard[]> {
  const items = await seeds();
  await save(items);
  return items;
}

import { mkdir, readFile, writeFile, rename, unlink } from "node:fs/promises";
import { join } from "node:path";
import type { Moodboard, MoodboardInput } from "../shared/types";
import { variationsOf, withVariations } from "../shared/paletteVariations";
import { defaults, importDocument, validateBoard } from "../shared/document";

export const DATA_ROOT = join(process.cwd(), ".brand-lab");
export const DATA_FILE = join(DATA_ROOT, "moodboards.json");
export const ASSET_ROOT = join(DATA_ROOT, "local-assets");
const SEED_FILE = join(process.cwd(), "seed", "moodboards.json");

async function seeds(): Promise<Moodboard[]> {
  return JSON.parse(await readFile(SEED_FILE, "utf8")) as Moodboard[];
}

async function initializeStore(): Promise<void> {
  await mkdir(ASSET_ROOT, { recursive: true });
  try {
    await readFile(DATA_FILE);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    await save(await seeds());
  }
}

let initialization: Promise<void> | undefined;
export function ensureStore() {
  initialization ??= initializeStore().catch((error) => {
    initialization = undefined;
    throw error;
  });
  return initialization;
}

export async function listMoodboards(): Promise<Moodboard[]> {
  await ensureStore();
  const boards = JSON.parse(await readFile(DATA_FILE, "utf8")) as Moodboard[];
  return boards.map((board) =>
    withVariations(
      { ...board, typography: { ...defaults, ...board.typography } },
      variationsOf(board),
    ),
  );
}

async function save(items: Moodboard[]): Promise<void> {
  const temp = `${DATA_FILE}.${crypto.randomUUID()}.tmp`;
  try {
    await writeFile(temp, JSON.stringify(items, null, 2) + "\n", {
      flag: "wx",
    });
    await rename(temp, DATA_FILE);
  } finally {
    await unlink(temp).catch(() => {});
  }
}

let pending: Promise<unknown> = Promise.resolve();
export function transaction<T>(operation: () => Promise<T>): Promise<T> {
  const result = pending.then(operation);
  pending = result.catch(() => {});
  return result;
}
function append(items: Moodboard[], input: MoodboardInput) {
  let id: string;
  do {
    id = crypto.randomUUID();
  } while (items.some((board) => board.id === id));
  const now = new Date().toISOString();
  const board = { ...input, id, createdAt: now, updatedAt: now };
  items.push(board);
  return board;
}
export async function createMoodboard(input: unknown) {
  const board = validateBoard(input);
  return transaction(async () => {
    const items = await listMoodboards();
    const created = append(items, board);
    await save(items);
    return created;
  });
}
export async function updateMoodboard(id: string, input: unknown) {
  const board = validateBoard(input);
  return transaction(async () => {
    const items = await listMoodboards();
    const index = items.findIndex((item) => item.id === id);
    if (index < 0) return null;
    const updated = {
      ...board,
      id,
      createdAt: items[index].createdAt,
      updatedAt: new Date().toISOString(),
    };
    items[index] = updated;
    await save(items);
    return updated;
  });
}
export function deleteMoodboard(id: string) {
  return transaction(async () => {
    const items = await listMoodboards();
    const next = items.filter((item) => item.id !== id);
    if (next.length === items.length) return false;
    await save(next);
    return true;
  });
}
export async function importMoodboards(input: unknown) {
  const boards = importDocument(input);
  return transaction(async () => {
    const items = await listMoodboards();
    const added = boards.map((board) => append(items, board));
    await save(items);
    return added;
  });
}
export function resetMoodboards() {
  return transaction(async () => {
    const items = await listMoodboards();
    for (const board of await seeds()) {
      if (!items.some((item) => item.id === board.id)) items.push(board);
    }
    await save(items);
    return items;
  });
}
export { seeds };

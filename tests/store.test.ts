import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";

const originalCwd = process.cwd();
const testRoot = join("/tmp", `brand-lab-test-${crypto.randomUUID()}`);
let store: typeof import("../server/store");

beforeAll(async () => {
  await mkdir(join(testRoot, "seed"), { recursive: true });
  await writeFile(
    join(testRoot, "seed", "moodboards.json"),
    await readFile(join(originalCwd, "seed", "moodboards.json")),
  );
  process.chdir(testRoot);
  store = await import(`../server/store.ts?test=${crypto.randomUUID()}`);
});
afterAll(async () => {
  process.chdir(originalCwd);
  await rm(testRoot, { recursive: true, force: true });
});

describe("moodboard persistence", () => {
  test("copies seeds into writable local data", async () => {
    const boards = await store.listMoodboards();
    expect(boards).toHaveLength(4);
    expect(await readFile(store.DATA_FILE, "utf8")).toContain("Toybox Energy");
  });
  test("persists create, update and delete", async () => {
    const source = (await store.listMoodboards())[0];
    const created = await store.createMoodboard({
      ...source,
      id: undefined,
      name: "Test board",
    });
    expect(
      (await store.listMoodboards()).some((item) => item.id === created.id),
    ).toBe(true);
    const updated = await store.updateMoodboard(created.id, {
      ...created,
      name: "Updated board",
    });
    expect(updated?.name).toBe("Updated board");
    expect(await store.deleteMoodboard(created.id)).toBe(true);
  });
  test("rejects invalid colors", async () => {
    const source = (await store.listMoodboards())[0];
    expect(
      store.createMoodboard({
        ...source,
        palette: { ...source.palette, accent: "orange" },
      }),
    ).rejects.toThrow("six-digit HEX");
  });
});

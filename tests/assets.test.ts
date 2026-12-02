import { expect, test } from "bun:test";
import { cp, mkdir, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  assetMetadata,
  attachAsset,
  assetUsers,
  detachAsset,
  filterAssets,
} from "../shared/assets";
import { newBoard } from "../shared/document";
import { styleBrief } from "../shared/styleGuide";
const id = "00000000-0000-4000-8000-000000000000.png";

test("asset metadata, filtering, attachment and style brief", () => {
  const asset = {
    id,
    missing: false,
    ...assetMetadata({ title: "Nova", tags: ["space"], category: "mascots" }),
  };
  const board = {
    ...newBoard,
    id: "board",
    name: "Arcade",
    createdAt: "",
    updatedAt: "",
    styleGuide: { prompt: "Bold outline", negative: "No gradients" },
  };
  expect(filterAssets([asset], "SPACE", "mascots")).toEqual([asset]);
  expect(filterAssets([asset], "nova", "logos")).toEqual([]);
  const attached = attachAsset(board, asset);
  expect(attachAsset(attached, asset)).toBe(attached);
  expect(assetUsers([attached], id)).toEqual([attached]);
  expect(detachAsset(attached, id).references).toEqual([]);
  expect(styleBrief(board)).toContain("No gradients");
  expect(() =>
    assetMetadata({ title: "Unsafe", source: "file:///private" }),
  ).toThrow("HTTP");
});

test("local asset API decodes uploads, persists metadata, guards deletion and finds missing files", async () => {
  const directory = await mkdtemp(join(tmpdir(), "brand-lab-assets-"));
  try {
    await mkdir(join(directory, "seed"));
    await cp(
      new URL("../seed/moodboards.json", import.meta.url),
      join(directory, "seed", "moodboards.json"),
    );
    const script = `
      import { createApp } from ${JSON.stringify(new URL("../server/app.ts", import.meta.url).href)};
      import sharp from ${JSON.stringify(import.meta.resolve("sharp"))};
      import { unlink } from "node:fs/promises";
      const app = createApp();
      const request = (path, init) => app.handle(new Request("http://localhost" + path, init));
      const json = (method, value) => ({ method, headers: { "content-type": "application/json" }, body: JSON.stringify(value) });
      const assert = (value, label) => { if (!value) throw Error(label); };
      const image = await sharp({ create: { width: 2, height: 2, channels: 3, background: "#ffffff" } }).png().toBuffer();
      const body = new FormData();
      body.append("file", new File([image], "logo.png", { type: "image/png" }));
      const uploaded = await request("/api/assets", { method: "POST", body });
      assert(uploaded.ok, await uploaded.clone().text());
      const { url } = await uploaded.json();
      const id = url.split("/").at(-1);
      const asset = "/api/assets/" + id;
      assert((await request(asset, json("PUT", {title:"Logo", category:"logos"}))).ok, "save metadata");
      assert((await (await request("/api/assets")).json())[0].title === "Logo", "reload metadata");
      const board = (await (await request("/api/moodboards")).json())[0];
      const path = "/api/moodboards/" + board.id;
      const references = [...board.references, { id:"asset", image:url, title:"Logo", description:"" }];
      assert((await request(path, json("PUT", {...board, references}))).ok, "attach");
      assert((await request(asset, { method:"DELETE" })).status === 409, "in-use safeguard");
      await unlink(".brand-lab" + url);
      assert((await request(url)).status === 404, "missing image");
      assert((await (await request("/api/assets")).json())[0].missing, "missing metadata");
      assert((await request(path, json("PUT", board))).ok, "detach");
      assert((await request(asset, { method:"DELETE" })).ok, "delete detached asset");
    `;
    const process = Bun.spawn([processExec(), "-e", script], {
      cwd: directory,
      stderr: "pipe",
    });
    const error = await new Response(process.stderr).text();
    expect({ code: await process.exited, error }).toEqual({
      code: 0,
      error: "",
    });
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

function processExec() {
  return process.execPath;
}

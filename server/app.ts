import { cors } from "@elysiajs/cors";
import { staticPlugin } from "@elysiajs/static";
import { Elysia, t } from "elysia";
import { lstat } from "node:fs/promises";
import { assetName, imagePath } from "../shared/document";
import { decodeUpload, listAssets, saveAsset, removeAsset } from "./assets";
import { extname, join } from "node:path";
import {
  ASSET_ROOT,
  ensureStore,
  createMoodboard,
  deleteMoodboard,
  listMoodboards,
  importMoodboards,
  seeds,
  resetMoodboards,
  updateMoodboard,
} from "./store";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const extensions = new Set([".png", ".jpg", ".webp"]);

export function createApp(
  options: { production?: boolean; port?: number } = {},
) {
  const port = options.port ?? 3000;
  const origins = new Set([
    `http://127.0.0.1:${port}`,
    `http://localhost:${port}`,
  ]);
  if (!options.production) origins.add("http://127.0.0.1:5173");
  const app = new Elysia({ serve: { maxRequestBodySize: 6 * 1024 * 1024 } })
    .onRequest(({ request, set }) => {
      const origin = request.headers.get("origin");
      const host = new URL(request.url).hostname;
      if (
        !["127.0.0.1", "localhost"].includes(host) ||
        (origin && !origins.has(origin)) ||
        request.headers.get("sec-fetch-site") === "cross-site"
      ) {
        set.status = 403;
        return { error: "Only trusted local requests are allowed" };
      }
    })
    .use(cors({ origin: [...origins], credentials: false }));
  app
    .get("/api/health", () => ({ ok: true }))
    .get("/api/moodboards", () => listMoodboards())
    .get("/api/examples", () => seeds())
    .post(
      "/api/moodboards",
      ({ body, set }) =>
        createMoodboard(body).catch((error: Error) => {
          set.status = 400;
          return { error: error.message };
        }),
      { body: t.Unknown() },
    )
    .put(
      "/api/moodboards/:id",
      async ({ params, body, set }) => {
        let result;
        try {
          result = await updateMoodboard(params.id, body);
        } catch (error) {
          set.status = 400;
          return { error: (error as Error).message };
        }
        if (!result) set.status = 404;
        return result ?? { error: "Moodboard not found" };
      },
      { body: t.Unknown(), params: t.Object({ id: t.String() }) },
    )
    .delete("/api/moodboards/:id", async ({ params, set }) => {
      const removed = await deleteMoodboard(params.id);
      if (!removed) set.status = 404;
      return { removed };
    })
    .post("/api/moodboards/reset", () => resetMoodboards())
    .post(
      "/api/import",
      ({ body, set }) =>
        importMoodboards(body).catch((error: Error) => {
          set.status = 400;
          return { error: error.message };
        }),
      { body: t.Unknown() },
    )
    .get("/api/export", async () => {
      const boards = (await listMoodboards()).map((board) => ({
        ...board,
        references: board.references.map((ref) => ({
          ...ref,
          image: imagePath(ref.image) ? ref.image : "",
        })),
      }));
      return new Response(JSON.stringify(boards, null, 2), {
        headers: {
          "content-type": "application/json",
          "content-disposition": 'attachment; filename="brand-lab-export.json"',
        },
      });
    })
    .get("/api/assets", () => listAssets())
    .put(
      "/api/assets/:id",
      async ({ params, body, set }) => {
        try {
          return await saveAsset(params.id, body);
        } catch (error) {
          set.status = 400;
          return { error: (error as Error).message };
        }
      },
      { body: t.Unknown() },
    )
    .delete("/api/assets/:id", async ({ params, set }) => {
      try {
        return await removeAsset(params.id);
      } catch (error) {
        set.status = 409;
        return { error: (error as Error).message };
      }
    })
    .post(
      "/api/assets",
      async ({ body, set }) => {
        const file = body.file;
        if (!(file instanceof File)) {
          set.status = 400;
          return { error: "Choose an image file" };
        }
        if (file.size === 0 || file.size > MAX_IMAGE_BYTES) {
          set.status = 400;
          return { error: "Images must be between 1 byte and 5 MB" };
        }
        let detected;
        try {
          detected = await decodeUpload(file);
        } catch (error) {
          set.status = 400;
          return { error: (error as Error).message };
        }
        const name = `${crypto.randomUUID()}.${detected.ext}`;
        await ensureStore();
        await Bun.write(join(ASSET_ROOT, name), detected.bytes);
        await saveAsset(name, {
          title: file.name.slice(0, 180) || name,
          category: "references",
        });
        return {
          url: `/local-assets/${name}`,
          originalName: file.name
            .replace(/[^a-zA-Z0-9._ -]/g, "")
            .slice(0, 120),
          mime: detected.mime,
          size: file.size,
        };
      },
      { body: t.Object({ file: t.File() }) },
    )
    .get("/local-assets/:name", async ({ params, set }) => {
      if (!assetName.test(params.name)) {
        set.status = 404;
        return "Not found";
      }
      const path = join(ASSET_ROOT, params.name);
      const stat = await lstat(path).catch(() => null);
      const file = Bun.file(path);
      if (
        !stat?.isFile() ||
        !stat.size ||
        !extensions.has(extname(params.name))
      ) {
        set.status = 404;
        return "Not found";
      }
      set.headers["x-content-type-options"] = "nosniff";
      set.headers["cache-control"] = "private, max-age=3600";
      return file;
    });
  if (options.production)
    app
      .use(staticPlugin({ assets: "dist", prefix: "/" }))
      .get("/*", () => Bun.file("dist/index.html"));
  return app;
}

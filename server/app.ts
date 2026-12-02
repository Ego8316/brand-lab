import { cors } from "@elysiajs/cors";
import { staticPlugin } from "@elysiajs/static";
import { Elysia, t } from "elysia";
import { extname, join } from "node:path";
import {
  ASSET_ROOT,
  createMoodboard,
  deleteMoodboard,
  listMoodboards,
  replaceMoodboards,
  resetMoodboards,
  updateMoodboard,
} from "./store";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const types = [
  {
    mime: "image/png",
    ext: ".png",
    matches: (b: Uint8Array) =>
      b[0] === 0x89 &&
      b[1] === 0x50 &&
      b[2] === 0x4e &&
      b[3] === 0x47 &&
      b[4] === 0x0d &&
      b[5] === 0x0a &&
      b[6] === 0x1a &&
      b[7] === 0x0a,
  },
  {
    mime: "image/jpeg",
    ext: ".jpg",
    matches: (b: Uint8Array) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  },
  {
    mime: "image/webp",
    ext: ".webp",
    matches: (b: Uint8Array) =>
      new TextDecoder().decode(b.slice(0, 4)) === "RIFF" &&
      new TextDecoder().decode(b.slice(8, 12)) === "WEBP",
  },
];

const inputSchema = t.Object({
  id: t.Optional(t.String()),
  createdAt: t.Optional(t.String()),
  updatedAt: t.Optional(t.String()),
  name: t.String({ minLength: 1, maxLength: 120 }),
  description: t.String({ maxLength: 2000 }),
  tags: t.Array(t.String({ maxLength: 40 }), { maxItems: 20 }),
  palette: t.Object({
    text: t.String(),
    background: t.String(),
    primary: t.String(),
    secondary: t.String(),
    accent: t.String(),
  }),
  typography: t.Object({ heading: t.String(), body: t.String() }),
  designNotes: t.Array(t.String({ maxLength: 500 }), { maxItems: 30 }),
  references: t.Array(
    t.Object({
      id: t.String(),
      image: t.String(),
      title: t.String(),
      sourceUrl: t.Optional(t.String()),
      attribution: t.Optional(t.String()),
      description: t.String(),
    }),
    { maxItems: 100 },
  ),
});

export function createApp(options: { production?: boolean } = {}) {
  const app = new Elysia().use(
    cors({ origin: /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/ }),
  );
  app
    .get("/api/health", () => ({ ok: true }))
    .get("/api/moodboards", () => listMoodboards())
    .post(
      "/api/moodboards",
      ({ body, set }) =>
        createMoodboard(body).catch((error: Error) => {
          set.status = 400;
          return { error: error.message };
        }),
      { body: inputSchema },
    )
    .put(
      "/api/moodboards/:id",
      async ({ params, body, set }) => {
        const result = await updateMoodboard(params.id, body);
        if (!result) set.status = 404;
        return result ?? { error: "Moodboard not found" };
      },
      { body: inputSchema, params: t.Object({ id: t.String() }) },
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
        replaceMoodboards(body).catch((error: Error) => {
          set.status = 400;
          return { error: error.message };
        }),
      { body: t.Array(inputSchema) },
    )
    .get("/api/export", async ({ set }) => {
      set.headers["content-disposition"] =
        'attachment; filename="brand-lab-export.json"';
      return new Response(JSON.stringify(await listMoodboards(), null, 2), {
        headers: { "content-type": "application/json" },
      });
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
        const bytes = new Uint8Array(await file.arrayBuffer());
        const detected = types.find((type) => type.matches(bytes));
        if (!detected || file.type !== detected.mime) {
          set.status = 400;
          return { error: "Only valid PNG, JPEG and WebP images are accepted" };
        }
        const name = `${crypto.randomUUID()}${detected.ext}`;
        await Bun.write(join(ASSET_ROOT, name), bytes);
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
    .get("/local-assets/:name", ({ params, set }) => {
      if (!/^[0-9a-f-]{36}\.(png|jpg|webp)$/.test(params.name)) {
        set.status = 404;
        return "Not found";
      }
      const file = Bun.file(join(ASSET_ROOT, params.name));
      if (
        !file.size ||
        !types.some((type) => type.ext === extname(params.name))
      ) {
        set.status = 404;
        return "Not found";
      }
      set.headers["cache-control"] = "private, max-age=3600";
      return file;
    });
  if (options.production)
    app
      .use(staticPlugin({ assets: "dist", prefix: "/" }))
      .get("/*", () => Bun.file("dist/index.html"));
  return app;
}

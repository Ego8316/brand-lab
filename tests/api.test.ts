import { describe, expect, test } from "bun:test";
import { createApp } from "../server/app";

describe("moodboard API", () => {
  const app = createApp();

  test("reports health and returns bundled moodboards", async () => {
    const health = await app.handle(new Request("http://localhost/api/health"));
    expect(health.status).toBe(200);
    expect(await health.json()).toEqual({ ok: true });

    const response = await app.handle(
      new Request("http://localhost/api/examples"),
    );
    const boards = (await response.json()) as Array<{ name: string }>;
    expect(response.status).toBe(200);
    expect(boards).toHaveLength(4);
    expect(boards.map((board) => board.name)).toContain("Toybox Energy");
  });

  test("rejects requests from an untrusted browser origin", async () => {
    const result = await app.handle(
      new Request("http://127.0.0.1/api/moodboards/reset", {
        method: "POST",
        headers: { origin: "https://example.com" },
      }),
    );
    expect(result.status).toBe(403);
  });

  test("returns a missing local image as 404", async () => {
    const result = await app.handle(
      new Request(
        "http://localhost/local-assets/00000000-0000-0000-0000-000000000000.png",
      ),
    );
    expect(result.status).toBe(404);
  });

  test("rejects an invalid uploaded file", async () => {
    const data = new FormData();
    data.append(
      "file",
      new File(["not an image"], "trick.png", { type: "image/png" }),
    );
    const response = await app.handle(
      new Request("http://localhost/api/assets", {
        method: "POST",
        body: data,
      }),
    );
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      error:
        "Only valid single-frame PNG, JPEG and WebP images up to 6,000 pixels per side and 20 megapixels are accepted",
    });
  });
});

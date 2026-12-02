import { createApp } from "./app";
import { ensureStore } from "./store";

await ensureStore();
const port = Number(process.env.PORT ?? 3000);
const production = process.env.NODE_ENV === "production";
createApp({ production, port }).listen({
  port,
  hostname: "127.0.0.1",
});
console.log(
  production
    ? `Brand Lab: http://127.0.0.1:${port}`
    : `Brand Lab API: http://127.0.0.1:${port} · Open the app at http://127.0.0.1:5173`,
);

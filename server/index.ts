import { createApp } from "./app";
import { ensureStore } from "./store";

await ensureStore();
const port = Number(process.env.PORT ?? 3000);
createApp({ production: process.env.NODE_ENV === "production", port }).listen({
  port,
  hostname: "127.0.0.1",
});
console.log(`Brand Lab server listening at http://127.0.0.1:${port}`);

import { createApp } from "./app";
import { ensureStore } from "./store";

await ensureStore();
const port = Number(process.env.PORT ?? 3000);
createApp({ production: process.env.NODE_ENV === "production" }).listen(port);
console.log(`Brand Lab server listening at http://localhost:${port}`);

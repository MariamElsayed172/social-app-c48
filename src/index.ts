import { bootstrap } from "./app.controller.js";

bootstrap().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});

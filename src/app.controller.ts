import express from "express";
import { env } from "./config/env.js";
import { connectDB } from "./DB/connection.js";
import postRouter from "./modules/post/post.controller.js";
import userRouter from "./modules/user/user.controller.js";
import { globalErrorHandler } from "./middleware/error.middleware.js";

export const bootstrap = async (): Promise<void> => {
  const app = express();

  app.use(express.json());

  app.get("/health", (_req, res) => {
    res.json({ status: "ok" });
  });
  app.use("/users", userRouter);
  app.use("/posts", postRouter);

  app.use(globalErrorHandler)

  await connectDB();
  app.listen(env.PORT, () => {
    console.log(`Server running on http://localhost:${env.PORT}`);
  });
};

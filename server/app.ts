import cors from "cors";
import express from "express";

import { createChatRouter } from "./routes/chatV2.js";
import { createProjectRouter } from "./routes/project.js";
import type { LLMProvider } from "./types.js";
import { chatRateLimiter } from "./middleware/rateLimit.js";
import type { ProjectStore } from "./services/projectStore.js";

interface CreateAppOptions {
  provider: LLMProvider;
  model: string;
  clientOrigin: string;
  projectStore: ProjectStore;
}

export function createApp(options: CreateAppOptions): express.Express {
  const app = express();
  app.disable("x-powered-by");

  app.use(
    cors({
      origin: options.clientOrigin
    })
  );

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true });
  });

  app.use(
    "/api/chat",
    express.json({ limit: "100kb" }),
    chatRateLimiter,
    createChatRouter({ provider: options.provider, model: options.model })
  );
  app.use("/api/project", createProjectRouter({ store: options.projectStore }));

  app.use((error: unknown, _req: express.Request, res: express.Response, next: express.NextFunction) => {
    void next;
    if (typeof error === "object" && error !== null && "type" in error && error.type === "entity.too.large") {
      return res.status(413).json({ error: "Request payload too large" });
    }
    if (typeof error === "object" && error !== null && "code" in error && error.code === "LIMIT_FILE_SIZE") {
      return res.status(413).json({ error: "Uploaded file exceeded size limit" });
    }

    if (error instanceof SyntaxError) {
      return res.status(400).json({ error: "Invalid JSON payload" });
    }

    return res.status(500).json({ error: "Unexpected server error" });
  });

  return app;
}

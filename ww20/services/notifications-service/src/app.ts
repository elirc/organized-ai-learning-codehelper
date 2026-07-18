/**
 * What this file does:
 * Builds the notifications-service Fastify app and registers read-side routes.
 * What calls it:
 * `services/notifications-service/src/server.ts`.
 * What it calls:
 * `services/notifications-service/src/routes/notifications.ts` and the shared logger.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Treating the consumer path as the only interface and forgetting operators also need read APIs.
 */
import Fastify from "fastify";

import { buildLogger } from "@platform/core";

import { registerNotificationRoutes } from "./routes/notifications.js";

export const buildNotificationsServiceApp = () => {
  const app = Fastify({ loggerInstance: buildLogger("notifications-service") });

  app.get("/health", async () => ({ status: "ok" }));
  registerNotificationRoutes(app);

  return app;
};

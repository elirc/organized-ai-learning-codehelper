/**
 * What this file does:
 * Builds the users-service Fastify app and registers the membership routes.
 * What calls it:
 * `services/users-service/src/server.ts`.
 * What it calls:
 * `services/users-service/src/routes/memberships.ts` and the shared logger.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Putting repository construction in every handler instead of wiring dependencies once.
 */
import Fastify from "fastify";

import { buildLogger } from "@platform/core";

import { registerMembershipRoutes } from "./routes/memberships.js";

export const buildUsersServiceApp = () => {
  const app = Fastify({ loggerInstance: buildLogger("users-service") });

  app.get("/health", async () => ({ status: "ok" }));
  registerMembershipRoutes(app);

  return app;
};

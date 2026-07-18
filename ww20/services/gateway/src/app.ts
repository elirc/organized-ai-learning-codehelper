/**
 * What this file does:
 * Composes the gateway HTTP server and registers the edge routes that the web app uses.
 * What calls it:
 * `services/gateway/src/server.ts`.
 * What it calls:
 * Route registration modules in `services/gateway/src/routes/*` and the shared logger.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Cramming business rules into this bootstrap file instead of keeping it composition-only.
 */
import Fastify from "fastify";

import { buildLogger } from "@platform/core";

import { registerAuthRoutes } from "./routes/auth.js";
import { registerInvoiceRoutes } from "./routes/invoices.js";
import { registerMembershipRoutes } from "./routes/memberships.js";
import { registerNotificationRoutes } from "./routes/notifications.js";

export const buildGatewayApp = () => {
  const app = Fastify({ loggerInstance: buildLogger("gateway") });

  app.get("/health", async () => ({ status: "ok" }));

  registerAuthRoutes(app);
  registerMembershipRoutes(app);
  registerInvoiceRoutes(app);
  registerNotificationRoutes(app);

  return app;
};

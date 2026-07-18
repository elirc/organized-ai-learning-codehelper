/**
 * What this file does:
 * Builds the billing-service Fastify app and registers invoice routes.
 * What calls it:
 * `services/billing-service/src/server.ts`.
 * What it calls:
 * `services/billing-service/src/routes/invoices.ts` and the shared logger.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Blending HTTP bootstrap and billing rules into the same file, making the service harder to extend.
 */
import Fastify from "fastify";

import { buildLogger } from "@platform/core";

import { registerInvoiceRoutes } from "./routes/invoices.js";

export const buildBillingServiceApp = () => {
  const app = Fastify({ loggerInstance: buildLogger("billing-service") });

  app.get("/health", async () => ({ status: "ok" }));
  registerInvoiceRoutes(app);

  return app;
};

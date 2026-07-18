/**
 * What this file does:
 * Builds request-scoped tracing metadata so synchronous HTTP calls and async events share correlation IDs.
 * What calls it:
 * `packages/platform/src/http/with-auth.ts` and route handlers in each service.
 * What it calls:
 * No local code; it generates standardized per-request metadata.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Generating a new correlation ID for every hop instead of preserving the inbound one.
 */
import { randomUUID } from "node:crypto";

import type { FastifyRequest } from "fastify";

export const buildRequestTrace = (request: FastifyRequest) => ({
  traceId: request.headers["x-trace-id"]?.toString() ?? randomUUID(),
  correlationId: request.headers["x-correlation-id"]?.toString() ?? randomUUID()
});

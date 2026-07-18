/**
 * What this file does:
 * Holds the trace header names so HTTP clients and event publishers propagate the same context.
 * What calls it:
 * `services/gateway/src/clients/service-client.ts` and any future Kafka consumer or producer adapter.
 * What it calls:
 * No local code.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Letting each service invent its own header names, breaking cross-service tracing.
 */
export const traceHeaders = {
  traceId: "x-trace-id",
  correlationId: "x-correlation-id"
} as const;

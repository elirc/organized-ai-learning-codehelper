/**
 * What this file does:
 * Provides a small typed HTTP client for forwarding authenticated requests from the gateway to domain services.
 * What calls it:
 * `services/gateway/src/routes/memberships.ts`, `services/gateway/src/routes/invoices.ts`,
 * and `services/gateway/src/routes/notifications.ts`.
 * What it calls:
 * `packages/platform/src/observability/trace.ts`.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Forgetting to forward tenant and trace context, which makes downstream auth and observability incomplete.
 */
import { traceHeaders } from "@platform/core";

type ServiceClientOptions = {
  baseUrl: string;
};

export class ServiceClient {
  constructor(private readonly options: ServiceClientOptions) {}

  async request<TResponse>(
    path: string,
    init: RequestInit & {
      accessToken: string;
      traceId: string;
      correlationId: string;
    }
  ): Promise<TResponse> {
    const response = await fetch(new URL(path, this.options.baseUrl), {
      ...init,
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${init.accessToken}`,
        [traceHeaders.traceId]: init.traceId,
        [traceHeaders.correlationId]: init.correlationId,
        ...(init.headers ?? {})
      }
    });

    const body = await response.json();

    if (!response.ok) {
      // ⚠️ SENIOR NOTE: Gateways should normalize upstream failures; otherwise each service leaks its own error contract into the UI.
      throw new Error(body.error ?? "UPSTREAM_ERROR");
    }

    return body as TResponse;
  }
}

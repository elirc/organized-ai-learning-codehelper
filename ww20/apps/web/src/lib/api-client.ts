/**
 * What this file does:
 * Wraps browser calls to the gateway so UI code stays focused on user intent instead of fetch details.
 * What calls it:
 * `apps/web/src/hooks/use-platform-api.ts`.
 * What it calls:
 * The gateway routes in `services/gateway/src/routes/*`.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Duplicating fetch code in every component until auth headers and error handling drift apart.
 */
const gatewayUrl = process.env.NEXT_PUBLIC_GATEWAY_URL ?? "http://localhost:4000";

export type SessionDraft = {
  userId: string;
  email: string;
  tenantId: string;
  role:
    | "platform_admin"
    | "tenant_admin"
    | "billing_manager"
    | "support_agent"
    | "tenant_member";
};

export class ApiClient {
  constructor(private readonly accessToken?: string) {}

  async devLogin(session: SessionDraft) {
    return this.request("/api/auth/dev-login", {
      method: "POST",
      body: JSON.stringify(session)
    });
  }

  async getMemberships() {
    return this.request("/api/tenant/memberships", { method: "GET" });
  }

  async inviteMember(input: { email: string; role: SessionDraft["role"] }) {
    return this.request("/api/tenant/memberships/invite", {
      method: "POST",
      body: JSON.stringify(input)
    });
  }

  async getInvoices() {
    return this.request("/api/tenant/invoices", { method: "GET" });
  }

  async createInvoice(input: {
    externalReference: string;
    amountCents: number;
    currency: string;
  }) {
    return this.request("/api/tenant/invoices", {
      method: "POST",
      body: JSON.stringify(input)
    });
  }

  async updateInvoiceStatus(invoiceId: string, nextStatus: "paid" | "failed" | "void") {
    return this.request(`/api/tenant/invoices/${invoiceId}/status`, {
      method: "POST",
      body: JSON.stringify({ nextStatus })
    });
  }

  async getNotifications() {
    return this.request("/api/tenant/notifications", { method: "GET" });
  }

  async getDeadLetters() {
    return this.request("/api/platform/dead-letters", { method: "GET" });
  }

  private async request(path: string, init: RequestInit) {
    const response = await fetch(new URL(path, gatewayUrl), {
      ...init,
      headers: {
        "content-type": "application/json",
        ...(this.accessToken
          ? { authorization: `Bearer ${this.accessToken}` }
          : {}),
        ...(init.headers ?? {})
      }
    });

    const body = await response.json();

    if (!response.ok) {
      throw new Error(body.error ?? "REQUEST_FAILED");
    }

    return body;
  }
}

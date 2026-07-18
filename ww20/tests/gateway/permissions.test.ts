import { afterAll, describe, expect, test } from "vitest";

import { signSession } from "../../packages/platform/src/auth/session.js";
import { buildGatewayApp } from "../../services/gateway/src/app.js";

const app = buildGatewayApp();

afterAll(async () => {
  await app.close();
});

describe("gateway permissions", () => {
  test("tenant_member cannot update invoice status through the protected gateway route", async () => {
    // This test matters because edge permission failures must happen before any downstream service call; otherwise a weak role can still trigger side effects.
    const accessToken = signSession(
      {
        userId: "86d97e3d-ffde-4e47-b695-c1d22553d674",
        email: "member@example.com",
        tenantId: "8c7bf912-6623-450f-bb43-b3f935b6b66f",
        role: "tenant_member"
      },
      "dev-only-secret"
    );

    const response = await app.inject({
      method: "POST",
      url: "/api/tenant/invoices/9eb10f27-647f-4f4d-bf02-270e9db3ae5f/status",
      headers: {
        authorization: `Bearer ${accessToken}`
      },
      payload: {
        nextStatus: "paid"
      }
    });

    expect(response.statusCode).toBe(403);
    expect(response.json()).toEqual({
      error: "FORBIDDEN",
      permission: "updateInvoiceStatus"
    });
  });
});

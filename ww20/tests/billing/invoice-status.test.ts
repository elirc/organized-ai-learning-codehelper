import { describe, expect, test, vi } from "vitest";

import { createInvoiceService } from "../../services/billing-service/src/services/invoice-service.js";

describe("invoice lifecycle", () => {
  test("invoice service rejects an invalid paid -> failed transition", async () => {
    // This test matters because status machines often regress into generic updates, and that kind of bug silently corrupts financial workflows.
    const repository = {
      listInvoicesByTenant: vi.fn(),
      createInvoice: vi.fn(),
      findTenantInvoiceOrThrow: vi.fn().mockResolvedValue({
        id: "c087a1c6-7300-4e4a-9702-f8f4dbd0d39d",
        tenantId: "76ee8424-2b15-48eb-a36f-7633755733f1",
        status: "paid"
      }),
      updateInvoiceStatus: vi.fn()
    };

    const publisher = {
      publish: vi.fn()
    };

    const service = createInvoiceService(repository as never, publisher);

    await expect(
      service.updateInvoiceStatus(
        {
          session: {
            userId: "bcc36af9-f2d1-44f0-85d7-26ea90bd2272",
            email: "billing@example.com",
            tenantId: "76ee8424-2b15-48eb-a36f-7633755733f1",
            role: "billing_manager"
          },
          traceId: "trace-1",
          correlationId: "corr-1"
        },
        "c087a1c6-7300-4e4a-9702-f8f4dbd0d39d",
        { nextStatus: "failed" }
      )
    ).rejects.toThrow("INVALID_STATUS_TRANSITION");

    expect(repository.updateInvoiceStatus).not.toHaveBeenCalled();
  });
});

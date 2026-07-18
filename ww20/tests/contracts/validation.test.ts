import { describe, expect, test } from "vitest";

import { createInvoiceInputSchema } from "../../packages/contracts/src/schemas/common.js";

describe("validation boundary", () => {
  test("createInvoiceInputSchema rejects a malformed invoice command", () => {
    // This test matters because malformed commands should die at the contract boundary instead of reaching billing logic with partial or unsafe data.
    const result = createInvoiceInputSchema.safeParse({
      externalReference: "",
      amountCents: -10,
      currency: "US"
    });

    expect(result.success).toBe(false);
  });
});

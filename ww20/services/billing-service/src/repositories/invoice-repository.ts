/**
 * What this file does:
 * Owns invoice persistence and enforces tenant-scoped reads and writes for billing data.
 * What calls it:
 * `services/billing-service/src/services/invoice-service.ts`.
 * What it calls:
 * `services/billing-service/src/lib/db.ts`.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Fetching an invoice by ID before checking tenant ownership, which becomes a cross-tenant data leak.
 */
import type { PrismaClient } from "@prisma/client";

type OutboxRecord = {
  topic: string;
  eventName: string;
  schemaVersion: number;
  payload: Record<string, unknown>;
  metadata: Record<string, unknown>;
};

type CreateInvoiceRecord = {
  invoiceId: string;
  tenantId: string;
  externalReference: string;
  amountCents: number;
  currency: string;
  issuedByUserId: string;
  outboxEvent: OutboxRecord;
};

export type InvoiceRepository = ReturnType<typeof createInvoiceRepository>;

export const createInvoiceRepository = (db: PrismaClient) => ({
  async listInvoicesByTenant(tenantId: string) {
    return db.invoice.findMany({
      where: {
        tenantId
      },
      orderBy: {
        createdAt: "desc"
      }
    });
  },

  async createInvoice(record: CreateInvoiceRecord) {
    return db.$transaction(async (tx) => {
      const invoice = await tx.invoice.create({
        data: {
          id: record.invoiceId,
          tenantId: record.tenantId,
          externalReference: record.externalReference,
          amountCents: record.amountCents,
          currency: record.currency,
          status: "issued",
          issuedByUserId: record.issuedByUserId
        }
      });

      await tx.outboxEvent.create({
        data: {
          tenantId: record.tenantId,
          topic: record.outboxEvent.topic,
          eventName: record.outboxEvent.eventName,
          schemaVersion: record.outboxEvent.schemaVersion,
          payload: record.outboxEvent.payload,
          metadata: record.outboxEvent.metadata
        }
      });

      return invoice;
    });
  },

  async findTenantInvoiceOrThrow(tenantId: string, invoiceId: string) {
    const invoice = await db.invoice.findFirst({
      where: {
        id: invoiceId,
        tenantId
      }
    });

    if (!invoice) {
      // ⚠️ SENIOR NOTE: A tenant-scoped not-found is safer than a global existence check because it does not confirm another tenant's invoice exists.
      throw new Error("INVOICE_NOT_FOUND");
    }

    return invoice;
  },

  async updateInvoiceStatus(
    tenantId: string,
    invoiceId: string,
    nextStatus: string,
    outboxEvent: OutboxRecord
  ) {
    return db.$transaction(async (tx) => {
      // Tenant scoping is repeated inside the update boundary because the transaction must re-check ownership, not trust an earlier read.
      const invoice = await tx.invoice.updateMany({
        where: {
          id: invoiceId,
          tenantId
        },
        data: {
          status: nextStatus
        }
      });

      if (invoice.count !== 1) {
        throw new Error("INVOICE_NOT_FOUND");
      }

      await tx.outboxEvent.create({
        data: {
          tenantId,
          topic: outboxEvent.topic,
          eventName: outboxEvent.eventName,
          schemaVersion: outboxEvent.schemaVersion,
          payload: outboxEvent.payload,
          metadata: outboxEvent.metadata
        }
      });

      return tx.invoice.findFirstOrThrow({
        where: {
          id: invoiceId,
          tenantId
        }
      });
    });
  }
});

import {
  invoiceIssuedEventV1Schema,
  invoiceStatusChangedEventV1Schema
} from "./billing-events.js";

export const billingEvents = [
  {
    eventName: "billing.invoice.issued",
    schemaVersion: 1,
    schema: invoiceIssuedEventV1Schema
  },
  {
    eventName: "billing.invoice.status_changed",
    schemaVersion: 1,
    schema: invoiceStatusChangedEventV1Schema
  }
];

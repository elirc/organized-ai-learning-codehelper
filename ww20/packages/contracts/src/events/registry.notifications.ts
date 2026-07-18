import { notificationQueuedEventV1Schema } from "./notification-events.js";

export const notificationEvents = [
  {
    eventName: "notifications.delivery.queued",
    schemaVersion: 1,
    schema: notificationQueuedEventV1Schema
  }
];

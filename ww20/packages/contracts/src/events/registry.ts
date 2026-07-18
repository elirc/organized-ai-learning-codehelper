import { billingEvents } from "./registry.billing.js";
import { notificationEvents } from "./registry.notifications.js";
import { userEvents } from "./registry.users.js";

export const eventRegistry = [...userEvents, ...billingEvents, ...notificationEvents];

export const eventRegistryKey = (eventName: string, schemaVersion: number) =>
  `${eventName}.v${schemaVersion}`;

export const eventRegistryMap = new Map(
  eventRegistry.map((eventDef) => [
    eventRegistryKey(eventDef.eventName, eventDef.schemaVersion),
    eventDef
  ])
);

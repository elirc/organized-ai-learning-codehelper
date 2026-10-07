# Domain Model

```mermaid
erDiagram
  Membership {
    string id
    string tenantId
    string userId
    string email
    string role
    string status
    string invitedByUserId
  }

  Invoice {
    string id
    string tenantId
    string externalReference
    int amountCents
    string currency
    string status
    string issuedByUserId
  }

  NotificationDelivery {
    string id
    string tenantId
    string sourceEventId
    string template
    string recipient
    string channel
    string status
  }

  EventInbox {
    string id
    string tenantId
    string sourceEvent
    string eventName
  }

  DeadLetterEvent {
    string id
    string tenantId
    string eventName
    string errorMessage
    int attempts
  }

  OutboxEvent {
    string id
    string tenantId
    string topic
    string eventName
    int schemaVersion
    string status
  }

  Membership ||--o{ OutboxEvent : emits
  Invoice ||--o{ OutboxEvent : emits
  NotificationDelivery ||--|| EventInbox : deduped_by
  EventInbox ||--o{ DeadLetterEvent : on_failure
```

The relationship lines are conceptual. None of the three `schema.prisma` files declares a Prisma relation between these models, and `DeadLetterEvent` rows are written by the consumer wrapper, not linked to `EventInbox`. Each `OutboxEvent` has `status` (default `"pending"`) and `publishedAt` columns (`services/billing-service/prisma/schema.prisma:44-47`), but no code ever updates them - there is no outbox relay; see exercise 5 in `docs/learning/guided-reading-path.md`.

Entities and owning code:

- `Membership`
  Schema/model: [services/users-service/prisma/schema.prisma](../../services/users-service/prisma/schema.prisma)
  Primary service logic: [services/users-service/src/services/user-service.ts](../../services/users-service/src/services/user-service.ts) via `createUserService().inviteMember()`
- `OutboxEvent` in users service
  Schema/model: [services/users-service/prisma/schema.prisma](../../services/users-service/prisma/schema.prisma)
  Primary service logic: [services/users-service/src/repositories/user-repository.ts](../../services/users-service/src/repositories/user-repository.ts) via `inviteMembership()`
- `Invoice`
  Schema/model: [services/billing-service/prisma/schema.prisma](../../services/billing-service/prisma/schema.prisma)
  Primary service logic: [services/billing-service/src/services/invoice-service.ts](../../services/billing-service/src/services/invoice-service.ts) via `createInvoice()` and `updateInvoiceStatus()`
- `OutboxEvent` in billing service
  Schema/model: [services/billing-service/prisma/schema.prisma](../../services/billing-service/prisma/schema.prisma)
  Primary service logic: [services/billing-service/src/repositories/invoice-repository.ts](../../services/billing-service/src/repositories/invoice-repository.ts) via `createInvoice()` and `updateInvoiceStatus()`
- `NotificationDelivery`
  Schema/model: [services/notifications-service/prisma/schema.prisma](../../services/notifications-service/prisma/schema.prisma)
  Primary service logic: [services/notifications-service/src/services/notification-service.ts](../../services/notifications-service/src/services/notification-service.ts) via `handleUserInvited()`, `handleInvoiceIssued()`, and `handleInvoiceStatusChanged()`
- `EventInbox`
  Schema/model: [services/notifications-service/prisma/schema.prisma](../../services/notifications-service/prisma/schema.prisma)
  Primary service logic: [services/notifications-service/src/repositories/notification-repository.ts](../../services/notifications-service/src/repositories/notification-repository.ts) via `hasProcessedEvent()` and `recordNotification()`
- `DeadLetterEvent`
  Schema/model: [services/notifications-service/prisma/schema.prisma](../../services/notifications-service/prisma/schema.prisma)
  Primary service logic: [services/notifications-service/src/repositories/notification-repository.ts](../../services/notifications-service/src/repositories/notification-repository.ts) via `writeDeadLetter()`

Tenant modeling note:

- Tenant identity is carried in the authenticated session shape in [packages/platform/src/auth/types.ts](../../packages/platform/src/auth/types.ts).
- Each service persists only the tenant-owned data it needs. There is no shared global `Tenant` table in code, which keeps service ownership clearer for this project.

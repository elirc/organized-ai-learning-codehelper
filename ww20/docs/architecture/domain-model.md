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

Entities and owning code:

- `Membership`
  Schema/model: [services/users-service/prisma/schema.prisma](/c:/Users/Owner/Desktop/ww20/services/users-service/prisma/schema.prisma)
  Primary service logic: [services/users-service/src/services/user-service.ts](/c:/Users/Owner/Desktop/ww20/services/users-service/src/services/user-service.ts) via `createUserService().inviteMember()`
- `OutboxEvent` in users service
  Schema/model: [services/users-service/prisma/schema.prisma](/c:/Users/Owner/Desktop/ww20/services/users-service/prisma/schema.prisma)
  Primary service logic: [services/users-service/src/repositories/user-repository.ts](/c:/Users/Owner/Desktop/ww20/services/users-service/src/repositories/user-repository.ts) via `inviteMembership()`
- `Invoice`
  Schema/model: [services/billing-service/prisma/schema.prisma](/c:/Users/Owner/Desktop/ww20/services/billing-service/prisma/schema.prisma)
  Primary service logic: [services/billing-service/src/services/invoice-service.ts](/c:/Users/Owner/Desktop/ww20/services/billing-service/src/services/invoice-service.ts) via `createInvoice()` and `updateInvoiceStatus()`
- `OutboxEvent` in billing service
  Schema/model: [services/billing-service/prisma/schema.prisma](/c:/Users/Owner/Desktop/ww20/services/billing-service/prisma/schema.prisma)
  Primary service logic: [services/billing-service/src/repositories/invoice-repository.ts](/c:/Users/Owner/Desktop/ww20/services/billing-service/src/repositories/invoice-repository.ts) via `createInvoice()` and `updateInvoiceStatus()`
- `NotificationDelivery`
  Schema/model: [services/notifications-service/prisma/schema.prisma](/c:/Users/Owner/Desktop/ww20/services/notifications-service/prisma/schema.prisma)
  Primary service logic: [services/notifications-service/src/services/notification-service.ts](/c:/Users/Owner/Desktop/ww20/services/notifications-service/src/services/notification-service.ts) via `handleUserInvited()`, `handleInvoiceIssued()`, and `handleInvoiceStatusChanged()`
- `EventInbox`
  Schema/model: [services/notifications-service/prisma/schema.prisma](/c:/Users/Owner/Desktop/ww20/services/notifications-service/prisma/schema.prisma)
  Primary service logic: [services/notifications-service/src/repositories/notification-repository.ts](/c:/Users/Owner/Desktop/ww20/services/notifications-service/src/repositories/notification-repository.ts) via `hasProcessedEvent()` and `recordNotification()`
- `DeadLetterEvent`
  Schema/model: [services/notifications-service/prisma/schema.prisma](/c:/Users/Owner/Desktop/ww20/services/notifications-service/prisma/schema.prisma)
  Primary service logic: [services/notifications-service/src/repositories/notification-repository.ts](/c:/Users/Owner/Desktop/ww20/services/notifications-service/src/repositories/notification-repository.ts) via `writeDeadLetter()`

Tenant modeling note:

- Tenant identity is carried in the authenticated session shape in [packages/platform/src/auth/types.ts](/c:/Users/Owner/Desktop/ww20/packages/platform/src/auth/types.ts).
- Each service persists only the tenant-owned data it needs. There is no shared global `Tenant` table in code, which keeps service ownership clearer for this project.

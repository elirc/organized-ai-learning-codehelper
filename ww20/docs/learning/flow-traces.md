# Flow Traces

## Flow: Invite member from UI to users service
1. `apps/web/src/app/page.tsx` — Invite Member form submits and calls `useInviteMember().mutate()`.
2. `apps/web/src/hooks/use-platform-api.ts` — `useInviteMember()` calls `ApiClient.inviteMember()`.
3. `apps/web/src/lib/api-client.ts` — `ApiClient.request()` fires `POST /api/tenant/memberships/invite`.
4. `services/gateway/src/routes/memberships.ts` — `registerMembershipRoutes()` calls `authorizeRequest()` and `inviteMemberInputSchema.parse()`.
5. `packages/platform/src/http/with-auth.ts` — `authorizeRequest()` checks the session and `inviteMember` permission.
6. `services/gateway/src/clients/service-client.ts` — `ServiceClient.request()` forwards the request to the users service.
7. `services/users-service/src/routes/memberships.ts` — route handler calls `inviteMemberInputSchema.parse()` and then `service.inviteMember()`.
8. `services/users-service/src/services/user-service.ts` — `createUserService().inviteMember()` builds event metadata and repository input.
9. `services/users-service/src/repositories/user-repository.ts` — `inviteMembership()` writes `Membership` plus `OutboxEvent`.
10. `packages/platform/src/events/publisher.ts` — `LoggingEventPublisher.publish()` logs the event publication. This call is made directly by the service *after* the transaction commits (`services/users-service/src/services/user-service.ts:70`); nothing reads the `OutboxEvent` row, which stays `status = "pending"` forever (`services/users-service/prisma/schema.prisma:44`).
11. Returns `201` with `{ membership }`.

## Flow: Billing manager creates an invoice
1. `apps/web/src/app/page.tsx` — Create Invoice form calls `useCreateInvoice().mutate()`.
2. `apps/web/src/hooks/use-platform-api.ts` — `useCreateInvoice()` calls `ApiClient.createInvoice()`.
3. `apps/web/src/lib/api-client.ts` — `ApiClient.request()` fires `POST /api/tenant/invoices`.
4. `services/gateway/src/routes/invoices.ts` — route handler runs `authorizeRequest()` and `createInvoiceInputSchema.parse()`.
5. `packages/platform/src/http/with-auth.ts` — `authorizeRequest()` checks the caller’s role.
6. `services/gateway/src/clients/service-client.ts` — `ServiceClient.request()` forwards to billing.
7. `services/billing-service/src/routes/invoices.ts` — route handler parses again and calls `service.createInvoice()`.
8. `services/billing-service/src/services/invoice-service.ts` — `createInvoiceService().createInvoice()` builds the invoice-issued event.
9. `services/billing-service/src/repositories/invoice-repository.ts` — `createInvoice()` stores `Invoice` and `OutboxEvent` in one transaction.
10. `packages/platform/src/events/publisher.ts` — `publish()` emits the event abstraction.
11. Returns `{ invoice }`.

## Flow: Permission rejection on invoice status update
1. `tests/gateway/permissions.test.ts` — test issues a `tenant_member` token and calls the protected route.
2. `services/gateway/src/routes/invoices.ts` — route receives `POST /api/tenant/invoices/:invoiceId/status`.
3. `packages/platform/src/http/with-auth.ts` — `authorizeRequest()` asks for `updateInvoiceStatus`.
4. `packages/platform/src/auth/session.ts` — `requirePermission()` checks the role.
5. `packages/platform/src/auth/permissions.ts` — `can()` denies the permission.
6. Returns `403` with `FORBIDDEN` before `ServiceClient.request()` is called.

## Flow: Invalid invoice status transition
1. `services/billing-service/src/routes/invoices.ts` — route parses the request body and calls `service.updateInvoiceStatus()`.
2. `services/billing-service/src/services/invoice-service.ts` — `updateInvoiceStatus()` loads the current invoice with `findTenantInvoiceOrThrow()`.
3. `services/billing-service/src/repositories/invoice-repository.ts` — `findTenantInvoiceOrThrow()` returns the tenant-scoped current invoice.
4. `services/billing-service/src/services/invoice-service.ts` — `allowedTransitions[...]` rejects the requested transition and throws `INVALID_STATUS_TRANSITION`.
5. `services/billing-service/src/routes/invoices.ts` — catch block maps the workflow error to HTTP `409`.
6. Returns `{ error: "INVALID_STATUS_TRANSITION" }`.

Note: this `409` is what the **billing service** returns. Through the gateway the caller sees a `500` instead: `ServiceClient.request()` turns any non-2xx upstream response into a thrown `Error(body.error)` (`services/gateway/src/clients/service-client.ts:40-45`), the gateway route does not catch it (`services/gateway/src/routes/invoices.ts:76-84`), and the gateway app registers no error handler (`services/gateway/src/app.ts:20-31`), so Fastify's default handler answers 500. The same applies to `404 INVOICE_NOT_FOUND`, and to Zod `.parse()` failures in any route, which also surface as 500 rather than 400.

## Flow: Invoice event consumed into notification delivery
1. `services/notifications-service/src/consumers/billing-events-consumer.ts` — `handleInvoiceIssuedEvent()` receives the raw event.
2. `packages/platform/src/events/consumer.ts` — `consumeWithRetry()` validates with `invoiceIssuedEventV1Schema`.
3. `services/notifications-service/src/services/notification-service.ts` — `handleInvoiceIssued()` checks `hasProcessedEvent()` first.
4. `services/notifications-service/src/repositories/notification-repository.ts` — `hasProcessedEvent()` looks in `EventInbox`.
5. `services/notifications-service/src/services/notification-service.ts` — if not deduped, `recordNotification()` is requested with template `invoice-issued`.
6. `services/notifications-service/src/repositories/notification-repository.ts` — `recordNotification()` writes `EventInbox` and `NotificationDelivery`.
7. Returns success to the consumer.

## Flow: Poison event becomes a dead letter
1. `services/notifications-service/src/consumers/billing-events-consumer.ts` — one of the `handle...Event()` functions calls `consumeWithRetry()`.
2. `packages/platform/src/events/consumer.ts` — `consumeWithRetry()` catches a handler failure and loops until `maxAttempts` is exhausted.
3. `services/notifications-service/src/consumers/billing-events-consumer.ts` — `deadLetterWriter()` is invoked with the failed event and error.
4. `services/notifications-service/src/repositories/notification-repository.ts` — `writeDeadLetter()` stores the tenant-scoped DLQ row.
5. Returns control back to the caller with the original error after the dead letter is persisted.

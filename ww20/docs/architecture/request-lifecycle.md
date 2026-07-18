# Request Lifecycle

Request: Invite a member from the web console
1. `apps/web/src/app/page.tsx` — the Invite Member form submits and calls `useInviteMember().mutate()`.
2. `apps/web/src/hooks/use-platform-api.ts` — `useInviteMember()` calls `ApiClient.inviteMember()`.
3. `apps/web/src/lib/api-client.ts` — `ApiClient.request()` sends `POST /api/tenant/memberships/invite` with the bearer token.
4. `services/gateway/src/routes/memberships.ts` — `registerMembershipRoutes()` calls `authorizeRequest()` and `inviteMemberInputSchema.parse()`.
5. `packages/platform/src/http/with-auth.ts` — `authorizeRequest()` verifies the session and `inviteMember` permission.
6. `services/gateway/src/clients/service-client.ts` — `ServiceClient.request()` forwards the authenticated request to the users service with trace headers.
7. `services/users-service/src/routes/memberships.ts` — the users service re-runs `authorizeRequest()` and parses `inviteMemberInputSchema`.
8. `services/users-service/src/services/user-service.ts` — `createUserService().inviteMember()` generates IDs, builds the `platform.user.invited` event, and coordinates the workflow.
9. `services/users-service/src/repositories/user-repository.ts` — `inviteMembership()` writes the `Membership` row and `OutboxEvent` row in one transaction.
10. `packages/platform/src/events/publisher.ts` — `LoggingEventPublisher.publish()` logs the domain event emission.
11. Returns `201` with `{ membership }`

Request: Create an invoice and emit a billing event
1. `apps/web/src/app/page.tsx` — the Create Invoice form calls `useCreateInvoice().mutate()`.
2. `apps/web/src/hooks/use-platform-api.ts` — `useCreateInvoice()` calls `ApiClient.createInvoice()`.
3. `apps/web/src/lib/api-client.ts` — `ApiClient.request()` sends `POST /api/tenant/invoices`.
4. `services/gateway/src/routes/invoices.ts` — `registerInvoiceRoutes()` checks `createInvoice` permission and parses `createInvoiceInputSchema`.
5. `packages/platform/src/http/with-auth.ts` — `authorizeRequest()` verifies the session and role.
6. `services/gateway/src/clients/service-client.ts` — `ServiceClient.request()` forwards the request to billing.
7. `services/billing-service/src/routes/invoices.ts` — the billing route re-checks auth and parses `createInvoiceInputSchema`.
8. `services/billing-service/src/services/invoice-service.ts` — `createInvoiceService().createInvoice()` builds the `billing.invoice.issued` event and enforces tenant scope from the session.
9. `services/billing-service/src/repositories/invoice-repository.ts` — `createInvoice()` inserts the `Invoice` and `OutboxEvent` rows together.
10. `packages/platform/src/events/publisher.ts` — `LoggingEventPublisher.publish()` publishes the event abstraction.
11. Returns `201` with `{ invoice }`

Request: Consume an invoice-issued event in the notifications service
1. `services/notifications-service/src/consumers/billing-events-consumer.ts` — `handleInvoiceIssuedEvent()` receives the raw broker payload.
2. `packages/platform/src/events/consumer.ts` — `consumeWithRetry()` validates the payload against `invoiceIssuedEventV1Schema`, wraps retries, and invokes the handler.
3. `services/notifications-service/src/services/notification-service.ts` — `createNotificationService().handleInvoiceIssued()` checks dedupe state and decides which notification template to queue.
4. `services/notifications-service/src/repositories/notification-repository.ts` — `hasProcessedEvent()` checks `EventInbox`, then `recordNotification()` writes the inbox and delivery rows in one transaction.
5. Returns success to the consumer loop; if retries exhaust, `writeDeadLetter()` in `services/notifications-service/src/repositories/notification-repository.ts` persists a DLQ record.

Request: Reject a weak role that tries to update invoice status
1. `services/gateway/src/routes/invoices.ts` — `registerInvoiceRoutes()` receives `POST /api/tenant/invoices/:invoiceId/status`.
2. `packages/platform/src/http/with-auth.ts` — `authorizeRequest()` verifies the token and asks for `updateInvoiceStatus`.
3. `packages/platform/src/auth/session.ts` — `requirePermission()` checks the caller role against `permissionMatrix`.
4. `packages/platform/src/auth/permissions.ts` — `can()` returns `false` for `tenant_member` on `updateInvoiceStatus`.
5. Returns `403` with `{ error: "FORBIDDEN", permission: "updateInvoiceStatus" }`

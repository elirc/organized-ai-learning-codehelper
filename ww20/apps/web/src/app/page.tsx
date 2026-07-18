"use client";

import { FormEvent, useState } from "react";
import type { ReactNode } from "react";

import {
  useCreateInvoice,
  useDeadLetters,
  useDevLogin,
  useInvoices,
  useInviteMember,
  useMemberships,
  useNotifications,
  useUpdateInvoiceStatus
} from "../hooks/use-platform-api";

const demoSession = {
  userId: "6dc80941-0e37-481a-a39f-359c2c63e4ef",
  email: "tenant.admin@example.com",
  tenantId: "dc54d8f3-a6bb-430f-9d5f-155e395464cf",
  role: "tenant_admin" as const
};

export default function DashboardPage() {
  const login = useDevLogin();
  const memberships = useMemberships();
  const invoices = useInvoices();
  const notifications = useNotifications();
  const deadLetters = useDeadLetters();
  const inviteMember = useInviteMember();
  const createInvoice = useCreateInvoice();
  const updateInvoiceStatus = useUpdateInvoiceStatus();

  const [inviteEmail, setInviteEmail] = useState("new.member@example.com");
  const [invoiceReference, setInvoiceReference] = useState("APR-2026-001");
  const [invoiceAmount, setInvoiceAmount] = useState(129900);

  return (
    <main className="mx-auto flex min-h-screen max-w-7xl flex-col gap-6 px-6 py-10">
      <section className="rounded-[2rem] border border-[var(--line)] bg-[var(--panel)] p-8 shadow-[0_30px_120px_rgba(23,36,31,0.08)] backdrop-blur">
        <p className="text-sm uppercase tracking-[0.4em] text-[var(--muted)]">
          Multi-Tenant Event Platform
        </p>
        <h1 className="mt-3 max-w-3xl text-5xl leading-tight">
          Operations console for a tenant-aware, event-driven microservices stack.
        </h1>
        <p className="mt-4 max-w-3xl text-lg text-[var(--muted)]">
          The UI talks only to the gateway. The gateway forwards authenticated commands to the
          users, billing, and notifications services, which then emit versioned events.
        </p>
        <button
          className="mt-6 rounded-full bg-[var(--accent)] px-5 py-3 text-sm font-semibold text-white"
          onClick={() => login.mutate(demoSession)}
        >
          Issue Tenant Admin Session
        </button>
      </section>

      <section className="grid gap-6 lg:grid-cols-3">
        <Panel title="Members" subtitle="Users service">
          <form
            className="mb-4 flex flex-col gap-3"
            onSubmit={(event: FormEvent) => {
              event.preventDefault();
              inviteMember.mutate({ email: inviteEmail, role: "tenant_member" });
            }}
          >
            <input
              className="rounded-2xl border border-[var(--line)] bg-white px-4 py-3"
              value={inviteEmail}
              onChange={(event) => setInviteEmail(event.target.value)}
            />
            <button className="rounded-full bg-[var(--ink)] px-4 py-3 text-sm text-white">
              Invite Member
            </button>
          </form>
          <pre className="overflow-auto text-xs text-[var(--muted)]">
            {JSON.stringify(memberships.data ?? { memberships: [] }, null, 2)}
          </pre>
        </Panel>

        <Panel title="Invoices" subtitle="Billing service">
          <form
            className="mb-4 flex flex-col gap-3"
            onSubmit={(event: FormEvent) => {
              event.preventDefault();
              createInvoice.mutate({
                externalReference: invoiceReference,
                amountCents: invoiceAmount,
                currency: "USD"
              });
            }}
          >
            <input
              className="rounded-2xl border border-[var(--line)] bg-white px-4 py-3"
              value={invoiceReference}
              onChange={(event) => setInvoiceReference(event.target.value)}
            />
            <input
              className="rounded-2xl border border-[var(--line)] bg-white px-4 py-3"
              type="number"
              value={invoiceAmount}
              onChange={(event) => setInvoiceAmount(Number(event.target.value))}
            />
            <button className="rounded-full bg-[var(--success)] px-4 py-3 text-sm text-white">
              Create Invoice
            </button>
          </form>
          <button
            className="mb-4 rounded-full border border-[var(--line)] px-4 py-2 text-sm"
            onClick={() => {
              const invoiceId = invoices.data?.invoices?.[0]?.id;

              if (invoiceId) {
                updateInvoiceStatus.mutate({ invoiceId, nextStatus: "paid" });
              }
            }}
          >
            Mark Latest Invoice Paid
          </button>
          <pre className="overflow-auto text-xs text-[var(--muted)]">
            {JSON.stringify(invoices.data ?? { invoices: [] }, null, 2)}
          </pre>
        </Panel>

        <Panel title="Notifications" subtitle="Notifications service">
          <pre className="overflow-auto text-xs text-[var(--muted)]">
            {JSON.stringify(notifications.data ?? { notifications: [] }, null, 2)}
          </pre>
        </Panel>
      </section>

      <Panel title="Dead Letters" subtitle="Operator view">
        <pre className="overflow-auto text-xs text-[var(--muted)]">
          {JSON.stringify(deadLetters.data ?? { deadLetters: [] }, null, 2)}
        </pre>
      </Panel>
    </main>
  );
}

function Panel({
  title,
  subtitle,
  children
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-[1.75rem] border border-[var(--line)] bg-[var(--panel)] p-6 shadow-[0_20px_80px_rgba(23,36,31,0.06)]">
      <p className="text-xs uppercase tracking-[0.35em] text-[var(--muted)]">{subtitle}</p>
      <h2 className="mt-2 text-2xl">{title}</h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}

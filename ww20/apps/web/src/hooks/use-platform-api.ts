"use client";

/**
 * What this file does:
 * Houses the UI-facing React Query hooks for gateway reads and mutations.
 * What calls it:
 * `apps/web/src/app/page.tsx`.
 * What it calls:
 * `apps/web/src/lib/api-client.ts` and `@tanstack/react-query`.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Putting mutation side effects directly in page components until the flow becomes impossible to trace.
 */
import {
  useMutation,
  useQuery,
  useQueryClient
} from "@tanstack/react-query";

import { ApiClient, type SessionDraft } from "../lib/api-client";

const sessionStorageKey = "platform-access-token";

const getAccessToken = () =>
  typeof window === "undefined"
    ? undefined
    : window.localStorage.getItem(sessionStorageKey) ?? undefined;

const setAccessToken = (token: string) => {
  window.localStorage.setItem(sessionStorageKey, token);
};

export const useDevLogin = () =>
  useMutation({
    mutationFn: (session: SessionDraft) => new ApiClient().devLogin(session),
    onSuccess: (data) => {
      setAccessToken(data.accessToken);
    }
  });

export const useMemberships = () =>
  useQuery({
    queryKey: ["memberships"],
    queryFn: () => new ApiClient(getAccessToken()).getMemberships()
  });

export const useInviteMember = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: { email: string; role: SessionDraft["role"] }) =>
      new ApiClient(getAccessToken()).inviteMember(input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["memberships"] });
      await queryClient.invalidateQueries({ queryKey: ["notifications"] });
    }
  });
};

export const useInvoices = () =>
  useQuery({
    queryKey: ["invoices"],
    queryFn: () => new ApiClient(getAccessToken()).getInvoices()
  });

export const useCreateInvoice = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: {
      externalReference: string;
      amountCents: number;
      currency: string;
    }) => new ApiClient(getAccessToken()).createInvoice(input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["invoices"] });
      await queryClient.invalidateQueries({ queryKey: ["notifications"] });
    }
  });
};

export const useUpdateInvoiceStatus = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: {
      invoiceId: string;
      nextStatus: "paid" | "failed" | "void";
    }) =>
      new ApiClient(getAccessToken()).updateInvoiceStatus(
        input.invoiceId,
        input.nextStatus
      ),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["invoices"] });
      await queryClient.invalidateQueries({ queryKey: ["notifications"] });
    }
  });
};

export const useNotifications = () =>
  useQuery({
    queryKey: ["notifications"],
    queryFn: () => new ApiClient(getAccessToken()).getNotifications()
  });

export const useDeadLetters = () =>
  useQuery({
    queryKey: ["deadLetters"],
    queryFn: () => new ApiClient(getAccessToken()).getDeadLetters()
  });

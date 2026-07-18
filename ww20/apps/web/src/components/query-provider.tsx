"use client";

/**
 * What this file does:
 * Creates the single React Query client for the web app so all pages share one cache boundary.
 * What calls it:
 * `apps/web/src/app/layout.tsx`.
 * What it calls:
 * `@tanstack/react-query`.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Creating a new QueryClient on every render, which wipes cache state and causes noisy refetching.
 */
import {
  QueryClient,
  QueryClientProvider
} from "@tanstack/react-query";
import { useState } from "react";
import type { ReactNode } from "react";

export function QueryProvider({ children }: { children: ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 15_000
          }
        }
      })
  );

  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

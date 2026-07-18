import "./globals.css";

import type { Metadata } from "next";
import { ReactNode } from "react";

import { QueryProvider } from "../components/query-provider";

export const metadata: Metadata = {
  title: "Event Platform Ops Console",
  description: "Local dashboard for the multi-tenant event-driven microservices learning project."
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <QueryProvider>{children}</QueryProvider>
      </body>
    </html>
  );
}

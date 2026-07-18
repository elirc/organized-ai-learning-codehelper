/**
 * What this file does:
 * Exposes the shared structured logger so every service logs with the same fields and transport expectations.
 * What calls it:
 * Service bootstrap files and any service layer that needs structured logs.
 * What it calls:
 * The `pino` package only.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Logging free-form strings without tenant or trace context, which makes incident triage miserable.
 */
import pino from "pino";

export type PlatformLogger = ReturnType<typeof buildLogger>;

export const buildLogger = (service: string) =>
  pino({
    base: { service },
    level: process.env.LOG_LEVEL ?? "info"
  });

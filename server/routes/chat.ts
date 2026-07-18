/*
Legacy chat router kept intentionally commented out per request.
The active implementation lives in: server/routes/chatV2.ts

import { Router } from "express";

import type { ChatResponse, StreamDoneEvent, StreamErrorEvent, StreamTokenEvent } from "../../shared/chat.js";
import type { LLMProvider } from "../types.js";
import { chatRequestSchema } from "../validation/chat.js";

interface CreateChatRouterOptions {
  provider: LLMProvider;
  model: string;
}

function toErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }
  return "Unexpected server error";
}

export function createChatRouter(options: CreateChatRouterOptions): Router {
  const router = Router();

  router.post("/", async (req, res) => {
    const parsed = chatRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: "Invalid chat payload",
        details: parsed.error.flatten()
      });
    }

    const startedAt = Date.now();

    try {
      const result = await options.provider.complete(parsed.data);
      const response: ChatResponse = {
        assistantText: result.text,
        metadata: {
          model: options.model,
          action: parsed.data.action,
          language: parsed.data.language,
          usage: result.usage,
          latencyMs: Date.now() - startedAt
        }
      };

      return res.json(response);
    } catch (error) {
      return res.status(500).json({
        error: "Failed to process chat request",
        details: toErrorMessage(error)
      });
    }
  });

  router.post("/stream", async (req, res) => {
    const parsed = chatRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: "Invalid chat payload",
        details: parsed.error.flatten()
      });
    }

    const startedAt = Date.now();
    let disconnected = false;
    req.on("close", () => {
      disconnected = true;
    });

    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.flushHeaders();

    try {
      const result = await options.provider.stream(parsed.data, (token) => {
        if (disconnected) {
          return;
        }

        const event: StreamTokenEvent = { type: "token", token };
        res.write(`data: ${JSON.stringify(event)}\n\n`);
      });

      if (disconnected) {
        return;
      }

      const response: ChatResponse = {
        assistantText: result.text,
        metadata: {
          model: options.model,
          action: parsed.data.action,
          language: parsed.data.language,
          usage: result.usage,
          latencyMs: Date.now() - startedAt
        }
      };

      const doneEvent: StreamDoneEvent = { type: "done", response };
      res.write(`data: ${JSON.stringify(doneEvent)}\n\n`);
      res.end();
    } catch (error) {
      if (disconnected) {
        return;
      }

      const errorEvent: StreamErrorEvent = { type: "error", error: toErrorMessage(error) };
      res.write(`data: ${JSON.stringify(errorEvent)}\n\n`);
      res.end();
    }
  });

  return router;
}
*/

export {};

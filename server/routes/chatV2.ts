import { Router } from "express";
import type { Request, Response } from "express";

import type {
  ChatResponse,
  StreamDoneEvent,
  StreamErrorEvent,
  StreamTokenEvent
} from "../../shared/chat.js";
import type { LLMProvider } from "../types.js";
import { chatRequestSchema, type ValidatedChatRequest } from "../validation/chat.js";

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

function validatePayload(req: Request, res: Response): ValidatedChatRequest | null {
  const parsed = chatRequestSchema.safeParse(req.body);
  if (parsed.success) {
    return parsed.data;
  }

  res.status(400).json({
    error: "Invalid chat payload",
    details: parsed.error.flatten()
  });
  return null;
}

function buildResponse(
  request: ValidatedChatRequest,
  model: string,
  assistantText: string,
  usage: ChatResponse["metadata"]["usage"],
  startedAt: number
): ChatResponse {
  return {
    assistantText,
    metadata: {
      model,
      action: request.action,
      language: request.language,
      usage,
      latencyMs: Date.now() - startedAt
    }
  };
}

function writeSseEvent(res: Response, event: StreamTokenEvent | StreamDoneEvent | StreamErrorEvent): void {
  res.write(`data: ${JSON.stringify(event)}\n\n`);
}

function configureSseHeaders(res: Response): void {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders();
}

export function createChatRouter(options: CreateChatRouterOptions): Router {
  const router = Router();

  router.post("/", async (req, res) => {
    const request = validatePayload(req, res);
    if (!request) {
      return;
    }

    const startedAt = Date.now();
    try {
      const result = await options.provider.complete(request);
      const response = buildResponse(
        request,
        options.model,
        result.text,
        result.usage,
        startedAt
      );

      res.json(response);
    } catch (error) {
      res.status(500).json({
        error: "Failed to process chat request",
        details: toErrorMessage(error)
      });
    }
  });

  router.post("/stream", async (req, res) => {
    const request = validatePayload(req, res);
    if (!request) {
      return;
    }

    const startedAt = Date.now();
    let disconnected = false;
    req.on("close", () => {
      disconnected = true;
    });

    configureSseHeaders(res);

    try {
      const result = await options.provider.stream(request, (token) => {
        if (disconnected) {
          return;
        }

        const tokenEvent: StreamTokenEvent = { type: "token", token };
        writeSseEvent(res, tokenEvent);
      });

      if (disconnected) {
        return;
      }

      const response = buildResponse(
        request,
        options.model,
        result.text,
        result.usage,
        startedAt
      );

      const doneEvent: StreamDoneEvent = { type: "done", response };
      writeSseEvent(res, doneEvent);
      res.end();
    } catch (error) {
      if (disconnected) {
        return;
      }

      const errorEvent: StreamErrorEvent = {
        type: "error",
        error: toErrorMessage(error)
      };
      writeSseEvent(res, errorEvent);
      res.end();
    }
  });

  return router;
}

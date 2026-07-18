import { z } from "zod";

import { CHAT_ACTIONS } from "../../shared/chat.js";

const conversationEntrySchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().trim().min(1).max(8_000)
});

export const chatRequestSchema = z.object({
  message: z.string().trim().min(1).max(8_000),
  conversation: z.array(conversationEntrySchema).max(30),
  selectedCode: z.string().max(20_000).optional(),
  filePath: z.string().trim().min(1).max(500).optional(),
  selectedRange: z
    .object({
      startLine: z.number().int().min(1),
      endLine: z.number().int().min(1)
    })
    .optional(),
  language: z.string().trim().min(1).max(40),
  action: z.enum(CHAT_ACTIONS)
});

export type ValidatedChatRequest = z.infer<typeof chatRequestSchema>;

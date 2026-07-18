import request from "supertest";
import { describe, expect, it, vi } from "vitest";

import type { UploadedProject } from "../../shared/project.js";
import { createApp } from "../app.js";
import type { ProjectStore } from "../services/projectStore.js";
import type { LLMProvider } from "../types.js";

function createMockProvider(): LLMProvider {
  return {
    complete: vi.fn(async () => ({
      text: "Mock assistant response",
      usage: { inputTokens: 10, outputTokens: 15 }
    })),
    stream: vi.fn(async () => ({ text: "Mock assistant response" }))
  };
}

function createMemoryStore(): ProjectStore {
  let current: UploadedProject | null = null;
  return {
    get: async () => current,
    save: async (project) => {
      current = project;
    },
    clear: async () => {
      current = null;
    }
  };
}

describe("POST /api/chat", () => {
  it("returns 400 for invalid payload", async () => {
    const app = createApp({
      provider: createMockProvider(),
      model: "test-model",
      clientOrigin: "http://localhost:5173",
      projectStore: createMemoryStore()
    });

    const response = await request(app).post("/api/chat").send({
      message: "",
      conversation: [],
      language: "typescript",
      action: "explain"
    });

    expect(response.status).toBe(400);
    expect(response.body.error).toBe("Invalid chat payload");
  });

  it("returns assistant response for valid payload", async () => {
    const provider = createMockProvider();
    const app = createApp({
      provider,
      model: "test-model",
      clientOrigin: "http://localhost:5173",
      projectStore: createMemoryStore()
    });

    const response = await request(app).post("/api/chat").send({
      message: "Explain this function",
      conversation: [{ role: "user", content: "Initial request" }],
      selectedCode: "const add = (a, b) => a + b;",
      language: "javascript",
      action: "explain"
    });

    expect(response.status).toBe(200);
    expect(response.body.assistantText).toBe("Mock assistant response");
    expect(response.body.metadata.model).toBe("test-model");
    expect(provider.complete).toHaveBeenCalledTimes(1);
  });
});

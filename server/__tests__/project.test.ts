import JSZip from "jszip";
import request from "supertest";
import { describe, expect, it, vi } from "vitest";

import type { UploadedProject } from "../../shared/project.js";
import { createApp } from "../app.js";
import type { ProjectStore } from "../services/projectStore.js";
import type { LLMProvider } from "../types.js";

function createMockProvider(): LLMProvider {
  return {
    complete: vi.fn(async () => ({ text: "unused" })),
    stream: vi.fn(async () => ({ text: "unused" }))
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

describe("/api/project", () => {
  it("rejects import without files", async () => {
    const app = createApp({
      provider: createMockProvider(),
      model: "test-model",
      clientOrigin: "http://localhost:5173",
      projectStore: createMemoryStore()
    });

    const response = await request(app).post("/api/project/import");
    expect(response.status).toBe(400);
  });

  it("imports and returns project data", async () => {
    const store = createMemoryStore();
    const app = createApp({
      provider: createMockProvider(),
      model: "test-model",
      clientOrigin: "http://localhost:5173",
      projectStore: store
    });

    const comments = JSON.stringify([
      { path: "src/index.ts", line: 1, comment: "Entry point", severity: "info" }
    ]);

    const importResponse = await request(app)
      .post("/api/project/import")
      .field("projectName", "demo")
      .field("filePaths", "src/index.ts")
      .attach("files", Buffer.from("const value = 1;\n"), {
        filename: "src/index.ts",
        contentType: "text/plain"
      })
      .attach("comments", Buffer.from(comments), {
        filename: "comments.json",
        contentType: "application/json"
      });

    expect(importResponse.status).toBe(200);
    expect(importResponse.body.project.files).toHaveLength(1);
    expect(importResponse.body.project.comments).toHaveLength(1);

    const getResponse = await request(app).get("/api/project");
    expect(getResponse.status).toBe(200);
    expect(getResponse.body.project.name).toBe("demo");
  });

  it("imports from zip archive", async () => {
    const app = createApp({
      provider: createMockProvider(),
      model: "test-model",
      clientOrigin: "http://localhost:5173",
      projectStore: createMemoryStore()
    });

    const zip = new JSZip();
    zip.file("src/main.py", "print('hello')");
    const zipBuffer = await zip.generateAsync({ type: "nodebuffer" });

    const response = await request(app).post("/api/project/import").attach("archive", zipBuffer, {
      filename: "project.zip",
      contentType: "application/zip"
    });

    expect(response.status).toBe(200);
    expect(response.body.project.files[0].path).toBe("src/main.py");
  });

  it("normalizes all supported comment payload formats", async () => {
    const payloads: unknown[] = [
      [{ path: "src/index.ts", line: 2, comment: "Option 1 line comment" }],
      {
        version: 1,
        comments: [
          { path: "src/index.ts", lineStart: 3, lineEnd: 5, comment: "Option 2 range comment", severity: "warning" }
        ]
      },
      {
        version: 2,
        comments: [
          {
            id: "cmt-1",
            path: "src/index.ts",
            lineStart: 6,
            lineEnd: 6,
            comment: "Option 3 anchored",
            anchors: {
              before: "const value",
              target: "value + 1",
              after: "return",
              targetHash: "sha1:abc"
            }
          }
        ]
      },
      {
        version: 2,
        files: [{ path: "src/index.ts", sha: "abc123" }],
        comments: [
          {
            id: "cmt-2",
            threadId: "thread-1",
            author: "llm",
            resolved: false,
            path: "src/index.ts",
            lineStart: 8,
            lineEnd: 9,
            comment: "Option 4 threaded review comment"
          }
        ]
      }
    ];

    for (const payload of payloads) {
      const app = createApp({
        provider: createMockProvider(),
        model: "test-model",
        clientOrigin: "http://localhost:5173",
        projectStore: createMemoryStore()
      });

      const response = await request(app)
        .post("/api/project/import")
        .field("filePaths", "src/index.ts")
        .attach("files", Buffer.from("const value = 1;\nconst next = value + 1;\n"), {
          filename: "src/index.ts",
          contentType: "text/plain"
        })
        .attach("comments", Buffer.from(JSON.stringify(payload)), {
          filename: "comments.json",
          contentType: "application/json"
        });

      expect(response.status).toBe(200);
      expect(response.body.project.comments).toHaveLength(1);
      expect(response.body.project.comments[0].path).toBe("src/index.ts");
      expect(response.body.project.comments[0].line).toBeGreaterThan(0);
      expect(response.body.project.comments[0].lineStart).toBeGreaterThan(0);
      expect(response.body.project.comments[0].lineEnd).toBeGreaterThanOrEqual(
        response.body.project.comments[0].lineStart
      );
    }
  });
});

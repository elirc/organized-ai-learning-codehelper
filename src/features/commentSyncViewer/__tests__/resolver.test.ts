import { describe, expect, it } from "vitest";

import { createCodeModel, resolveAnnotations } from "@/features/commentSyncViewer/resolver";
import type { ParsedComments } from "@/features/commentSyncViewer/types";

describe("resolveAnnotations", () => {
  it("re-anchors comments when code lines shift", () => {
    const code = [
      "import { tool } from './tool';",
      "",
      "const value = 1;",
      "const next = value + 1;",
      "console.log(next);"
    ].join("\n");

    const parsed: ParsedComments = {
      annotations: [
        {
          id: "a1",
          originalLine: 2,
          codeCellRaw: "<code>const value = 1;</code>",
          codeSnippet: "const value = 1;",
          explanationRaw: "value declaration"
        },
        {
          id: "a2",
          originalLine: 3,
          codeCellRaw: "<code>const next = value + 1</code>",
          codeSnippet: "const next = value + 1",
          explanationRaw: "loose match fallback"
        }
      ]
    };

    const result = resolveAnnotations(parsed, createCodeModel(code));
    expect(result.stats.matched).toBe(2);

    const first = result.resolved.find((entry) => entry.id === "a1");
    const second = result.resolved.find((entry) => entry.id === "a2");
    expect(first?.resolvedLine).toBe(3);
    expect(first?.matchMethod).toBe("exactSearch");
    expect(second?.resolvedLine).toBe(4);
    expect(second?.matchMethod).toBe("looseSearch");
  });
});

import { describe, expect, it } from "vitest";

import { computeActiveAnnotation } from "@/features/commentSyncViewer/active";
import type { ResolvedAnnotation } from "@/features/commentSyncViewer/types";

const matchedAnnotations: ResolvedAnnotation[] = [
  {
    id: "a1",
    originalLine: 2,
    codeCellRaw: "",
    codeSnippet: "line 2",
    explanationRaw: "first",
    status: "matched",
    resolvedLine: 3
  },
  {
    id: "a2",
    originalLine: 9,
    codeCellRaw: "",
    codeSnippet: "line 9",
    explanationRaw: "second",
    status: "matched",
    resolvedLine: 10
  },
  {
    id: "a3",
    originalLine: 15,
    codeCellRaw: "",
    codeSnippet: "line 15",
    explanationRaw: "third",
    status: "matched",
    resolvedLine: 16
  }
];

describe("computeActiveAnnotation", () => {
  it("uses the first matched annotation when top line is above all matches", () => {
    const active = computeActiveAnnotation(matchedAnnotations, 1);
    expect(active?.id).toBe("a1");
  });

  it("picks the closest matched annotation at or before top line", () => {
    const active = computeActiveAnnotation(matchedAnnotations, 12);
    expect(active?.id).toBe("a2");
  });
});

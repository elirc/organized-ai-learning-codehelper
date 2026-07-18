import { describe, expect, it } from "vitest";

import { parseCommentsDocument } from "@/features/commentSyncViewer/parser";

describe("parseCommentsDocument", () => {
  it("parses reviewer and markdown table rows", () => {
    const commentsDoc = [
      "Assigned reviewer: **Agent 3**",
      "",
      "| Line | Code | Detailed Explanation |",
      "| ---: | --- | --- |",
      "| 1 | <code>const value = &quot;ok&quot;;</code> | Explains the constant declaration. |",
      "| 2 | <code>&nbsp;</code> | Blank separator row |"
    ].join("\n");

    const result = parseCommentsDocument(commentsDoc);
    expect(result.assignedReviewer).toBe("Agent 3");
    expect(result.annotations).toHaveLength(2);
    expect(result.annotations[0].originalLine).toBe(1);
    expect(result.annotations[0].codeSnippet).toBe('const value = "ok";');
    expect(result.annotations[1].codeSnippet).toBe("");
  });

  it("throws when table headers are missing", () => {
    expect(() => parseCommentsDocument("Assigned reviewer: Agent 1")).toThrow(
      /missing a markdown table/i
    );
  });
});

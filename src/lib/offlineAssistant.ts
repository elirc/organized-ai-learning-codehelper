import type { ChatRequest, ChatResponse } from "@shared/chat";
import type { ProjectComment, ProjectFile, UploadedProject } from "@shared/project";

import type { LineRange } from "@/types/ui";

interface OfflineAssistantContext {
  request: ChatRequest;
  project?: UploadedProject;
  activeFile?: ProjectFile;
  commentsForActiveFile: ProjectComment[];
  visibleRange?: LineRange;
  heuristicsEnabled: boolean;
}

function slicePreview(content: string, limit: number): string {
  if (content.length <= limit) {
    return content;
  }
  return `${content.slice(0, limit)}...`;
}

function pickVisibleComments(comments: ProjectComment[], visibleRange?: LineRange): ProjectComment[] {
  if (!visibleRange) {
    return comments.slice(0, 20);
  }

  const buffered = comments.filter(
    (comment) =>
      (comment.lineEnd ?? comment.line) >= visibleRange.startLine - 30 &&
      (comment.lineStart ?? comment.line) <= visibleRange.endLine + 30
  );

  if (buffered.length > 0) {
    return buffered.slice(0, 40);
  }

  return comments.slice(0, 20);
}

function summarizeBasics(file: ProjectFile): string[] {
  const lines = file.content.split("\n");
  const functionMatches = file.content.match(/\b(function|def|class|interface|const\s+\w+\s*=\s*\(|async\s+function)\b/g) ?? [];
  const importMatches = file.content.match(/\b(import|from|require\(|include|using)\b/g) ?? [];
  const longLines = lines.filter((line) => line.length > 120).length;

  return [
    `File: ${file.path}`,
    `Language: ${file.language}`,
    `Line count: ${lines.length}`,
    `Potential declarations: ${functionMatches.length}`,
    `Import/dependency references: ${importMatches.length}`,
    `Long lines (>120 chars): ${longLines}`
  ];
}

function detectFundamentalIssues(file: ProjectFile): string[] {
  const findings: string[] = [];
  const checks: Array<{ regex: RegExp; message: string }> = [
    { regex: /\b==\b/, message: "Use strict equality to avoid coercion surprises." },
    { regex: /\bconsole\.log\(/, message: "Remove or gate console logging in production paths." },
    { regex: /\bany\b/, message: "Replace broad any typing with explicit interfaces where possible." },
    { regex: /catch\s*\(\w*\)\s*{\s*}/, message: "Avoid empty catch blocks; handle or surface errors." },
    { regex: /\bTODO\b/i, message: "Resolve TODO markers before shipping critical paths." },
    { regex: /\bvar\b/, message: "Prefer block scoping over var to prevent accidental leaks." }
  ];

  for (const check of checks) {
    if (check.regex.test(file.content)) {
      findings.push(check.message);
    }
  }

  if (findings.length === 0) {
    findings.push("No obvious baseline issues detected by local heuristics.");
  }

  return findings;
}

function buildResponse(context: OfflineAssistantContext): string {
  const { request, activeFile, commentsForActiveFile, visibleRange, heuristicsEnabled } = context;
  const scopedComments = pickVisibleComments(commentsForActiveFile, visibleRange);
  const selection = request.selectedCode?.trim();
  const commentLines = scopedComments
    .slice(0, 25)
    .map((comment) => {
      const start = comment.lineStart ?? comment.line;
      const end = comment.lineEnd ?? comment.line;
      const label = start === end ? `L${start}` : `L${start}-L${end}`;
      return `- ${label}: ${comment.comment}`;
    })
    .join("\n");

  const sections: string[] = [];
  sections.push(`Offline mode response (${request.action}).`);
  sections.push(`User request: ${request.message}`);

  if (activeFile) {
    sections.push(`Current file context:\n${summarizeBasics(activeFile).map((line) => `- ${line}`).join("\n")}`);
  }

  if (selection) {
    sections.push(["Selected code:", "```", slicePreview(selection, 1800), "```"].join("\n"));
  }

  if (scopedComments.length > 0) {
    sections.push(`Relevant uploaded comments (${scopedComments.length}):\n${commentLines}`);
  } else {
    sections.push("No uploaded comments matched the current file/viewport.");
  }

  if (heuristicsEnabled && activeFile) {
    const findings = detectFundamentalIssues(activeFile);
    if (request.action === "find-bugs") {
      sections.push(`Fundamentals bug scan:\n${findings.map((finding) => `- ${finding}`).join("\n")}`);
    } else if (request.action === "refactor") {
      sections.push(
        [
          "Refactor fundamentals:",
          "- Extract long logic branches into named helper functions.",
          "- Keep functions focused on one responsibility and clear return types.",
          "- Replace magic numbers/strings with constants.",
          ...findings.slice(0, 3).map((finding) => `- ${finding}`)
        ].join("\n")
      );
    } else if (request.action === "write-tests") {
      sections.push(
        [
          "Suggested baseline tests:",
          "- Happy path with representative valid input.",
          "- Boundary conditions (empty values, min/max limits).",
          "- Error path and malformed input handling.",
          "- Regression checks for areas flagged in uploaded comments."
        ].join("\n")
      );
    } else {
      sections.push(`Fundamentals notes:\n${findings.map((finding) => `- ${finding}`).join("\n")}`);
    }
  }

  sections.push(
    "This answer is generated offline from uploaded files/comments plus deterministic local heuristics."
  );

  return sections.join("\n\n");
}

export function runOfflineAssistant(context: OfflineAssistantContext): ChatResponse {
  const assistantText = buildResponse(context);
  return {
    assistantText,
    metadata: {
      model: context.heuristicsEnabled ? "offline-retrieval+heuristics-v1" : "offline-retrieval-v1",
      action: context.request.action,
      language: context.request.language,
      latencyMs: 0
    }
  };
}

export async function streamOfflineResponse(
  text: string,
  onToken: (token: string) => void
): Promise<void> {
  const tokens = text.split(/(\s+)/).filter((token) => token.length > 0);
  for (const token of tokens) {
    onToken(token);
    await new Promise((resolve) => setTimeout(resolve, 6));
  }
}

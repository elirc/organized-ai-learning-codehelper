import type { ChatAction, ChatRequest } from "../../shared/chat.js";

const actionPrompts: Record<ChatAction, string> = {
  explain: "Explain the code and reasoning clearly, with practical next steps.",
  "find-bugs": "Find likely bugs, edge cases, and regressions. Prioritize by severity.",
  refactor: "Suggest a focused refactor with rationale and concise replacement code.",
  "write-tests": "Write meaningful tests and explain what they protect."
};

const systemPrompt = [
  "You are a senior code helper for a side-by-side IDE.",
  "Return actionable, technically correct responses.",
  "Prefer concise, production-focused guidance and include code blocks when useful."
].join(" ");

function formatSelection(selectedCode?: string, language?: string): string {
  if (!selectedCode) {
    return "No explicit selection provided.";
  }

  return ["Selected code context:", `\`\`\`${language ?? "text"}`, selectedCode, "```"].join("\n");
}

export interface ProviderMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export function buildProviderMessages(request: ChatRequest): ProviderMessage[] {
  const history = request.conversation.map<ProviderMessage>((entry) => ({
    role: entry.role,
    content: entry.content
  }));

  const userPrompt = [
    `Language: ${request.language}`,
    `Requested action: ${request.action}`,
    `Action guidance: ${actionPrompts[request.action]}`,
    formatSelection(request.selectedCode, request.language),
    "User request:",
    request.message
  ].join("\n\n");

  return [{ role: "system", content: systemPrompt }, ...history, { role: "user", content: userPrompt }];
}

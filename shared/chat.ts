export const CHAT_ACTIONS = ["explain", "find-bugs", "refactor", "write-tests"] as const;
export type ChatAction = (typeof CHAT_ACTIONS)[number];

export const SUPPORTED_LANGUAGES = [
  "javascript",
  "typescript",
  "python",
  "json",
  "markdown"
] as const;
export type SupportedLanguage = (typeof SUPPORTED_LANGUAGES)[number];

export type ChatRole = "user" | "assistant";

export interface ConversationEntry {
  role: ChatRole;
  content: string;
}

export interface ChatRequest {
  message: string;
  conversation: ConversationEntry[];
  selectedCode?: string;
  filePath?: string;
  selectedRange?: {
    startLine: number;
    endLine: number;
  };
  language: string;
  action: ChatAction;
}

export interface UsageMetadata {
  inputTokens?: number;
  outputTokens?: number;
}

export interface ChatResponse {
  assistantText: string;
  metadata: {
    model: string;
    action: ChatAction;
    language: string;
    usage?: UsageMetadata;
    latencyMs: number;
  };
}

export interface StreamTokenEvent {
  type: "token";
  token: string;
}

export interface StreamDoneEvent {
  type: "done";
  response: ChatResponse;
}

export interface StreamErrorEvent {
  type: "error";
  error: string;
}

export type StreamEvent = StreamTokenEvent | StreamDoneEvent | StreamErrorEvent;

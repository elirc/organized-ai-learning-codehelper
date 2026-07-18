import type { ChatRequest, UsageMetadata } from "../shared/chat.js";

export interface ProviderResult {
  text: string;
  usage?: UsageMetadata;
}

export interface LLMProvider {
  complete: (request: ChatRequest) => Promise<ProviderResult>;
  stream: (request: ChatRequest, onToken: (token: string) => void) => Promise<ProviderResult>;
}

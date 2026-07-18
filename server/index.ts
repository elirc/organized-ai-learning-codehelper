import "dotenv/config";

import { createApp } from "./app.js";
import { config } from "./config.js";
import { OpenAIProvider } from "./services/openaiProvider.js";
import { FileProjectStore } from "./services/projectStore.js";
import type { LLMProvider, ProviderResult } from "./types.js";
import type { ChatRequest } from "../shared/chat.js";

class MissingApiKeyProvider implements LLMProvider {
  private static readonly message =
    "OPENAI_API_KEY is not configured. Add it to your .env file before using /api/chat.";

  async complete(request: ChatRequest): Promise<ProviderResult> {
    void request;
    throw new Error(MissingApiKeyProvider.message);
  }

  async stream(request: ChatRequest, onToken: (token: string) => void): Promise<ProviderResult> {
    void request;
    void onToken;
    throw new Error(MissingApiKeyProvider.message);
  }
}

const provider: LLMProvider = config.OPENAI_API_KEY
  ? new OpenAIProvider({ apiKey: config.OPENAI_API_KEY, model: config.OPENAI_MODEL })
  : new MissingApiKeyProvider();

const app = createApp({
  provider,
  model: config.OPENAI_MODEL,
  clientOrigin: config.CLIENT_ORIGIN,
  projectStore: new FileProjectStore()
});

app.listen(config.PORT, () => {
  console.log(`API server running on http://localhost:${config.PORT}`);
});

import OpenAI from "openai";

import type { ChatRequest } from "../../shared/chat.js";
import type { LLMProvider, ProviderResult } from "../types.js";
import { buildProviderMessages } from "./promptBuilder.js";

interface OpenAIProviderOptions {
  apiKey: string;
  model: string;
}

export class OpenAIProvider implements LLMProvider {
  private readonly client: OpenAI;
  private readonly model: string;

  constructor(options: OpenAIProviderOptions) {
    this.client = new OpenAI({ apiKey: options.apiKey });
    this.model = options.model;
  }

  async complete(request: ChatRequest): Promise<ProviderResult> {
    const completion = await this.client.chat.completions.create({
      model: this.model,
      temperature: 0.2,
      messages: buildProviderMessages(request)
    });

    const text = completion.choices
      .map((choice) => choice.message.content ?? "")
      .join("")
      .trim();

    return {
      text,
      usage: {
        inputTokens: completion.usage?.prompt_tokens,
        outputTokens: completion.usage?.completion_tokens
      }
    };
  }

  async stream(request: ChatRequest, onToken: (token: string) => void): Promise<ProviderResult> {
    const stream = await this.client.chat.completions.create({
      model: this.model,
      temperature: 0.2,
      stream: true,
      messages: buildProviderMessages(request)
    });

    let text = "";
    for await (const chunk of stream) {
      const token = chunk.choices[0]?.delta?.content ?? "";
      if (!token) {
        continue;
      }

      text += token;
      onToken(token);
    }

    return { text: text.trim() };
  }
}

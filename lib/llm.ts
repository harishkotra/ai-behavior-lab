import { ChatOpenAI } from "@langchain/openai";
import { apiKeyForProvider, baseUrlForProvider, modelForProvider } from "@/lib/providers";
import type { Provider } from "@/lib/types";

export function getModel(provider: Provider) {
  const apiKey = apiKeyForProvider(provider);
  if (!apiKey && provider !== "ollama") {
    throw new Error(`Missing API key for provider: ${provider}`);
  }

  return new ChatOpenAI({
    model: modelForProvider(provider),
    apiKey,
    configuration: {
      baseURL: baseUrlForProvider(provider)
    },
    temperature: 0.4
  });
}

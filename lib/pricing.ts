import type { Provider } from "@/lib/types";

const PRICE_PER_1K: Record<Provider, { input: number; output: number }> = {
  openai: { input: 0.00015, output: 0.0006 },
  featherless: { input: 0.0001, output: 0.0002 },
  ollama: { input: 0, output: 0 }
};

export function estimateCostUsd(provider: Provider, promptTokens: number, completionTokens: number): number {
  const rate = PRICE_PER_1K[provider];
  const inputCost = (promptTokens / 1000) * rate.input;
  const outputCost = (completionTokens / 1000) * rate.output;
  return Number((inputCost + outputCost).toFixed(6));
}

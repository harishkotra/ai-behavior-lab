import { Provider } from "@/lib/types";

export function modelForProvider(provider: Provider): string {
  if (provider === "openai") return process.env.OPENAI_MODEL ?? "gpt-4.1-mini";
  if (provider === "featherless") return process.env.FEATHERLESS_MODEL ?? "meta-llama/Meta-Llama-3.1-8B-Instruct";
  return process.env.OLLAMA_MODEL ?? "llama3.1:8b";
}

export function baseUrlForProvider(provider: Provider): string | undefined {
  if (provider === "openai") return process.env.OPENAI_BASE_URL;
  if (provider === "featherless") return process.env.FEATHERLESS_BASE_URL ?? "https://api.featherless.ai/v1";
  return process.env.OLLAMA_BASE_URL ?? "http://localhost:11434/v1";
}

export function apiKeyForProvider(provider: Provider): string | undefined {
  if (provider === "openai") return process.env.OPENAI_API_KEY;
  if (provider === "featherless") return process.env.FEATHERLESS_API_KEY;
  return process.env.OLLAMA_API_KEY ?? "ollama";
}

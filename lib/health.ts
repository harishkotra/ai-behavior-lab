import type { Provider } from "@/lib/types";

type Status = "ok" | "warn" | "error";

export type ProviderHealth = {
  provider: Provider;
  status: Status;
  checks: string[];
};

export type SystemHealth = {
  providers: ProviderHealth[];
  tavily: {
    status: Status;
    checks: string[];
  };
};

function hasValue(v: string | undefined): boolean {
  return Boolean(v && v.trim().length > 0);
}

function checkOpenAI(): ProviderHealth {
  const checks: string[] = [];
  if (!hasValue(process.env.OPENAI_API_KEY)) checks.push("OPENAI_API_KEY missing");
  return { provider: "openai", status: checks.length ? "error" : "ok", checks };
}

function checkFeatherless(): ProviderHealth {
  const checks: string[] = [];
  if (!hasValue(process.env.FEATHERLESS_API_KEY)) checks.push("FEATHERLESS_API_KEY missing");
  if (!hasValue(process.env.FEATHERLESS_BASE_URL)) checks.push("FEATHERLESS_BASE_URL missing (default used)");
  return {
    provider: "featherless",
    status: checks.some((c) => c.includes("API_KEY")) ? "error" : checks.length ? "warn" : "ok",
    checks
  };
}

function checkOllama(): ProviderHealth {
  const checks: string[] = [];
  if (!hasValue(process.env.OLLAMA_BASE_URL)) checks.push("OLLAMA_BASE_URL missing (default used)");
  return {
    provider: "ollama",
    status: checks.length ? "warn" : "ok",
    checks
  };
}

export function getSystemHealth(): SystemHealth {
  const providers = [checkOpenAI(), checkFeatherless(), checkOllama()];

  const tavilyChecks: string[] = [];
  if (!hasValue(process.env.TAVILY_API_KEY)) tavilyChecks.push("TAVILY_API_KEY missing");

  return {
    providers,
    tavily: {
      status: tavilyChecks.length ? "warn" : "ok",
      checks: tavilyChecks
    }
  };
}

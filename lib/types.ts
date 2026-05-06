export type Provider = "openai" | "featherless" | "ollama";

export type ScenarioKey = "base" | "memory" | "context" | "harness";

export type BehaviorInput = {
  input: string;
  memoryOn: boolean;
  contextOn: boolean;
  harnessOn: boolean;
  provider: Provider;
  sessionId: string;
};

export type TimelineEvent = {
  stage: string;
  detail: string;
  atMs: number;
};

export type BehaviorResponse = {
  scenario: ScenarioKey | "custom";
  output: string;
  latencyMs: number;
  tokenEstimate: number;
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  estimatedCostUsd: number;
  memoryRetrieved: string[];
  contextInjected: string[];
  toolsUsed: string[];
  finalPrompt: string;
  model: string;
  provider: Provider;
  timeline: TimelineEvent[];
  errors?: string[];
};

export type CompareResponse = {
  runs: BehaviorResponse[];
};

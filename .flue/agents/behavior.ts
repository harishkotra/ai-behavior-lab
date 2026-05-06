import { TavilySearchResults } from "@langchain/community/tools/tavily_search";
import { AIMessage, HumanMessage, SystemMessage, ToolMessage } from "@langchain/core/messages";
import type { FlueContext } from "@flue/sdk/client";
import { getSessionMemory } from "@/lib/memory";
import { retrieveContext } from "@/lib/context";
import { getModel } from "@/lib/llm";
import { estimateCostUsd } from "@/lib/pricing";
import type { BehaviorInput, BehaviorResponse, ScenarioKey, TimelineEvent } from "@/lib/types";
import { modelForProvider } from "@/lib/providers";

export const triggers = { webhook: true };

type ToolEvent = { name: string; content: string };

function buildPrompt(input: string, memoryLines: string[], contextLines: string[], toolLines: string[]): string {
  const memoryText = memoryLines.length ? memoryLines.map((m) => `- ${m}`).join("\n") : "- None";
  const contextText = contextLines.length ? contextLines.map((c) => `- ${c}`).join("\n") : "- None";
  const toolText = toolLines.length ? toolLines.map((t) => `- ${t}`).join("\n") : "- None";

  return [
    "SYSTEM:",
    "You are an assistant in an AI behavior debugger. Be concise and explicit.",
    "",
    "MEMORY:",
    memoryText,
    "",
    "CONTEXT:",
    contextText,
    "",
    "TOOLS:",
    toolText,
    "",
    "USER:",
    input
  ].join("\n");
}

function getTokenUsage(message: AIMessage): { promptTokens: number; completionTokens: number } {
  const usage = (message as any).usage_metadata ?? (message as any).response_metadata?.tokenUsage ?? {};
  const promptTokens = usage.input_tokens ?? usage.promptTokens ?? usage.prompt_tokens ?? 0;
  const completionTokens = usage.output_tokens ?? usage.completionTokens ?? usage.completion_tokens ?? 0;
  return { promptTokens, completionTokens };
}

function readToolCalls(message: AIMessage): Array<{ id: string; name: string; args: any }> {
  const direct = (message as any).tool_calls;
  if (Array.isArray(direct) && direct.length) {
    return direct.map((t: any, idx: number) => ({ id: t.id ?? `tool_${idx}`, name: t.name, args: t.args ?? {} }));
  }

  const raw = (message as any).additional_kwargs?.tool_calls;
  if (Array.isArray(raw) && raw.length) {
    return raw.map((t: any, idx: number) => ({
      id: t.id ?? `tool_${idx}`,
      name: t.function?.name,
      args: t.function?.arguments ? JSON.parse(t.function.arguments) : {}
    }));
  }

  return [];
}

async function runHarnessIfNeeded(input: string, enabled: boolean): Promise<{ toolEvents: ToolEvent[]; timeline: TimelineEvent[] }> {
  if (!enabled) return { toolEvents: [], timeline: [] };
  if (!process.env.TAVILY_API_KEY) {
    return {
      toolEvents: [{ name: "Tavily Search", content: "TAVILY_API_KEY not set; tool skipped." }],
      timeline: [{ stage: "tool", detail: "Skipped Tavily (missing key)", atMs: 0 }]
    };
  }

  const started = Date.now();
  const tavily = new TavilySearchResults({ maxResults: 3, apiKey: process.env.TAVILY_API_KEY });
  const raw = await tavily.invoke(input);
  const content = typeof raw === "string" ? raw : JSON.stringify(raw);
  return {
    toolEvents: [{ name: "Tavily Search", content }],
    timeline: [{ stage: "tool", detail: "Tavily search completed", atMs: Date.now() - started }]
  };
}

export async function runBehaviorScenario(
  payload: BehaviorInput,
  scenario: ScenarioKey | "custom"
): Promise<BehaviorResponse> {
  const started = Date.now();
  const timeline: TimelineEvent[] = [];
  const errors: string[] = [];

  const memory = getSessionMemory(payload.sessionId);
  const loaded = payload.memoryOn ? await memory.loadMemoryVariables({ input: payload.input }) : {};
  const memoryText = typeof loaded.history === "string" ? loaded.history : "";
  const memoryLines = memoryText
    .split("\n")
    .map((x) => x.trim())
    .filter(Boolean);
  timeline.push({ stage: "memory", detail: payload.memoryOn ? "BufferMemory loaded" : "Memory disabled", atMs: Date.now() - started });

  const contextLines = payload.contextOn ? await retrieveContext(payload.input) : [];
  timeline.push({ stage: "context", detail: payload.contextOn ? "Retriever fetched context" : "Context disabled", atMs: Date.now() - started });

  const harness = await runHarnessIfNeeded(payload.input, payload.harnessOn);
  timeline.push(...harness.timeline.map((t) => ({ ...t, atMs: t.atMs + (Date.now() - started) })));

  const finalPrompt = buildPrompt(
    payload.input,
    memoryLines,
    contextLines,
    harness.toolEvents.map((x) => `${x.name}: ${x.content}`)
  );

  let output = "";
  let promptTokens = 0;
  let completionTokens = 0;

  try {
    const model = getModel(payload.provider);

    const messages = [
      new SystemMessage("You are an assistant in an AI behavior lab. Provide concise and useful output."),
      new HumanMessage(finalPrompt)
    ];

    if (payload.harnessOn && process.env.TAVILY_API_KEY) {
      const tavily = new TavilySearchResults({ maxResults: 3, apiKey: process.env.TAVILY_API_KEY });
      const withTools = model.bindTools([tavily]);
      const first = (await withTools.invoke(messages)) as AIMessage;
      const toolCalls = readToolCalls(first);

      if (toolCalls.length) {
        timeline.push({ stage: "llm", detail: `Model requested ${toolCalls.length} tool call(s)`, atMs: Date.now() - started });
        const toolMessages: ToolMessage[] = [];
        for (const call of toolCalls) {
          try {
            const argInput = call.args?.input ?? call.args?.query ?? payload.input;
            const toolOut = await tavily.invoke(argInput);
            const content = typeof toolOut === "string" ? toolOut : JSON.stringify(toolOut);
            harness.toolEvents.push({ name: call.name || "Tavily Search", content });
            toolMessages.push(new ToolMessage({ content, tool_call_id: call.id }));
            timeline.push({ stage: "tool", detail: `${call.name || "tool"} called`, atMs: Date.now() - started });
          } catch (error) {
            const msg = error instanceof Error ? error.message : "Unknown tool error";
            errors.push(msg);
            toolMessages.push(new ToolMessage({ content: `Tool error: ${msg}`, tool_call_id: call.id }));
          }
        }

        const second = (await withTools.invoke([...messages, first, ...toolMessages])) as AIMessage;
        output = second.text;
        const usage = getTokenUsage(second);
        promptTokens = usage.promptTokens;
        completionTokens = usage.completionTokens;
      } else {
        output = first.text;
        const usage = getTokenUsage(first);
        promptTokens = usage.promptTokens;
        completionTokens = usage.completionTokens;
      }
    } else {
      const response = (await model.invoke(messages)) as AIMessage;
      output = response.text;
      const usage = getTokenUsage(response);
      promptTokens = usage.promptTokens;
      completionTokens = usage.completionTokens;
    }

    timeline.push({ stage: "llm", detail: "Model response complete", atMs: Date.now() - started });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown LLM error";
    errors.push(message);
    output = `Runtime error: ${message}`;
  }

  if (payload.memoryOn) {
    await memory.saveContext({ input: payload.input }, { output });
    timeline.push({ stage: "memory", detail: "BufferMemory updated", atMs: Date.now() - started });
  }

  const totalTokens = promptTokens + completionTokens;
  const tokenEstimate = totalTokens || Math.ceil(finalPrompt.length / 3.8);

  return {
    scenario,
    output,
    latencyMs: Date.now() - started,
    tokenEstimate,
    promptTokens,
    completionTokens,
    totalTokens,
    estimatedCostUsd: estimateCostUsd(payload.provider, promptTokens, completionTokens),
    memoryRetrieved: memoryLines,
    contextInjected: contextLines,
    toolsUsed: harness.toolEvents.map((x) => `${x.name} -> ${x.content}`),
    finalPrompt,
    model: modelForProvider(payload.provider),
    provider: payload.provider,
    timeline,
    ...(errors.length ? { errors } : {})
  };
}

export default async function behaviorAgent({ payload }: FlueContext) {
  const input = payload as BehaviorInput;
  return runBehaviorScenario(input, "custom");
}

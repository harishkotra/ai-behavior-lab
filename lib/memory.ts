import { BufferMemory } from "langchain/memory";

const memoryStore = new Map<string, BufferMemory>();

export function getSessionMemory(sessionId: string): BufferMemory {
  const existing = memoryStore.get(sessionId);
  if (existing) return existing;

  const memory = new BufferMemory({
    memoryKey: "history",
    inputKey: "input",
    outputKey: "output",
    returnMessages: false
  });

  memoryStore.set(sessionId, memory);
  return memory;
}

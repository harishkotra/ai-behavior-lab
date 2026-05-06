import { Document } from "@langchain/core/documents";
import { FakeEmbeddings } from "@langchain/core/utils/testing";
import { MemoryVectorStore } from "langchain/vectorstores/memory";

const docs = [
  new Document({
    pageContent:
      "Bangalore vegetarian favorites include MTR, CTR, Taaza Thindi, and South Indian thali spots with strong value under moderate budgets.",
    metadata: { topic: "food", city: "bangalore", diet: "vegetarian" }
  }),
  new Document({
    pageContent:
      "Current AI updates are usually around multimodal copilots, enterprise agent deployments, model efficiency, and inference cost competition.",
    metadata: { topic: "ai-news", freshness: "daily" }
  }),
  new Document({
    pageContent:
      "For a 2-day INR 10k trip: use sleeper train or budget bus, hostel stay, local meals, and 2-3 paid activities max.",
    metadata: { topic: "travel", budget: "10k" }
  }),
  new Document({
    pageContent:
      "When users ask follow-up refinements like vegetarian or cheaper options, keep prior constraints instead of resetting the plan.",
    metadata: { topic: "memory-behavior" }
  })
];

let retrieverPromise: Promise<ReturnType<MemoryVectorStore["asRetriever"]>> | null = null;

async function getRetriever() {
  if (!retrieverPromise) {
    retrieverPromise = (async () => {
      const store = await MemoryVectorStore.fromDocuments(docs, new FakeEmbeddings());
      return store.asRetriever(2);
    })();
  }
  return retrieverPromise;
}

export async function retrieveContext(input: string): Promise<string[]> {
  const retriever = await getRetriever();
  const results = await retriever.invoke(input);
  return results.map((d) => d.pageContent);
}

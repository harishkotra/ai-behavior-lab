"use client";

import { useState } from "react";
import { Copy, Timer, Cpu, DollarSign } from "lucide-react";
import { cn, fmtMs } from "@/lib/utils";
import type { BehaviorResponse } from "@/lib/types";

type Tab = "output" | "changed" | "prompt";

const labelMap: Record<string, string> = {
  base: "Base",
  memory: "Memory ON",
  context: "Context ON",
  harness: "Harness ON",
  custom: "Custom"
};

export function BehaviorCard({ run }: { run: BehaviorResponse }) {
  const [tab, setTab] = useState<Tab>("output");

  return (
    <article className="panel invert-hover group p-4">
      <div className="mb-3 flex items-start justify-between gap-3 border-b border-black pb-3 group-hover:border-white">
        <div>
          <p className="panel-title group-hover:text-white/80">Scenario</p>
          <h3 className="display-font mt-1 text-3xl leading-none tracking-tight">{labelMap[run.scenario]}</h3>
          <p className="code-font text-xs group-hover:text-white">{run.provider} :: {run.model}</p>
        </div>
        <button
          onClick={() => navigator.clipboard.writeText(run.finalPrompt)}
          className="control-btn px-3 group-hover:border-white group-hover:bg-black group-hover:text-white"
          title="Copy Prompt"
        >
          <Copy size={18} strokeWidth={1.5} />
        </button>
      </div>

      <div className="mb-3 grid grid-cols-1 gap-2 text-xs sm:grid-cols-3">
        <span className="metric-chip inline-flex items-center gap-1 px-2 py-1 group-hover:border-white group-hover:bg-black group-hover:text-white"><Timer size={14} strokeWidth={1.5} /> {fmtMs(run.latencyMs)}</span>
        <span className="metric-chip inline-flex items-center gap-1 px-2 py-1 group-hover:border-white group-hover:bg-black group-hover:text-white"><Cpu size={14} strokeWidth={1.5} /> {run.totalTokens || run.tokenEstimate} tok</span>
        <span className="metric-chip inline-flex items-center gap-1 px-2 py-1 group-hover:border-white group-hover:bg-black group-hover:text-white"><DollarSign size={14} strokeWidth={1.5} /> ${run.estimatedCostUsd.toFixed(6)}</span>
      </div>

      <div className="mb-3 flex gap-2 code-font text-[11px] uppercase tracking-widest">
        {(["output", "changed", "prompt"] as Tab[]).map((name) => (
          <button
            key={name}
            onClick={() => setTab(name)}
            className={cn(
              "border px-2 py-1",
              tab === name
                ? "border-black bg-black text-white group-hover:border-white group-hover:bg-white group-hover:text-black"
                : "border-black bg-white text-black group-hover:border-white group-hover:bg-black group-hover:text-white"
            )}
          >
            {name === "changed" ? "what changed" : name}
          </button>
        ))}
      </div>

      {tab === "output" && (
        <div>
          <pre className="code-font whitespace-pre-wrap text-[13px] leading-relaxed">{run.output}</pre>
          {run.errors?.length ? <p className="mt-2 text-xs">{run.errors.join(" | ")}</p> : null}
        </div>
      )}

      {tab === "changed" && (
        <div className="space-y-3 text-sm">
          <section>
            <p className="code-font text-xs uppercase tracking-widest">Memory Retrieved</p>
            <ul className="mt-1 list-disc pl-5">
              {(run.memoryRetrieved.length ? run.memoryRetrieved : ["None"]).map((line) => <li key={line}>{line}</li>)}
            </ul>
          </section>
          <section>
            <p className="code-font text-xs uppercase tracking-widest">Context Injected</p>
            <ul className="mt-1 list-disc pl-5">
              {(run.contextInjected.length ? run.contextInjected : ["None"]).map((line) => <li key={line}>{line}</li>)}
            </ul>
          </section>
          <section>
            <p className="code-font text-xs uppercase tracking-widest">Tools Used</p>
            <ul className="mt-1 list-disc pl-5">
              {(run.toolsUsed.length ? run.toolsUsed : ["None"]).map((line) => <li key={line}>{line.slice(0, 220)}</li>)}
            </ul>
          </section>
        </div>
      )}

      {tab === "prompt" && (
        <pre className="code-font max-h-64 overflow-auto border border-black p-3 text-xs leading-relaxed group-hover:border-white">
          {run.finalPrompt}
        </pre>
      )}
    </article>
  );
}

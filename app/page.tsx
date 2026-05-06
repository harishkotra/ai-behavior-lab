"use client";

import { useEffect, useMemo, useState } from "react";
import { Activity, Braces, GitBranch, Share2 } from "lucide-react";
import { BehaviorCard } from "@/components/behavior-card";
import { HealthCheck } from "@/components/health-check";
import { TogglePlayground } from "@/components/toggle-playground";
import { ObservabilityPanels } from "@/components/observability-panels";
import { demoPrompts } from "@/lib/prompts";
import { useLabStore } from "@/lib/store";
import type { BehaviorResponse, CompareResponse, Provider } from "@/lib/types";

const providers: Provider[] = ["openai", "featherless", "ollama"];

function makeSessionId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `session-${Date.now()}`;
}

export default function Page() {
  const {
    input,
    provider,
    toggles,
    compareRuns,
    singleRun,
    loadingCompare,
    loadingSingle,
    setInput,
    setProvider,
    setToggle,
    setCompareRuns,
    setSingleRun,
    setLoadingCompare,
    setLoadingSingle
  } = useLabStore();

  const [sessionId] = useState(makeSessionId);
  const [providerBlocked, setProviderBlocked] = useState(false);

  const shareUrl = useMemo(() => {
    const p = new URLSearchParams();
    p.set("prompt", input);
    p.set("provider", provider);
    p.set("m", String(toggles.memoryOn));
    p.set("c", String(toggles.contextOn));
    p.set("h", String(toggles.harnessOn));
    return `?${p.toString()}`;
  }, [input, provider, toggles]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const prompt = params.get("prompt");
    const p = params.get("provider") as Provider | null;
    if (prompt) setInput(prompt);
    if (p && providers.includes(p)) setProvider(p);

    const m = params.get("m");
    const c = params.get("c");
    const h = params.get("h");
    if (m) setToggle("memoryOn", m === "true");
    if (c) setToggle("contextOn", c === "true");
    if (h) setToggle("harnessOn", h === "true");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const runCompare = async () => {
    setLoadingCompare(true);
    try {
      const res = await fetch("/api/behavior", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ input, provider, sessionId, mode: "compare" })
      });
      const data = (await res.json()) as CompareResponse;
      setCompareRuns(data.runs ?? []);
    } finally {
      setLoadingCompare(false);
    }
  };

  const runSingle = async () => {
    setLoadingSingle(true);
    try {
      const res = await fetch("/api/behavior", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          input,
          provider,
          sessionId,
          mode: "single",
          memoryOn: toggles.memoryOn,
          contextOn: toggles.contextOn,
          harnessOn: toggles.harnessOn
        })
      });
      const data = (await res.json()) as BehaviorResponse;
      setSingleRun(data);
    } finally {
      setLoadingSingle(false);
    }
  };

  useEffect(() => {
    void runCompare();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const check = async () => {
      try {
        const res = await fetch("/api/health", { cache: "no-store" });
        const data = (await res.json()) as {
          providers: Array<{ provider: Provider; status: "ok" | "warn" | "error" }>;
        };
        const current = data.providers.find((x) => x.provider === provider);
        setProviderBlocked(current?.status === "error");
      } catch {
        setProviderBlocked(false);
      }
    };
    void check();
  }, [provider]);

  return (
    <main className="dev-shell w-full px-4 py-8 md:px-8 lg:px-12 lg:py-10 2xl:px-16">
      <header className="border-b-4 border-black pb-8">
        <p className="panel-title">AI Behavior Lab</p>
        <h1 className="display-font mt-2 text-5xl leading-none tracking-tight md:text-7xl lg:text-8xl">
          BEHAVIOR
        </h1>
        <h2 className="display-font text-3xl italic leading-none tracking-tight md:text-5xl lg:text-6xl">
          MEMORY / CONTEXT / HARNESS
        </h2>
        <div className="mt-4 flex items-center gap-3">
          <div className="h-1 w-20 bg-black" />
          <div className="h-4 w-4 border-2 border-black" />
        </div>
        <p className="mt-4 max-w-2xl text-lg leading-relaxed">
          Make invisible prompt engineering visible with side-by-side runtime comparison.
        </p>
      </header>

      <section className="py-8">
        <HealthCheck selectedProvider={provider} />
      </section>

      <section className="rule-thick py-8">
        <div className="grid gap-6 lg:grid-cols-[1fr_auto]">
          <div>
            <p className="panel-title mb-2">Prompt Input</p>
            <input
              className="control-input code-font w-full px-4 text-base"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Enter one prompt to test all modes"
            />
            <div className="mt-3 flex flex-wrap gap-2">
              {demoPrompts.map((p) => (
                <button key={p} onClick={() => setInput(p)} className="control-btn code-font px-3 text-xs uppercase tracking-widest">
                  {p}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-2 lg:w-64">
            <select
              value={provider}
              onChange={(e) => setProvider(e.target.value as Provider)}
              className="control-select code-font px-3 text-xs uppercase tracking-widest"
            >
              {providers.map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
            <button onClick={runCompare} disabled={loadingCompare || providerBlocked} className="control-btn code-font px-3 text-xs uppercase tracking-widest">
              {loadingCompare ? "RUNNING" : "RUN 4-WAY COMPARE"}
            </button>
            <button
              onClick={() => navigator.clipboard.writeText(`${window.location.origin}${shareUrl}`)}
              className="control-btn inline-flex items-center justify-center gap-2 code-font px-3 text-xs uppercase tracking-widest"
            >
              <Share2 size={15} strokeWidth={1.5} /> SHARE STATE
            </button>
          </div>
        </div>
      </section>

      <section className="rule-thick py-8">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="panel-title">Split Comparison</p>
            <p className="text-lg">Single prompt fan-out into four capability conditions.</p>
          </div>
          <div className="flex gap-2 text-xs">
            <span className="metric-chip inline-flex items-center gap-1 px-2 py-1"><Braces size={14} strokeWidth={1.5} /> prompt compiler</span>
            <span className="metric-chip inline-flex items-center gap-1 px-2 py-1"><GitBranch size={14} strokeWidth={1.5} /> deterministic diff</span>
            <span className="metric-chip inline-flex items-center gap-1 px-2 py-1"><Activity size={14} strokeWidth={1.5} /> telemetry</span>
          </div>
        </div>
        <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-4">
          {compareRuns.map((run) => (
            <BehaviorCard key={run.scenario} run={run} />
          ))}
        </div>
      </section>

      <ObservabilityPanels runs={compareRuns} />

      <section className="rule-thick py-8">
        <TogglePlayground
          toggles={toggles}
          onToggle={setToggle}
          onRun={runSingle}
          loading={loadingSingle || providerBlocked}
          result={singleRun}
        />
      </section>

      <footer className="rule-thick py-8 text-sm">
        <p className="code-font uppercase tracking-widest">Credits</p>
        <p className="mt-2">
          Built By{" "}
          <a
            href="https://harishkotra.me"
            target="_blank"
            rel="noreferrer"
            className="border-b border-black hover:bg-black hover:text-white focus-visible:outline focus-visible:outline-3 focus-visible:outline-black focus-visible:outline-offset-2"
          >
            Harish Kotra
          </a>{" "}
          +{" "}
          <a
            href="https://dailybuild.xyz"
            target="_blank"
            rel="noreferrer"
            className="border-b border-black hover:bg-black hover:text-white focus-visible:outline focus-visible:outline-3 focus-visible:outline-black focus-visible:outline-offset-2"
          >
            Checkout my other builds
          </a>
        </p>
      </footer>
    </main>
  );
}

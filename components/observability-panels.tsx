"use client";

import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, BarChart, Bar, CartesianGrid } from "recharts";
import type { BehaviorResponse } from "@/lib/types";

const scenarioLabel: Record<string, string> = {
  base: "Base",
  memory: "Memory",
  context: "Context",
  harness: "Harness",
  custom: "Custom"
};

export function ObservabilityPanels({ runs }: { runs: BehaviorResponse[] }) {
  const latencyData = runs.map((r) => ({ name: scenarioLabel[r.scenario], latency: r.latencyMs }));
  const costData = runs.map((r) => ({ name: scenarioLabel[r.scenario], cost: r.estimatedCostUsd }));
  const timeline = [...runs].sort((a, b) => b.latencyMs - a.latencyMs)[0]?.timeline?.slice().sort((a, b) => a.atMs - b.atMs);

  return (
    <section className="rule-thick grid gap-4 pt-6 xl:grid-cols-3">
      <div className="panel p-4">
        <p className="panel-title mb-2">Latency Comparison</p>
        <div className="h-44 border border-black p-1">
          <ResponsiveContainer width="100%" height="100%" minWidth={280}>
            <LineChart data={latencyData}>
              <CartesianGrid stroke="rgba(0,0,0,0.16)" strokeDasharray="2 2" />
              <XAxis dataKey="name" stroke="#000" tick={{ fontSize: 11 }} />
              <YAxis stroke="#000" tick={{ fontSize: 11 }} />
              <Tooltip contentStyle={{ borderRadius: 0, border: "1px solid #000", background: "#fff", color: "#000" }} />
              <Line type="monotone" dataKey="latency" stroke="#000" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="panel p-4">
        <p className="panel-title mb-2">Cost Meter (USD)</p>
        <div className="h-44 border border-black p-1">
          <ResponsiveContainer width="100%" height="100%" minWidth={280}>
            <BarChart data={costData}>
              <CartesianGrid stroke="rgba(0,0,0,0.16)" strokeDasharray="2 2" />
              <XAxis dataKey="name" stroke="#000" tick={{ fontSize: 11 }} />
              <YAxis stroke="#000" tick={{ fontSize: 11 }} />
              <Tooltip
                contentStyle={{ borderRadius: 0, border: "1px solid #000", background: "#fff", color: "#000" }}
                formatter={(value) => `$${Number(value ?? 0).toFixed(6)}`}
              />
              <Bar dataKey="cost" fill="#000" radius={[0, 0, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="panel p-4">
        <p className="panel-title mb-2">Execution Timeline</p>
        <div className="max-h-44 overflow-auto border border-black p-2 text-xs">
          {timeline?.length ? timeline.map((t) => (
            <div key={`${t.stage}-${t.atMs}-${t.detail}`} className="mb-1 border border-black px-2 py-1">
              <span className="code-font uppercase tracking-widest">{t.stage}</span>
              <span className="ml-2">{t.detail}</span>
              <span className="float-right code-font">{t.atMs}ms</span>
            </div>
          )) : <p className="code-font">No timeline events yet.</p>}
        </div>
      </div>
    </section>
  );
}

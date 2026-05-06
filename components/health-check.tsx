"use client";

import { useEffect, useMemo, useState } from "react";
import type { Provider } from "@/lib/types";

type Status = "ok" | "warn" | "error";

type ProviderHealth = {
  provider: Provider;
  status: Status;
  checks: string[];
};

type HealthPayload = {
  providers: ProviderHealth[];
  tavily: { status: Status; checks: string[] };
};

function statusCopy(status: Status): string {
  if (status === "ok") return "READY";
  if (status === "warn") return "DEGRADED";
  return "BLOCKED";
}

export function HealthCheck({ selectedProvider }: { selectedProvider: Provider }) {
  const [health, setHealth] = useState<HealthPayload | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = async () => {
    setLoading(true);
    const res = await fetch("/api/health", { cache: "no-store" });
    setHealth((await res.json()) as HealthPayload);
    setLoading(false);
  };

  useEffect(() => {
    void refresh();
  }, []);

  const selected = useMemo(() => health?.providers.find((p) => p.provider === selectedProvider) ?? null, [health, selectedProvider]);

  return (
    <section className="panel p-4">
      <div className="mb-3 flex items-center justify-between border-b border-black pb-3">
        <div>
          <p className="panel-title">Runtime Health</p>
          <p className="text-sm">Preflight validation for provider and harness.</p>
        </div>
        <button onClick={refresh} className="control-btn code-font px-3 text-xs uppercase tracking-widest">Refresh</button>
      </div>

      {loading ? <p className="code-font text-xs">CHECKING...</p> : null}

      {!loading && health && (
        <div className="grid gap-2 text-xs">
          <div className="border border-black p-2">
            <p className="code-font uppercase tracking-widest">Selected Provider: {selectedProvider}</p>
            <p className="mt-1 code-font">STATUS {statusCopy(selected?.status ?? "warn")}</p>
            <p className="mt-1">{selected?.checks.length ? selected.checks.join(" | ") : "Configuration valid."}</p>
          </div>
          <div className="border border-black p-2">
            <p className="code-font uppercase tracking-widest">Harness: Tavily</p>
            <p className="mt-1 code-font">STATUS {statusCopy(health.tavily.status)}</p>
            <p className="mt-1">{health.tavily.checks.length ? health.tavily.checks.join(" | ") : "Configuration valid."}</p>
          </div>
        </div>
      )}
    </section>
  );
}

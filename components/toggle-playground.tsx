"use client";

import type { BehaviorResponse } from "@/lib/types";
import { cn } from "@/lib/utils";

type ToggleState = {
  memoryOn: boolean;
  contextOn: boolean;
  harnessOn: boolean;
};

type Props = {
  toggles: ToggleState;
  onToggle: (key: keyof ToggleState, value: boolean) => void;
  onRun: () => void;
  loading: boolean;
  result: BehaviorResponse | null;
};

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className={cn(
        "control-btn code-font px-3 text-xs uppercase tracking-widest",
        checked ? "bg-black text-white" : "bg-white text-black"
      )}
    >
      {label} {checked ? "ON" : "OFF"}
    </button>
  );
}

export function TogglePlayground({ toggles, onToggle, onRun, loading, result }: Props) {
  return (
    <section className="panel p-4">
      <div className="mb-3 border-b border-black pb-3">
        <p className="panel-title">Toggle Playground</p>
        <p className="text-sm">Interactive single-path execution with capability toggles.</p>
      </div>

      <div className="mb-3 flex flex-wrap gap-2">
        <Toggle label="memory" checked={toggles.memoryOn} onChange={(v) => onToggle("memoryOn", v)} />
        <Toggle label="context" checked={toggles.contextOn} onChange={(v) => onToggle("contextOn", v)} />
        <Toggle label="harness" checked={toggles.harnessOn} onChange={(v) => onToggle("harnessOn", v)} />
        <button onClick={onRun} disabled={loading} className="control-btn code-font px-3 text-xs uppercase tracking-widest">
          {loading ? "RUNNING" : "RUN PLAYGROUND"}
        </button>
      </div>

      <div className="border border-black p-3">
        <p className="panel-title mb-2">Output</p>
        {result ? (
          <pre className="code-font whitespace-pre-wrap text-sm leading-relaxed">{result.output}</pre>
        ) : (
          <p className="code-font text-xs">Execute to inspect behavior.</p>
        )}
      </div>
    </section>
  );
}

import { NextRequest, NextResponse } from "next/server";
import { runBehaviorScenario } from "@/.flue/agents/behavior";
import type { BehaviorInput, ScenarioKey } from "@/lib/types";

type Body = Partial<BehaviorInput> & {
  mode?: "compare" | "single";
};

function validate(body: Body): { ok: true; payload: BehaviorInput } | { ok: false; error: string } {
  if (!body.input || !body.provider || !body.sessionId) {
    return { ok: false, error: "Missing required fields: input, provider, sessionId" };
  }

  return {
    ok: true,
    payload: {
      input: body.input,
      provider: body.provider,
      sessionId: body.sessionId,
      memoryOn: Boolean(body.memoryOn),
      contextOn: Boolean(body.contextOn),
      harnessOn: Boolean(body.harnessOn)
    }
  };
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as Body;
    const checked = validate(body);
    if (!checked.ok) {
      return NextResponse.json({ error: checked.error }, { status: 400 });
    }

    const mode = body.mode ?? "single";

    if (mode === "compare") {
      const scenarios: Array<{ key: ScenarioKey; flags: Pick<BehaviorInput, "memoryOn" | "contextOn" | "harnessOn"> }> = [
        { key: "base", flags: { memoryOn: false, contextOn: false, harnessOn: false } },
        { key: "memory", flags: { memoryOn: true, contextOn: false, harnessOn: false } },
        { key: "context", flags: { memoryOn: false, contextOn: true, harnessOn: false } },
        { key: "harness", flags: { memoryOn: false, contextOn: false, harnessOn: true } }
      ];

      const runs = await Promise.all(
        scenarios.map((s) =>
          runBehaviorScenario(
            {
              ...checked.payload,
              ...s.flags
            },
            s.key
          )
        )
      );

      return NextResponse.json({ runs });
    }

    const run = await runBehaviorScenario(checked.payload, "custom");
    return NextResponse.json(run);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unknown server error" },
      { status: 500 }
    );
  }
}

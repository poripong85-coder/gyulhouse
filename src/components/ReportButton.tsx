"use client";

import { useState } from "react";
import { REPORT_REASONS } from "@/lib/categories";
import type { ReportReason, ReportTarget } from "@/lib/types";
import { chipClass, postJson, textButtonClass } from "./ui";

export function ReportButton({ targetType, targetId }: { targetType: ReportTarget; targetId: string }) {
  const [state, setState] = useState<"idle" | "asking" | "sending" | "done">("idle");
  const [error, setError] = useState<string | null>(null);

  async function send(reason: ReportReason) {
    setState("sending");
    const result = await postJson("/api/reports", { targetType, targetId, reason });
    setError(result.error ?? null);
    setState(result.error ? "asking" : "done");
  }

  if (state === "done") {
    return (
      <span role="status" className="font-hand text-[17px] text-ink-faint">
        신고했어요. 확인해 볼게요.
      </span>
    );
  }

  if (state === "idle") {
    return (
      <button type="button" onClick={() => setState("asking")} className={textButtonClass}>
        신고
      </button>
    );
  }

  return (
    <div role="group" aria-label="신고 이유" className="flex w-full flex-wrap items-center justify-center gap-2">
      <span className="font-hand text-[17px] text-ink-soft">{error ?? "어떤 점이 문제인가요?"}</span>
      {REPORT_REASONS.map((reason) => (
        <button
          key={reason.id}
          type="button"
          disabled={state === "sending"}
          onClick={() => send(reason.id)}
          className={chipClass(false)}
        >
          {reason.label}
        </button>
      ))}
      <button type="button" onClick={() => setState("idle")} className={textButtonClass}>
        닫기
      </button>
    </div>
  );
}

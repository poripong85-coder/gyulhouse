"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { ReportTarget } from "@/lib/types";
import { alertClass, postJson, primaryButtonClass, secondaryButtonClass } from "./ui";

type Action = "hide" | "dismiss" | "restore";

export function ModerationButtons({
  targetType,
  targetId,
  hidden,
}: {
  targetType: ReportTarget;
  targetId: string;
  hidden: boolean;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function act(action: Action) {
    setPending(true);
    const result = await postJson("/api/admin/moderate", { targetType, targetId, action });
    setPending(false);
    setError(result.error ?? null);
    router.refresh();
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {hidden ? (
        <button type="button" disabled={pending} onClick={() => act("restore")} className={secondaryButtonClass}>
          다시 보이기
        </button>
      ) : (
        <>
          <button type="button" disabled={pending} onClick={() => act("hide")} className={primaryButtonClass}>
            숨기기
          </button>
          <button type="button" disabled={pending} onClick={() => act("dismiss")} className={secondaryButtonClass}>
            문제없어요
          </button>
        </>
      )}
      {error && (
        <p role="alert" className={alertClass}>
          {error}
        </p>
      )}
    </div>
  );
}

"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { proposalKindLabel } from "@/lib/categories";
import { formatPrice, formatRelative } from "@/lib/format";
import type { ReceivedProposal } from "@/lib/types";
import { alertClass, postJson, primaryButtonClass, secondaryButtonClass } from "./ui";

/** 받은 제안 한 장. 수락하면 제안한 사람의 이메일이 보인다. */
export function ReceivedProposalCard({ proposal }: { proposal: ReceivedProposal }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function decide(status: "accepted" | "declined") {
    setPending(true);
    const result = await postJson(`/api/proposals/${proposal.id}`, { status }, "PATCH");
    setPending(false);
    setError(result.error ?? null);
    router.refresh();
  }

  return (
    <li className="flex flex-col gap-2 py-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <p className="font-hand text-xl font-bold">
          {proposal.builderName}{" "}
          <span className="text-[17px] font-normal text-ink-faint">
            {proposalKindLabel(proposal.kind)} · {formatRelative(proposal.createdAt)}
          </span>
        </p>
        <p className="font-hand text-lg font-bold text-tangerine-deep">{formatPrice(proposal.offer)}</p>
      </div>
      <p className="whitespace-pre-line text-[15px] leading-relaxed text-ink-soft">{proposal.plan}</p>

      {proposal.status === "pending" && (
        <div className="mt-1 flex flex-wrap items-center gap-2">
          <button type="button" disabled={pending} onClick={() => decide("accepted")} className={primaryButtonClass}>
            수락하고 이메일 보기
          </button>
          <button type="button" disabled={pending} onClick={() => decide("declined")} className={secondaryButtonClass}>
            거절하기
          </button>
        </div>
      )}
      {proposal.contact && (
        <p className="rounded-sketch-sm bg-leaf-soft px-4 py-3 text-[15px]">
          수락했어요. 이 주소로 연락해 보세요:{" "}
          <a href={`mailto:${proposal.contact}`} className="break-all font-bold underline underline-offset-4">
            {proposal.contact}
          </a>
        </p>
      )}
      {proposal.status === "declined" && <p className="font-hand text-lg text-ink-faint">거절했어요.</p>}
      {error && (
        <p role="alert" className={alertClass}>
          {error}
        </p>
      )}
    </li>
  );
}

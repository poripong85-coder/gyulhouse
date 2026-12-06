"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { PROPOSAL_KINDS } from "@/lib/categories";
import type { ProposalKind } from "@/lib/types";
import { Envelope, Tangerine } from "./characters";
import {
  alertClass,
  cardClass,
  chipClass,
  inputClass,
  labelClass,
  postJson,
  primaryButtonClass,
  secondaryButtonClass,
} from "./ui";

export function ProposalForm({ questionId }: { questionId: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [builderName, setBuilderName] = useState("");
  const [kind, setKind] = useState<ProposalKind>("content");
  const [plan, setPlan] = useState("");
  const [offer, setOffer] = useState("0");
  const [contact, setContact] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    const result = await postJson(`/api/questions/${questionId}/proposals`, {
      builderName,
      kind,
      plan,
      offer: Number(offer || 0),
      contact,
    });
    setSubmitting(false);

    if (result.error) {
      setError(result.error);
      return;
    }
    setSent(true);
    setOpen(false);
    setPlan("");
    router.refresh();
  }

  if (!open) {
    return (
      <div className={`flex flex-col items-center gap-3 px-6 py-8 text-center ${cardClass}`}>
        {sent ? <Tangerine className="w-24" arms="wave" /> : <Envelope className="w-24" />}
        <p className="font-hand text-2xl font-bold">
          {sent ? "제안을 보냈어요." : "이 질문으로 뭔가 만들고 싶다면."}
        </p>
        <p className="text-[15px] leading-relaxed text-ink-soft">
          {sent
            ? "질문 작성자가 확인하면 남겨 주신 이메일로 연락이 갈 거예요."
            : "콘텐츠, 제품, 리서치의 출발점으로 쓰고 싶다고 작성자에게 제안하세요. 금액을 걸 수도, 출처 표기만 약속할 수도 있어요."}
        </p>
        <button type="button" onClick={() => setOpen(true)} className={`${primaryButtonClass} mt-2 w-full`}>
          {sent ? "제안 하나 더 보내기" : "사용 제안 보내기"}
        </button>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className={`flex flex-col gap-5 p-5 ${cardClass}`}
    >
      <div className="flex items-center gap-3">
        <Envelope className="w-12" />
        <p className="font-hand text-2xl font-bold">사용 제안</p>
      </div>

      <label className={labelClass}>
        이름 또는 팀
        <input value={builderName} onChange={(e) => setBuilderName(e.target.value)} className={inputClass} />
      </label>

      <fieldset>
        <legend className="mb-2 font-hand text-lg font-bold">무엇을 만들 건가요</legend>
        <div className="flex flex-wrap gap-2">
          {PROPOSAL_KINDS.map((option) => (
            <button
              key={option.id}
              type="button"
              onClick={() => setKind(option.id)}
              aria-pressed={kind === option.id}
              className={chipClass(kind === option.id)}
            >
              {option.label}
            </button>
          ))}
        </div>
      </fieldset>

      <label className={labelClass}>
        계획
        <textarea
          value={plan}
          onChange={(e) => setPlan(e.target.value)}
          rows={3}
          placeholder="이 질문을 어떻게 쓰려는지 짧게 적어 주세요."
          className={inputClass}
        />
      </label>

      <label className={labelClass}>
        제안 금액 (원)
        <input
          value={offer}
          onChange={(e) => setOffer(e.target.value.replace(/[^0-9]/g, ""))}
          inputMode="numeric"
          className={inputClass}
        />
        <span className="font-sans text-xs font-normal text-ink-faint">
          0원이면 출처 표기 조건의 무상 사용 요청이에요.
        </span>
      </label>

      <label className={labelClass}>
        연락받을 이메일
        <input
          value={contact}
          onChange={(e) => setContact(e.target.value)}
          type="email"
          placeholder="질문 작성자에게만 보여요"
          className={inputClass}
        />
      </label>

      {error && (
        <p role="alert" className={alertClass}>
          {error}
        </p>
      )}

      <div className="flex gap-2">
        <button type="submit" disabled={submitting} className={`${primaryButtonClass} flex-1`}>
          {submitting ? "보내는 중…" : "제안 보내기"}
        </button>
        <button type="button" onClick={() => setOpen(false)} className={secondaryButtonClass}>
          취소
        </button>
      </div>
      <p className="text-xs text-ink-faint">MVP 단계라 결제는 연결되어 있지 않아요. 제안만 기록됩니다.</p>
    </form>
  );
}

"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { PROPOSAL_KINDS } from "@/lib/categories";
import { loginPath } from "@/lib/next-path";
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

export function ProposalForm({ questionId, loggedIn }: { questionId: string; loggedIn: boolean }) {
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
          {sent ? "제안을 보냈어요." : "이 질문으로 만들고 싶은 게 있나요?"}
        </p>
        <p className="text-[15px] leading-relaxed text-ink-soft">
          {sent
            ? "질문한 사람이 수락하면 남겨 주신 이메일로 연락이 갈 거예요. 답은 내 페이지에서 볼 수 있어요."
            : "글, 영상, 서비스로 만들고 싶다면 질문한 사람에게 먼저 알려 주세요. 사례비를 제안할 수도 있어요."}
        </p>
        {!loggedIn ? (
          <Link href={loginPath(`/questions/${questionId}`)} className={`${primaryButtonClass} mt-2 w-full`}>
            로그인하고 제안하기
          </Link>
        ) : sent ? (
          <Link href="/me" className={`${primaryButtonClass} mt-2 w-full`}>
            보낸 제안 보기
          </Link>
        ) : (
          <button type="button" onClick={() => setOpen(true)} className={`${primaryButtonClass} mt-2 w-full`}>
            제안하기
          </button>
        )}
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
        <p className="font-hand text-2xl font-bold">제안하기</p>
      </div>

      <label className={labelClass}>
        이름 또는 팀
        <input value={builderName} onChange={(e) => setBuilderName(e.target.value)} className={inputClass} />
      </label>

      <fieldset>
        <legend className="mb-2 font-hand text-lg font-bold">무엇으로 만들 건가요</legend>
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
        어떻게 쓰고 싶은지
        <textarea
          value={plan}
          onChange={(e) => setPlan(e.target.value)}
          rows={3}
          placeholder="예) 이 질문을 주제로 영상을 만들고 싶어요."
          className={inputClass}
        />
      </label>

      <label className={labelClass}>
        사례비 (원)
        <input
          value={offer}
          onChange={(e) => setOffer(e.target.value.replace(/[^0-9]/g, ""))}
          inputMode="numeric"
          className={inputClass}
        />
        <span className="font-sans text-xs font-normal text-ink-faint">
          없으면 0원으로 두세요. 그럴 땐 출처를 밝히고 쓰겠다는 뜻이에요.
        </span>
      </label>

      <label className={labelClass}>
        연락받을 이메일
        <input
          value={contact}
          onChange={(e) => setContact(e.target.value)}
          type="email"
          placeholder="name@example.com"
          className={inputClass}
        />
        <span className="font-sans text-xs font-normal text-ink-faint">
          질문한 사람이 수락했을 때만 그 사람에게 보여요.
        </span>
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
      <p className="text-xs text-ink-faint">아직 결제는 없어요. 제안만 전달돼요.</p>
    </form>
  );
}

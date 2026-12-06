"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { CATEGORIES } from "@/lib/categories";
import type { CategoryId } from "@/lib/types";
import { ToneDot } from "./ToneDot";
import { alertClass, cardClass, chipClass, inputClass, labelClass, postJson, primaryButtonClass } from "./ui";

export function AskForm({ initialTitle = "" }: { initialTitle?: string }) {
  const router = useRouter();
  const [title, setTitle] = useState(initialTitle);
  const [body, setBody] = useState("");
  const [category, setCategory] = useState<CategoryId | "">("");
  const [authorName, setAuthorName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    const result = await postJson<{ question: { id: string } }>("/api/questions", {
      title,
      body,
      category,
      authorName,
    });

    if (!result.data) {
      setSubmitting(false);
      setError(result.error ?? "질문을 올리지 못했습니다.");
      return;
    }
    router.push(`/questions/${result.data.question.id}`);
  }

  return (
    <form onSubmit={handleSubmit} className={`flex flex-col gap-6 p-6 ${cardClass}`}>
      <label className={labelClass}>
        질문
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="예) 동네 세탁소는 왜 아직도 전화로만 예약받을까?"
          className={inputClass}
        />
        <span className="font-sans text-xs font-normal text-ink-faint">{title.trim().length}/120자</span>
      </label>

      <label className={labelClass}>
        조금 더 설명 (선택)
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          rows={5}
          placeholder="왜 궁금해졌는지, 지금은 어떻게 해결하고 있는지 적어 주면 좋은 답이 더 잘 달려요."
          className={inputClass}
        />
      </label>

      <fieldset>
        <legend className="mb-2 font-hand text-lg font-bold">카테고리</legend>
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((option) => (
            <button
              key={option.id}
              type="button"
              onClick={() => setCategory(option.id)}
              aria-pressed={category === option.id}
              className={chipClass(category === option.id)}
            >
              <ToneDot tone={option.tone} />
              {option.label}
            </button>
          ))}
        </div>
      </fieldset>

      <label className={labelClass}>
        이름 (선택)
        <input
          value={authorName}
          onChange={(e) => setAuthorName(e.target.value)}
          placeholder="비우면 익명으로 올라가요"
          className={inputClass}
        />
      </label>

      {error && (
        <p role="alert" className={alertClass}>
          {error}
        </p>
      )}

      <button type="submit" disabled={submitting} className={`${primaryButtonClass} py-2.5`}>
        {submitting ? "올리는 중…" : "질문 올리기"}
      </button>
    </form>
  );
}

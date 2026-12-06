import Link from "next/link";
import { getCategory } from "@/lib/categories";
import { formatRelative } from "@/lib/format";
import type { QuestionView } from "@/lib/types";
import { Tangerine } from "./characters";
import { LikeButton } from "./LikeButton";
import { ToneDot } from "./ToneDot";
import { cardClass } from "./ui";

export function QuestionCard({ question }: { question: QuestionView }) {
  const category = getCategory(question.category);
  const answered = question.answerCount > 0;

  return (
    <Link
      href={`/questions/${question.id}`}
      className={`group flex flex-col gap-3 p-6 transition hover:-translate-y-0.5 hover:border-line ${cardClass}`}
    >
      <div className="flex items-start justify-between gap-3">
        <span className="flex items-center gap-2 pt-1 font-hand text-[17px] text-ink-faint">
          {category && <ToneDot tone={category.tone} />}
          {category?.label} · {formatRelative(question.createdAt)}
        </span>
        {/* 답이 달린 질문의 귤은 손을 흔들고, 아직이면 궁금한 얼굴 */}
        <Tangerine
          className="-mr-2 -mt-2 w-14 shrink-0 transition group-hover:-rotate-6"
          mood={answered ? "smile" : "curious"}
          arms={answered ? "wave" : "down"}
        />
      </div>

      <h3 className="-mt-3 font-hand text-[23px] font-bold leading-snug">{question.title}</h3>
      {question.body && <p className="line-clamp-2 text-[15px] leading-relaxed text-ink-soft">{question.body}</p>}

      <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-3">
        <LikeButton questionId={question.id} initialCount={question.likeCount} initialLiked={question.likedByMe} />
        <span className="font-hand text-[17px] text-ink-faint">
          답변 {question.answerCount}
          {question.proposalCount > 0 && (
            <span className="ml-2 font-bold text-tangerine-deep">제안 {question.proposalCount}</span>
          )}
        </span>
      </div>
    </Link>
  );
}

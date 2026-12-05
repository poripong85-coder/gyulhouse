import Link from "next/link";
import { getCategory, TONE_BG, toneOf } from "@/lib/categories";
import { formatRelative } from "@/lib/format";
import type { QuestionView } from "@/lib/types";
import { QuestionBubble } from "./characters";
import { LikeButton } from "./LikeButton";

export function QuestionCard({ question }: { question: QuestionView }) {
  const category = getCategory(question.category);
  // 답이 달린 질문은 웃고, 아직이면 궁금한 얼굴
  const mood = question.answerCount > 0 ? "smile" : "curious";

  return (
    <Link
      href={`/questions/${question.id}`}
      className={`group flex flex-col gap-4 rounded-3xl p-6 transition hover:-translate-y-0.5 ${TONE_BG[toneOf(question.category)]}`}
    >
      <div className="flex items-start justify-between gap-3">
        <span className="pt-1 text-[13px] text-ink-soft">
          {category?.label} · {formatRelative(question.createdAt)}
        </span>
        <QuestionBubble className="w-11 shrink-0 transition group-hover:-rotate-6" mood={mood} />
      </div>

      <h3 className="text-lg leading-snug tracking-tight text-ink">{question.title}</h3>
      {question.body && (
        <p className="line-clamp-2 text-sm leading-relaxed text-ink-soft">{question.body}</p>
      )}

      <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-2">
        <LikeButton
          questionId={question.id}
          initialCount={question.likeCount}
          initialLiked={question.likedByMe}
        />
        <span className="text-[13px] text-ink-soft">
          답변 {question.answerCount}
          {question.proposalCount > 0 && (
            <span className="ml-2 font-medium text-peach-deep">제안 {question.proposalCount}</span>
          )}
        </span>
      </div>
    </Link>
  );
}

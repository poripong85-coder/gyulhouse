import Link from "next/link";
import { redirect } from "next/navigation";
import { Envelope, ThinkingTangerine } from "@/components/characters";
import { DeleteButton } from "@/components/DeleteButton";
import { EmptyState } from "@/components/Poster";
import { ReceivedProposalCard } from "@/components/ReceivedProposalCard";
import { cardClass, textButtonClass } from "@/components/ui";
import { getUserId, isAdmin } from "@/lib/auth";
import { proposalKindLabel } from "@/lib/categories";
import { formatPrice, formatRelative } from "@/lib/format";
import { loginPath } from "@/lib/next-path";
import { listMyQuestions, listSentProposals } from "@/lib/proposals";
import type { ProposalStatus } from "@/lib/types";

export const dynamic = "force-dynamic";
export const metadata = { title: "내 페이지 · 질문상점" };

const SENT_STATUS: Record<ProposalStatus, string> = {
  pending: "아직 답을 기다리고 있어요.",
  accepted: "수락했어요. 남긴 이메일로 연락이 갈 거예요.",
  declined: "이번에는 함께하지 않기로 했어요.",
};

const linkClass = "font-bold text-tangerine-deep hover:underline";

export default async function MyPage() {
  const userId = await getUserId();
  if (!userId) redirect(loginPath("/me"));

  const [questions, sent] = await Promise.all([listMyQuestions(userId), listSentProposals(userId)]);

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-12 py-8 sm:py-12">
      <h1 className="hand-title text-[40px] sm:text-[46px]">내 페이지</h1>

      <section className="flex flex-col gap-4">
        <h2 className="hand-title text-[28px]">
          내 질문 <span className="text-ink-faint">{questions.length}</span>
        </h2>
        {questions.length === 0 ? (
          <EmptyState art={<ThinkingTangerine className="w-28" content="question" />} title="아직 올린 질문이 없어요.">
            <Link href="/ask" className={`font-hand text-lg ${linkClass}`}>
              질문하기
            </Link>
          </EmptyState>
        ) : (
          questions.map((question) => (
            <article key={question.id} className={`p-5 sm:p-6 ${cardClass}`}>
              <h3 className="font-hand text-[22px] font-bold leading-snug">
                {question.hidden ? (
                  question.title
                ) : (
                  <Link href={`/questions/${question.id}`} className="hover:text-tangerine-deep">
                    {question.title}
                  </Link>
                )}
              </h3>
              <p className="mt-1 font-hand text-lg text-ink-faint">
                {question.hidden
                  ? "신고를 확인해서 숨긴 질문이에요."
                  : `나도 궁금해요 ${question.likeCount} · 답변 ${question.answerCount} · ${formatRelative(question.createdAt)}`}
              </p>
              {question.received.length > 0 && (
                <div className="mt-4 border-t-[1.5px] border-dashed border-line/30 pt-4">
                  <h4 className="font-hand text-lg font-bold text-ink-soft">받은 제안 {question.received.length}</h4>
                  <ul className="flex flex-col divide-y divide-dashed divide-line/30">
                    {question.received.map((proposal) => (
                      <ReceivedProposalCard key={proposal.id} proposal={proposal} />
                    ))}
                  </ul>
                </div>
              )}
            </article>
          ))
        )}
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="hand-title text-[28px]">
          보낸 제안 <span className="text-ink-faint">{sent.length}</span>
        </h2>
        {sent.length === 0 ? (
          <EmptyState art={<Envelope className="w-20" />} title="아직 보낸 제안이 없어요.">
            <Link href="/insights" className={`font-hand text-lg ${linkClass}`}>
              아이디어 찾기
            </Link>
          </EmptyState>
        ) : (
          <ul className="flex flex-col gap-3">
            {sent.map((proposal) => (
              <li key={proposal.id} className={`flex flex-col gap-2 p-5 ${cardClass}`}>
                <Link
                  href={`/questions/${proposal.question.id}`}
                  className="font-hand text-xl font-bold leading-snug hover:text-tangerine-deep"
                >
                  {proposal.question.title}
                </Link>
                <p className="whitespace-pre-line text-[15px] leading-relaxed text-ink-soft">{proposal.plan}</p>
                <p className="font-hand text-lg text-ink-faint">
                  {proposalKindLabel(proposal.kind)} · {formatPrice(proposal.offer)} · {formatRelative(proposal.createdAt)}
                </p>
                <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                  <p className="font-hand text-lg font-bold">{SENT_STATUS[proposal.status]}</p>
                  <DeleteButton
                    url={`/api/proposals/${proposal.id}`}
                    {...(proposal.status === "pending" && { label: "제안 취소", ask: "이 제안을 취소할까요?" })}
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <footer className="flex flex-wrap items-baseline justify-between gap-3 border-t-[1.5px] border-dashed border-line/30 pt-5">
        <p className="font-hand text-[17px] text-ink-faint">
          회원번호 <span className="select-all font-sans text-sm">{userId}</span>
        </p>
        <div className="flex gap-4">
          {isAdmin(userId) && (
            <Link href="/admin" className={textButtonClass}>
              신고 확인
            </Link>
          )}
          <form action="/api/auth/logout" method="post">
            <button type="submit" className={textButtonClass}>
              로그아웃
            </button>
          </form>
        </div>
      </footer>
    </div>
  );
}

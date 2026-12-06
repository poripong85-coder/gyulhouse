import Link from "next/link";
import { notFound } from "next/navigation";
import { AnswerForm } from "@/components/AnswerForm";
import { OpenBook, ReadingTangerine, ThinkingTangerine } from "@/components/characters";
import { LikeButton } from "@/components/LikeButton";
import { Divider, EmptyState, Poster } from "@/components/Poster";
import { ProposalForm } from "@/components/ProposalForm";
import { ShareActions } from "@/components/ShareActions";
import { ToneDot } from "@/components/ToneDot";
import { cardClass } from "@/components/ui";
import { getCategory, proposalKindLabel } from "@/lib/categories";
import { formatPrice, formatRelative } from "@/lib/format";
import { getSiteUrl, withRef } from "@/lib/site";
import { getQuestion } from "@/lib/store";
import { getMyInvite, getVisitorId } from "@/lib/visitor";

export const dynamic = "force-dynamic";

interface Props {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: Props) {
  const { id } = await params;
  const question = getQuestion(id);
  return { title: question ? `${question.title} · 질문상점` : "질문상점" };
}

export default async function QuestionPage({ params }: Props) {
  const { id } = await params;
  const question = getQuestion(id, await getVisitorId());
  if (!question) notFound();

  const category = getCategory(question.category);
  const answered = question.answerCount > 0;
  const invite = await getMyInvite();
  const shareUrl = withRef(`${await getSiteUrl()}/questions/${question.id}`, invite?.code);
  const shareMessage = `이거 너도 궁금하지 않아?\n“${question.title}”\n궁금하면 '나도 궁금해요' 눌러 줘.`;

  return (
    <div className="flex flex-col gap-8">
      <Poster
        art={
          // 답이 달리면 책 읽는 귤, 아직이면 물음표를 띄운 귤
          answered ? (
            <ReadingTangerine className="w-36 sm:w-40" />
          ) : (
            <ThinkingTangerine className="w-36 sm:w-40" content="question" mood="curious" />
          )
        }
      >
        <Link
          href={`/?category=${question.category}`}
          className="flex items-center gap-2 font-hand text-lg text-ink-faint hover:text-ink"
        >
          {category && <ToneDot tone={category.tone} />}
          {category?.label}
        </Link>
        <h1 className="hand-title text-[34px] leading-snug sm:text-[44px]">{question.title}</h1>
        {question.body && (
          <p className="max-w-xl whitespace-pre-line text-base leading-relaxed text-ink-soft">{question.body}</p>
        )}
        <div className="mt-3 flex flex-wrap items-center justify-center gap-3">
          <LikeButton
            questionId={question.id}
            initialCount={question.likeCount}
            initialLiked={question.likedByMe}
            size="lg"
          />
          <ShareActions
            layout="inline"
            url={shareUrl}
            message={shareMessage}
            shareTitle={question.title}
            copyLabel="친구에게 물어보기"
          />
        </div>
        <p className="font-hand text-lg text-ink-faint">
          {question.authorName} · {formatRelative(question.createdAt)}
        </p>
      </Poster>

      <Divider />

      <div className="grid gap-10 lg:grid-cols-[1fr_340px]">
        <section className="flex min-w-0 flex-col gap-4">
          <h2 className="flex items-center gap-2 font-hand text-[28px] font-bold">
            <OpenBook className="w-9" />
            답변 <span className="text-ink-faint">{question.answerCount}</span>
          </h2>

          {question.answers.length === 0 ? (
            <EmptyState art={<ThinkingTangerine className="w-28" />} title="아직 답이 없어요.">
              첫 생각을 남겨 주세요.
            </EmptyState>
          ) : (
            <ul className="flex flex-col gap-3">
              {question.answers.map((answer) => (
                <li key={answer.id} className={`p-5 ${cardClass}`}>
                  <p className="whitespace-pre-line text-base leading-relaxed">{answer.body}</p>
                  <p className="mt-3 font-hand text-[17px] text-ink-faint">
                    {answer.authorName} · {formatRelative(answer.createdAt)}
                  </p>
                </li>
              ))}
            </ul>
          )}

          <AnswerForm questionId={question.id} />
        </section>

        <aside className="flex flex-col gap-6 lg:sticky lg:top-6 lg:self-start">
          <ProposalForm questionId={question.id} />

          <section className="flex flex-col gap-3">
            <h2 className="font-hand text-xl font-bold">
              이 질문을 가져가려는 사람들 <span className="text-ink-faint">{question.proposalCount}</span>
            </h2>
            {question.proposals.length === 0 ? (
              <p className="font-hand text-lg text-ink-faint">아직 없어요. 먼저 제안해 보세요.</p>
            ) : (
              <ul className="flex flex-col gap-2">
                {question.proposals.map((proposal) => (
                  <li key={proposal.id} className={`p-4 text-[15px] ${cardClass}`}>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-hand text-lg font-bold">{proposal.builderName}</span>
                      <span className="rounded-full bg-tangerine-soft px-2.5 font-hand text-base font-bold text-ink-soft">
                        {proposalKindLabel(proposal.kind)}
                      </span>
                    </div>
                    <p className="mt-1 leading-relaxed text-ink-soft">{proposal.plan}</p>
                    <p className="mt-2 font-hand text-lg font-bold text-tangerine-deep">{formatPrice(proposal.offer)}</p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}

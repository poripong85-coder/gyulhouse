import Link from "next/link";
import { notFound } from "next/navigation";
import { AnswerForm } from "@/components/AnswerForm";
import { Note, QuestionBubble, Tangerine } from "@/components/characters";
import { LikeButton } from "@/components/LikeButton";
import { EmptyState, Poster } from "@/components/Poster";
import { ProposalForm } from "@/components/ProposalForm";
import { ShareActions } from "@/components/ShareActions";
import { getCategory, proposalKindLabel, toneOf } from "@/lib/categories";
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
    <div className="flex flex-col gap-10">
      <Poster
        tone={toneOf(question.category)}
        art={
          <div className="flex items-start">
            <Tangerine className="mt-10 w-28 sm:mt-12 sm:w-32" mood={answered ? "smile" : "curious"} />
            <QuestionBubble face={false} className="-ml-3 w-14 sm:w-16" />
          </div>
        }
      >
        <Link
          href={`/?category=${question.category}`}
          className="rounded-full bg-paper-card/70 px-3 py-1 text-[13px] text-ink-soft hover:text-ink"
        >
          {category?.label}
        </Link>
        <h1 className="text-[26px] leading-snug tracking-tight sm:text-[34px]">{question.title}</h1>
        {question.body && (
          <p className="whitespace-pre-line text-[15px] leading-relaxed text-ink-soft">{question.body}</p>
        )}
        <div className="mt-2 flex flex-wrap items-center justify-center gap-3">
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
        <p className="text-sm text-ink-soft">
          {question.authorName} · {formatRelative(question.createdAt)}
        </p>
      </Poster>

      <div className="grid gap-10 lg:grid-cols-[1fr_340px]">
        <section className="flex min-w-0 flex-col gap-4">
          <h2 className="flex items-center gap-2 text-xl tracking-tight">
            <Note className="w-8" />
            답변 <span className="text-ink-faint">{question.answerCount}</span>
          </h2>

          {question.answers.length === 0 ? (
            <EmptyState art={<Note className="w-20" />} title="아직 답이 없어요.">
              첫 생각을 남겨 주세요.
            </EmptyState>
          ) : (
            <ul className="flex flex-col gap-3">
              {question.answers.map((answer) => (
                <li
                  key={answer.id}
                  className="rounded-3xl border-[1.5px] border-paper-line bg-paper-card p-5"
                >
                  <p className="whitespace-pre-line text-[15px] leading-relaxed">{answer.body}</p>
                  <p className="mt-3 text-[13px] text-ink-faint">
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
            <h2 className="text-[15px] font-medium">
              이 질문을 가져가려는 사람들 <span className="text-ink-faint">{question.proposalCount}</span>
            </h2>
            {question.proposals.length === 0 ? (
              <p className="text-sm text-ink-soft">아직 없어요. 먼저 제안해 보세요.</p>
            ) : (
              <ul className="flex flex-col gap-2">
                {question.proposals.map((proposal) => (
                  <li
                    key={proposal.id}
                    className="rounded-2xl border-[1.5px] border-paper-line bg-paper-card p-4 text-sm"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium">{proposal.builderName}</span>
                      <span className="rounded-full bg-pastel-cream px-2.5 py-0.5 text-xs text-ink-soft">
                        {proposalKindLabel(proposal.kind)}
                      </span>
                    </div>
                    <p className="mt-2 leading-relaxed text-ink-soft">{proposal.plan}</p>
                    <p className="mt-2 text-[13px] font-medium text-peach-deep">{formatPrice(proposal.offer)}</p>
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

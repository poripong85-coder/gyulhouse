import Link from "next/link";
import { notFound } from "next/navigation";
import { AnswerForm } from "@/components/AnswerForm";
import { DeleteButton } from "@/components/DeleteButton";
import { Envelope, OpenBook, ReadingTangerine, ThinkingTangerine } from "@/components/characters";
import { LikeButton } from "@/components/LikeButton";
import { Divider, EmptyState, Poster } from "@/components/Poster";
import { ProposalForm } from "@/components/ProposalForm";
import { ReportButton } from "@/components/ReportButton";
import { ShareActions } from "@/components/ShareActions";
import { ToneDot } from "@/components/ToneDot";
import { cardClass, primaryButtonClass } from "@/components/ui";
import { getCategory, proposalKindLabel } from "@/lib/categories";
import { formatPrice, formatRelative } from "@/lib/format";
import { getSiteUrl, withRef } from "@/lib/site";
import { getQuestion, getQuestionTitle } from "@/lib/questions";
import { getMyInvite, getViewer } from "@/lib/visitor";

export const dynamic = "force-dynamic";

interface Props {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: Props) {
  const { id } = await params;
  const title = await getQuestionTitle(id);
  return { title: title ? `${title} · 질문상점` : "질문상점" };
}

export default async function QuestionPage({ params }: Props) {
  const { id } = await params;
  const viewer = await getViewer();
  const question = await getQuestion(id, viewer);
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
        <div className="flex flex-wrap items-baseline justify-center gap-x-3 gap-y-2">
          <p className="font-hand text-lg text-ink-faint">
            {question.authorName} · {formatRelative(question.createdAt)}
          </p>
          {question.mine ? (
            <DeleteButton
              url={`/api/questions/${question.id}`}
              ask="정말 지울까요? 달린 답변과 제안도 함께 지워져요."
              redirectTo="/me"
            />
          ) : (
            <ReportButton targetType="question" targetId={question.id} />
          )}
        </div>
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
                  <div className="mt-3 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-2">
                    <p className="font-hand text-[17px] text-ink-faint">
                      {answer.authorName} · {formatRelative(answer.createdAt)}
                    </p>
                    {answer.mine ? (
                      <DeleteButton url={`/api/answers/${answer.id}`} />
                    ) : (
                      <ReportButton targetType="answer" targetId={answer.id} />
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}

          <AnswerForm questionId={question.id} />
        </section>

        <aside className="flex flex-col gap-6 lg:sticky lg:top-6 lg:self-start">
          {question.mine ? (
            <div className={`flex flex-col items-center gap-3 px-6 py-8 text-center ${cardClass}`}>
              <Envelope className="w-24" />
              <p className="font-hand text-2xl font-bold">
                {question.proposalCount > 0 ? "제안이 왔어요." : "지금은 제안이 없어요."}
              </p>
              <p className="text-[15px] leading-relaxed text-ink-soft">
                {question.proposalCount > 0
                  ? "내 페이지에서 볼 수 있어요."
                  : "제안이 오면 내 페이지에서 볼 수 있어요."}
              </p>
              <Link href="/me" className={`${primaryButtonClass} mt-2 w-full`}>
                내 페이지로 가기
              </Link>
            </div>
          ) : (
            <ProposalForm questionId={question.id} loggedIn={Boolean(viewer.userId)} />
          )}

          <section className="flex flex-col gap-3">
            <h2 className="font-hand text-xl font-bold">
              이 질문으로 만들고 싶은 사람 <span className="text-ink-faint">{question.proposalCount}</span>
            </h2>
            {question.proposals.length === 0 ? (
              <p className="font-hand text-lg text-ink-faint">아직 없어요.</p>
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
                    <div className="mt-2 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-2">
                      <p className="font-hand text-lg font-bold text-tangerine-deep">{formatPrice(proposal.offer)}</p>
                      {!proposal.mine && <ReportButton targetType="proposal" targetId={proposal.id} />}
                    </div>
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

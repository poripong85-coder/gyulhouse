import Link from "next/link";
import { BrowseControls } from "@/components/BrowseControls";
import { Buddy, Mailbox, QuestionBubble, Sprout } from "@/components/characters";
import { InviteSection } from "@/components/InviteSection";
import { EmptyState, Poster } from "@/components/Poster";
import { QuestionCard } from "@/components/QuestionCard";
import { primaryButtonClass, secondaryButtonClass } from "@/components/ui";
import { getCategory, getSort } from "@/lib/categories";
import { listQuestions } from "@/lib/store";
import { getVisitorId } from "@/lib/visitor";

export const dynamic = "force-dynamic";

interface Props {
  searchParams: Promise<{ category?: string; q?: string; sort?: string }>;
}

function HeroArt() {
  return (
    <div className="relative flex items-end gap-2 sm:gap-4">
      <Sprout className="absolute -left-12 bottom-0 w-9 sm:-left-16 sm:w-12" />
      <Buddy className="w-16 sm:w-24" />
      <div className="flex flex-col items-center">
        <QuestionBubble face={false} className="mb-2 w-14 translate-x-6 sm:w-20" />
        <Buddy className="w-24 sm:w-36" mood="curious" />
      </div>
      <Buddy className="w-14 sm:w-20" mood="smile" />
    </div>
  );
}

export default async function HomePage({ searchParams }: Props) {
  const { category, q, sort: rawSort } = await searchParams;
  const activeCategory = getCategory(category)?.id;
  const sort = getSort(rawSort);
  const results = listQuestions({
    category: activeCategory,
    query: q,
    sort,
    visitorId: await getVisitorId(),
  });

  return (
    <div className="flex flex-col gap-12">
      <Poster tone="cream" art={<HeroArt />}>
        <h1 className="text-[28px] leading-snug tracking-tight sm:text-[40px]">
          나만 궁금한 게 아니었어요.
        </h1>
        <p className="max-w-lg text-[15px] leading-relaxed text-ink-soft">
          궁금한 걸 올리면, 같은 게 궁금한 사람들이 &lsquo;나도 궁금해요&rsquo;를 누르고 아는 사람이
          답을 답니다. 그 질문으로 콘텐츠나 사업을 시작하고 싶은 사람은 작성자에게 제안을 보내요.
        </p>
        <div className="mt-3 flex flex-wrap justify-center gap-2">
          <Link href="/ask" className={primaryButtonClass}>
            질문 올리기
          </Link>
          <Link href="/insights" className={secondaryButtonClass}>
            만들 거리 찾는 중이라면
          </Link>
        </div>
      </Poster>

      <BrowseControls activeCategory={activeCategory} query={q} sort={sort} />

      <section className="-mt-4">
        <p className="mb-4 text-sm text-ink-faint">{results.length}개의 질문</p>

        {results.length === 0 ? (
          <EmptyState art={<Mailbox className="w-28" flag={false} />} title="아직 이런 질문은 없어요.">
            처음 묻는 사람이 되어 보세요.{" "}
            <Link href="/ask" className="font-medium text-peach-deep hover:underline">
              질문하기
            </Link>
          </EmptyState>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {results.map((question) => (
              <QuestionCard key={question.id} question={question} />
            ))}
          </div>
        )}
      </section>

      <InviteSection />
    </div>
  );
}

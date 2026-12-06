import Link from "next/link";
import { BrowseControls } from "@/components/BrowseControls";
import { ShopScene, ThinkingTangerine } from "@/components/characters";
import { InviteSection } from "@/components/InviteSection";
import { Divider, EmptyState, Poster } from "@/components/Poster";
import { QuestionCard } from "@/components/QuestionCard";
import { primaryButtonClass } from "@/components/ui";
import { getCategory, getSort } from "@/lib/categories";
import { listQuestions } from "@/lib/store";
import { getVisitorId } from "@/lib/visitor";

export const dynamic = "force-dynamic";

interface Props {
  searchParams: Promise<{ category?: string; q?: string; sort?: string }>;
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
    <div className="flex flex-col gap-8">
      <Poster art={<ShopScene className="w-[280px] sm:w-[380px]" question />}>
        <h1 className="hand-title text-[40px] leading-tight sm:text-[50px]">무엇이 궁금한가요?</h1>
        <p className="font-hand text-[21px] leading-relaxed text-ink-soft sm:text-[22px]">
          궁금한 걸 올리면 같은 게 궁금한 사람과 답을 아는 사람이 모여요.
        </p>
        {/* 첫 화면에서 바로 질문을 적고, 나머지는 질문하기 화면에서 마저 고른다 */}
        <form action="/ask" className="mt-3 flex w-full max-w-xl gap-2">
          <label htmlFor="quick-ask" className="sr-only">
            질문
          </label>
          <input
            id="quick-ask"
            name="title"
            placeholder="예) 혼밥하기 편한 식당은 어떻게 찾아요?"
            className="w-full rounded-full border-[1.5px] border-line/35 bg-paper-card px-5 py-2.5 text-base outline-none transition placeholder:text-ink-faint focus:border-line"
          />
          <button type="submit" className={`${primaryButtonClass} shrink-0`}>
            질문하기
          </button>
        </form>
      </Poster>

      <Divider />

      <section className="flex flex-col gap-6">
        <h2 className="hand-title text-[32px]">다른 사람들은 이런 게 궁금해요</h2>
        <BrowseControls activeCategory={activeCategory} query={q} sort={sort} />

        <div>
          <p className="mb-4 font-hand text-lg text-ink-faint">{results.length}개의 질문</p>

          {results.length === 0 ? (
            <EmptyState art={<ThinkingTangerine className="w-32" />} title="아직 이런 질문은 없어요.">
              처음 묻는 사람이 되어 보세요.{" "}
              <Link href="/ask" className="font-hand text-lg font-bold text-tangerine-deep hover:underline">
                질문하기
              </Link>
            </EmptyState>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2">
              {results.map((question) => (
                <QuestionCard key={question.id} question={question} />
              ))}
            </div>
          )}
        </div>
      </section>

      <InviteSection />
    </div>
  );
}

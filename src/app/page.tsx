import Link from "next/link";
import { BrowseControls } from "@/components/BrowseControls";
import { ReadingTangerine, ShopScene, ThinkingTangerine, WritingTangerine } from "@/components/characters";
import { InviteSection } from "@/components/InviteSection";
import { Divider, EmptyState, Poster } from "@/components/Poster";
import { QuestionCard } from "@/components/QuestionCard";
import { primaryButtonClass, secondaryButtonClass } from "@/components/ui";
import { getCategory, getSort } from "@/lib/categories";
import { listQuestions } from "@/lib/store";
import { getVisitorId } from "@/lib/visitor";

export const dynamic = "force-dynamic";

interface Props {
  searchParams: Promise<{ category?: string; q?: string; sort?: string }>;
}

const ROLES = [
  { art: <ThinkingTangerine className="h-24 sm:h-28" content="question" />, title: "궁금한 걸 묻고", text: "사소해도 괜찮아요." },
  { art: <ReadingTangerine className="h-24 sm:h-28" />, title: "아는 걸 답하고", text: "경험 한 줄이면 충분해요." },
  { art: <WritingTangerine className="h-24 sm:h-28" />, title: "질문으로 만들어요", text: "콘텐츠도, 사업도." },
];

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
    <div className="flex flex-col gap-10">
      <Poster art={<ShopScene className="w-[300px] sm:w-[420px]" question />}>
        <h1 className="hand-title text-[40px] leading-tight sm:text-[52px]">나만 궁금한 게 아니었어요.</h1>
        <p className="font-hand text-[21px] leading-relaxed text-ink-soft sm:text-2xl">
          궁금한 걸 올리면, 같은 게 궁금한 사람들이 모여요.
          <br className="hidden sm:inline" />{" "}
          아는 사람은 답을 달고, 누군가는 그 질문으로 무언가를 만들어요.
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

      <section aria-label="질문상점에서 할 수 있는 일" className="grid grid-cols-3 gap-2 text-center sm:gap-6">
        {ROLES.map((role) => (
          <div key={role.title} className="flex flex-col items-center gap-2">
            <div className="flex h-24 items-end sm:h-28">{role.art}</div>
            <p className="font-hand text-base font-bold leading-tight sm:text-2xl">{role.title}</p>
            <p className="hidden font-hand text-lg text-ink-faint sm:block">{role.text}</p>
          </div>
        ))}
      </section>

      <Divider className="my-4" />

      <section className="flex flex-col gap-6">
        <h2 className="hand-title text-[32px]">요즘 궁금한 것들</h2>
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

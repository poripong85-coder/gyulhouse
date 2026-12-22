import Link from "next/link";
import { ThinkingTangerine } from "@/components/characters";
import { Divider, Poster } from "@/components/Poster";
import { ToneDot } from "@/components/ToneDot";
import { cardClass } from "@/components/ui";
import { getCategory } from "@/lib/categories";
import { getInsights } from "@/lib/questions";
import type { QuestionView } from "@/lib/types";

export const dynamic = "force-dynamic";
export const metadata = { title: "아이디어 찾기 · 질문상점" };

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className={`p-5 ${cardClass}`}>
      <p className="font-hand text-lg text-ink-faint">{label}</p>
      <p className="font-hand text-[40px] font-bold leading-none tabular-nums">{value.toLocaleString("ko-KR")}</p>
    </div>
  );
}

function RankList({ items, empty }: { items: QuestionView[]; empty: string }) {
  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 rounded-sketch border-[1.5px] border-dashed border-line/40 p-8 font-hand text-lg text-ink-faint">
        <ThinkingTangerine className="w-24" />
        {empty}
      </div>
    );
  }

  return (
    <ol className={`flex flex-col divide-y divide-dashed divide-line/30 overflow-hidden ${cardClass}`}>
      {items.map((item, index) => (
        <li key={item.id}>
          <Link href={`/questions/${item.id}`} className="flex items-start gap-4 p-4 transition hover:bg-tangerine-soft/50">
            <span className="w-5 shrink-0 font-hand text-xl font-bold text-ink-faint tabular-nums">{index + 1}</span>
            <span className="min-w-0 flex-1 font-hand text-xl leading-snug">{item.title}</span>
            <span className="shrink-0 font-hand text-xl font-bold text-tangerine-deep tabular-nums">{item.likeCount}</span>
          </Link>
        </li>
      ))}
    </ol>
  );
}

export default async function InsightsPage() {
  const insights = await getInsights();
  const maxLikes = Math.max(1, ...insights.categories.map((entry) => entry.likes));

  return (
    <div className="flex flex-col gap-10">
      <Poster art={<ThinkingTangerine className="w-40 sm:w-44" />}>
        <h1 className="hand-title text-[38px] leading-snug sm:text-[46px]">많은 사람이 궁금해하는 것들</h1>
        <p className="font-hand text-[21px] leading-relaxed text-ink-soft sm:text-[22px]">
          글, 영상, 서비스로 만들 거리를 찾고 있다면 여기서 시작해 보세요.
          <br className="hidden sm:inline" />{" "}
          &lsquo;나도 궁금해요&rsquo;가 많을수록 원하는 사람이 많다는 뜻이에요.
        </p>
      </Poster>

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="질문" value={insights.totals.questions} />
        <Stat label="나도 궁금해요" value={insights.totals.likes} />
        <Stat label="답변" value={insights.totals.answers} />
        <Stat label="제안" value={insights.totals.proposals} />
      </section>

      <Divider />

      <div className="grid gap-10 lg:grid-cols-2">
        <section className="flex flex-col gap-3">
          <div>
            <h2 className="hand-title text-[28px]">아직 제안이 없는 질문</h2>
            <p className="font-hand text-lg text-ink-faint">궁금한 사람은 많은데 아직 아무도 만들겠다고 하지 않았어요.</p>
          </div>
          <RankList items={insights.untapped} empty="모든 질문에 제안이 들어와 있어요." />
        </section>

        <section className="flex flex-col gap-3">
          <div>
            <h2 className="hand-title text-[28px]">답이 없는 질문</h2>
            <p className="font-hand text-lg text-ink-faint">아직 아무도 답하지 못한 질문이에요.</p>
          </div>
          <RankList items={insights.unanswered} empty="모든 질문에 답이 달려 있어요." />
        </section>
      </div>

      <section className="flex flex-col gap-3">
        <h2 className="hand-title text-[28px]">카테고리별 궁금해요</h2>
        <ul className={`flex flex-col gap-3 p-5 ${cardClass}`}>
          {insights.categories.map((entry) => {
            const category = getCategory(entry.category);
            return (
              <li key={entry.category} className="grid grid-cols-[6.5rem_1fr_auto] items-center gap-3">
                <Link
                  href={`/?category=${entry.category}`}
                  className="flex items-center gap-2 truncate font-hand text-lg font-bold hover:text-tangerine-deep"
                >
                  {category && <ToneDot tone={category.tone} />}
                  {category?.label}
                </Link>
                <span className="h-3 overflow-hidden rounded-full border-[1.5px] border-line/40 bg-paper">
                  <span
                    className="block h-full rounded-full bg-tangerine"
                    style={{ width: `${(entry.likes / maxLikes) * 100}%` }}
                  />
                </span>
                <span className="font-hand text-lg text-ink-faint tabular-nums">
                  {entry.likes} · 질문 {entry.questions}
                </span>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}

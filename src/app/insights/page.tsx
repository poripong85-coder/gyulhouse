import Link from "next/link";
import { Bulb, Mailbox } from "@/components/characters";
import { Poster } from "@/components/Poster";
import { ToneDot } from "@/components/ToneDot";
import { getCategory, TONE_BG } from "@/lib/categories";
import { getInsights } from "@/lib/store";
import type { QuestionView, Tone } from "@/lib/types";

export const dynamic = "force-dynamic";
export const metadata = { title: "빌더 인사이트 · 질문상점" };

function Stat({ label, value, tone }: { label: string; value: number; tone: Tone }) {
  return (
    <div className={`rounded-3xl p-5 ${TONE_BG[tone]}`}>
      <p className="text-[13px] text-ink-soft">{label}</p>
      <p className="mt-1 text-[28px] tracking-tight tabular-nums">{value.toLocaleString("ko-KR")}</p>
    </div>
  );
}

function RankList({ items, empty }: { items: QuestionView[]; empty: string }) {
  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-3xl border-[1.5px] border-dashed border-paper-line p-8 text-sm text-ink-soft">
        <Mailbox className="w-20" flag={false} />
        {empty}
      </div>
    );
  }

  return (
    <ol className="flex flex-col divide-y-[1.5px] divide-paper-line overflow-hidden rounded-3xl border-[1.5px] border-paper-line bg-paper-card">
      {items.map((item, index) => (
        <li key={item.id}>
          <Link href={`/questions/${item.id}`} className="flex items-start gap-4 p-4 transition hover:bg-pastel-cream/60">
            <span className="w-5 shrink-0 text-sm text-ink-faint tabular-nums">{index + 1}</span>
            <span className="min-w-0 flex-1 text-[15px] leading-snug">{item.title}</span>
            <span className="shrink-0 text-sm font-medium text-peach-deep tabular-nums">{item.likeCount}</span>
          </Link>
        </li>
      ))}
    </ol>
  );
}

export default function InsightsPage() {
  const insights = getInsights();
  const maxLikes = Math.max(1, ...insights.categories.map((entry) => entry.likes));

  return (
    <div className="flex flex-col gap-12">
      <Poster tone="sky" art={<Bulb className="w-24 sm:w-28" />}>
        <h1 className="text-[28px] tracking-tight sm:text-4xl">만들 거리는 질문 속에 있어요.</h1>
        <p className="text-[15px] leading-relaxed text-ink-soft">
          콘텐츠를 만들거나 창업 아이템을 찾는 사람을 위한 화면이에요. &lsquo;나도 궁금해요&rsquo; 수는
          같은 걸 궁금해하는 사람의 수, 곧 수요의 신호입니다.
        </p>
      </Poster>

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="질문" value={insights.totals.questions} tone="cream" />
        <Stat label="나도 궁금해요" value={insights.totals.likes} tone="sage" />
        <Stat label="답변" value={insights.totals.answers} tone="sky" />
        <Stat label="사용 제안" value={insights.totals.proposals} tone="cream" />
      </section>

      <div className="grid gap-10 lg:grid-cols-2">
        <section className="flex flex-col gap-3">
          <div>
            <h2 className="text-xl tracking-tight">아직 아무도 가져가지 않은 질문</h2>
            <p className="mt-1 text-sm text-ink-soft">궁금한 사람은 많은데 사용 제안이 0건이에요.</p>
          </div>
          <RankList items={insights.untapped} empty="모든 질문에 제안이 들어와 있어요." />
        </section>

        <section className="flex flex-col gap-3">
          <div>
            <h2 className="text-xl tracking-tight">답이 없는 질문</h2>
            <p className="mt-1 text-sm text-ink-soft">기존 해법이 없다는 신호일 수 있어요.</p>
          </div>
          <RankList items={insights.unanswered} empty="모든 질문에 답이 달려 있어요." />
        </section>
      </div>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl tracking-tight">카테고리별 궁금해요</h2>
        <ul className="flex flex-col gap-3 rounded-3xl border-[1.5px] border-paper-line bg-paper-card p-5">
          {insights.categories.map((entry) => {
            const category = getCategory(entry.category);
            return (
              <li key={entry.category} className="grid grid-cols-[6.5rem_1fr_auto] items-center gap-3 text-sm">
                <Link href={`/?category=${entry.category}`} className="flex items-center gap-2 truncate hover:text-peach-deep">
                  {category && <ToneDot tone={category.tone} />}
                  {category?.label}
                </Link>
                <span className="h-3 overflow-hidden rounded-full border-[1.5px] border-paper-line bg-paper">
                  <span
                    className="block h-full rounded-full bg-taupe-light"
                    style={{ width: `${(entry.likes / maxLikes) * 100}%` }}
                  />
                </span>
                <span className="text-ink-soft tabular-nums">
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

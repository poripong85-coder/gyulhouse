import Link from "next/link";
import { notFound } from "next/navigation";
import { ModerationButtons } from "@/components/ModerationButtons";
import { cardClass } from "@/components/ui";
import { getUserId, isAdmin } from "@/lib/auth";
import { reportReasonLabel } from "@/lib/categories";
import { listHidden, listOpenReports, type ModerationItem } from "@/lib/reports";
import type { ReportTarget } from "@/lib/types";

export const dynamic = "force-dynamic";
export const metadata = { title: "신고 확인 · 질문상점" };

const TYPE_LABEL: Record<ReportTarget, string> = { question: "질문", answer: "답변", proposal: "제안" };

function Items({ items, hidden, empty }: { items: ModerationItem[]; hidden: boolean; empty: string }) {
  if (items.length === 0) return <p className="font-hand text-lg text-ink-faint">{empty}</p>;

  return (
    <ul className="flex flex-col gap-3">
      {items.map((item) => (
        <li key={`${item.type}:${item.id}`} className={`flex flex-col gap-3 p-5 ${cardClass}`}>
          <p className="font-hand text-lg text-ink-faint">
            {TYPE_LABEL[item.type]} · {item.authorName}
            {item.reasons.length > 0 &&
              ` · 신고 ${item.reasons.length} (${[...new Set(item.reasons)].map(reportReasonLabel).join(", ")})`}
          </p>
          <p className="whitespace-pre-line break-words text-[15px] leading-relaxed">{item.text}</p>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <ModerationButtons targetType={item.type} targetId={item.id} hidden={hidden} />
            <Link href={`/questions/${item.questionId}`} className="font-hand text-lg font-bold text-tangerine-deep hover:underline">
              질문 보기
            </Link>
          </div>
        </li>
      ))}
    </ul>
  );
}

export default async function AdminPage() {
  if (!isAdmin(await getUserId())) notFound();
  const [open, hidden] = await Promise.all([listOpenReports(), listHidden()]);

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-10 py-8 sm:py-12">
      <section className="flex flex-col gap-4">
        <h1 className="hand-title text-[40px]">신고 확인</h1>
        <Items items={open} hidden={false} empty="확인할 신고가 없어요." />
      </section>
      <section className="flex flex-col gap-4">
        <h2 className="hand-title text-[28px]">숨긴 글</h2>
        <Items items={hidden} hidden empty="숨긴 글이 없어요." />
      </section>
    </div>
  );
}

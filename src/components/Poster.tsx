import { TONE_BG } from "@/lib/categories";
import type { Tone } from "@/lib/types";

/**
 * 레퍼런스 카드처럼 파스텔 배경 가운데에 그림을 두고, 아래에 한 줄 캡션을 둔다.
 */
export function Poster({
  tone,
  art,
  children,
  className = "",
}: {
  tone: Tone;
  art: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`flex flex-col items-center gap-8 rounded-[28px] px-5 py-12 text-center sm:py-16 ${TONE_BG[tone]} ${className}`}
    >
      <div className="flex items-end justify-center">{art}</div>
      <div className="flex max-w-2xl flex-col items-center gap-3">{children}</div>
    </section>
  );
}

/** 그림 아래 빈 상태 안내 */
export function EmptyState({ art, title, children }: { art: React.ReactNode; title: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-4 rounded-3xl border-[1.5px] border-dashed border-paper-line px-6 py-12 text-center">
      {art}
      <p className="text-lg tracking-tight">{title}</p>
      {children && <div className="text-sm text-ink-soft">{children}</div>}
    </div>
  );
}

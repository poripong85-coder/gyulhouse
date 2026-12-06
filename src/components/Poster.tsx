import { Squiggle } from "./characters";

/**
 * 레퍼런스처럼 넉넉한 여백 가운데에 그림을 두고, 아래에 손글씨 제목과 짧은 글을 둔다.
 */
export function Poster({
  art,
  children,
  className = "",
}: {
  art: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={`flex flex-col items-center gap-7 px-2 py-10 text-center sm:py-14 ${className}`}>
      <div className="flex items-end justify-center">{art}</div>
      <div className="flex max-w-2xl flex-col items-center gap-3">{children}</div>
    </section>
  );
}

/** 손으로 그은 구분선 */
export function Divider({ className = "" }: { className?: string }) {
  return <Squiggle className={`h-2.5 w-full ${className}`} />;
}

/** 그림 아래 빈 상태 안내 */
export function EmptyState({ art, title, children }: { art: React.ReactNode; title: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-sketch border-[1.5px] border-dashed border-line/40 px-6 py-10 text-center">
      {art}
      <p className="font-hand text-2xl font-bold">{title}</p>
      {children && <div className="text-[15px] text-ink-soft">{children}</div>}
    </div>
  );
}

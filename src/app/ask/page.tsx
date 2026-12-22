import { AskForm } from "@/components/AskForm";
import { WritingTangerine } from "@/components/characters";
import { LoginOptions } from "@/components/LoginOptions";
import { Poster } from "@/components/Poster";
import { cardClass } from "@/components/ui";
import { getUserId } from "@/lib/auth";

export const metadata = { title: "질문하기 · 질문상점" };

interface Props {
  searchParams: Promise<{ title?: string }>;
}

export default async function AskPage({ searchParams }: Props) {
  const title = (await searchParams).title?.trim().slice(0, 120) ?? "";
  const userId = await getUserId();

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4">
      <Poster art={<WritingTangerine className="w-48 sm:w-56" />}>
        <h1 className="hand-title text-[40px] sm:text-[46px]">무엇이 궁금한가요?</h1>
        <p className="font-hand text-[21px] leading-relaxed text-ink-soft sm:text-[22px]">사소한 것도 괜찮아요.</p>
      </Poster>
      {userId ? (
        <AskForm initialTitle={title} />
      ) : (
        // 먼저 적은 질문은 로그인하고 돌아왔을 때 그대로 채워진다
        <div className={`flex flex-col items-center gap-5 px-6 py-8 text-center ${cardClass}`}>
          {title && <p className="font-hand text-2xl font-bold">&ldquo;{title}&rdquo;</p>}
          <p className="text-[15px] leading-relaxed text-ink-soft">
            답과 제안을 받아 볼 수 있게, 질문은 로그인하고 올려요.
          </p>
          <LoginOptions next={title ? `/ask?title=${encodeURIComponent(title)}` : "/ask"} />
        </div>
      )}
    </div>
  );
}

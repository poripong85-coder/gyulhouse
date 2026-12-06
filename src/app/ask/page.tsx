import { AskForm } from "@/components/AskForm";
import { WritingTangerine } from "@/components/characters";
import { Poster } from "@/components/Poster";

export const metadata = { title: "질문하기 · 질문상점" };

interface Props {
  searchParams: Promise<{ title?: string }>;
}

export default async function AskPage({ searchParams }: Props) {
  const { title } = await searchParams;

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4">
      <Poster art={<WritingTangerine className="w-48 sm:w-56" />}>
        <h1 className="hand-title text-[40px] sm:text-[46px]">무엇이 궁금한가요?</h1>
        <p className="font-hand text-[21px] leading-relaxed text-ink-soft sm:text-[22px]">사소한 것도 괜찮아요.</p>
      </Poster>
      <AskForm initialTitle={title?.slice(0, 120) ?? ""} />
    </div>
  );
}

import { AskForm } from "@/components/AskForm";
import { WritingTangerine } from "@/components/characters";
import { Poster } from "@/components/Poster";

export const metadata = { title: "질문하기 · 질문상점" };

export default function AskPage() {
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4">
      <Poster art={<WritingTangerine className="w-48 sm:w-56" />}>
        <h1 className="hand-title text-[40px] sm:text-[46px]">무엇이 궁금한가요?</h1>
        <p className="font-hand text-[21px] leading-relaxed text-ink-soft sm:text-[22px]">
          사소해 보여도 괜찮아요.
          <br className="hidden sm:inline" />{" "}
          같은 게 궁금한 사람이 많을수록, 그 질문은 누군가 만들 이유가 돼요.
        </p>
      </Poster>
      <AskForm />
    </div>
  );
}

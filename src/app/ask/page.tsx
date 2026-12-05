import { AskForm } from "@/components/AskForm";
import { Note } from "@/components/characters";
import { Poster } from "@/components/Poster";

export const metadata = { title: "질문하기 · 질문상점" };

export default function AskPage() {
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6">
      <Poster tone="cream" art={<Note className="w-28 sm:w-32" />}>
        <h1 className="text-[28px] tracking-tight sm:text-4xl">무엇이 궁금한가요?</h1>
        <p className="text-[15px] leading-relaxed text-ink-soft">
          사소해 보여도 괜찮아요. 같은 게 궁금한 사람이 많을수록, 그 질문은 누군가 만들 이유가 돼요.
        </p>
      </Poster>
      <AskForm />
    </div>
  );
}

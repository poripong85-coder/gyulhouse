import Link from "next/link";
import { ThinkingTangerine } from "@/components/characters";
import { Poster } from "@/components/Poster";

export default function NotFound() {
  return (
    <Poster art={<ThinkingTangerine className="w-40" content="question" mood="curious" />}>
      <h1 className="hand-title text-[40px]">페이지를 찾을 수 없어요.</h1>
      <p className="font-hand text-[22px] text-ink-soft">주소가 바뀌었거나 사라진 질문일 수 있어요.</p>
      <Link href="/" className="mt-2 font-hand text-xl font-bold text-tangerine-deep hover:underline">
        둘러보기로 돌아가기
      </Link>
    </Poster>
  );
}

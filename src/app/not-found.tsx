import Link from "next/link";
import { Tangerine } from "@/components/characters";
import { Poster } from "@/components/Poster";

export default function NotFound() {
  return (
    <Poster tone="sky" art={<Tangerine className="w-28 -rotate-12" mood="curious" />}>
      <h1 className="text-[28px] tracking-tight sm:text-4xl">길을 잃었어요.</h1>
      <p className="text-ink-soft">주소가 바뀌었거나 사라진 질문일 수 있어요.</p>
      <Link href="/" className="mt-2 text-sm font-medium text-peach-deep hover:underline">
        둘러보기로 돌아가기
      </Link>
    </Poster>
  );
}

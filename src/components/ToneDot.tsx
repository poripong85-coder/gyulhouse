import { TONE_BG } from "@/lib/categories";
import type { Tone } from "@/lib/types";

/** 카테고리 색을 보여주는 작은 동그라미 */
export function ToneDot({ tone }: { tone: Tone }) {
  return (
    <span
      aria-hidden
      className={`inline-block h-2.5 w-2.5 shrink-0 rounded-full border-[1.5px] border-taupe ${TONE_BG[tone]}`}
    />
  );
}

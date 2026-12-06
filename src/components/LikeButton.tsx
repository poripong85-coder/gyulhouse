"use client";

import { useState } from "react";
import { MiniTangerine } from "./characters";
import { postJson } from "./ui";

interface Props {
  questionId: string;
  initialCount: number;
  initialLiked: boolean;
  size?: "sm" | "lg";
}

export function LikeButton({ questionId, initialCount, initialLiked, size = "sm" }: Props) {
  const [count, setCount] = useState(initialCount);
  const [liked, setLiked] = useState(initialLiked);
  const [pending, setPending] = useState(false);

  async function toggle(event: React.MouseEvent) {
    // 카드 전체가 링크라서 클릭이 상세 페이지 이동으로 번지지 않게 막는다
    event.preventDefault();
    event.stopPropagation();
    if (pending) return;

    setPending(true);
    setLiked(!liked);
    setCount(count + (liked ? -1 : 1));

    const { data } = await postJson<{ likeCount: number; likedByMe: boolean }>(
      `/api/questions/${questionId}/like`,
    );
    if (data) {
      setCount(data.likeCount);
      setLiked(data.likedByMe);
    } else {
      setLiked(liked);
      setCount(count);
    }
    setPending(false);
  }

  const sizing = size === "lg" ? "gap-1.5 py-1.5 pl-2 pr-4 text-xl" : "gap-1 py-0.5 pl-1.5 pr-3 text-[17px]";
  const faceSize = size === "lg" ? "w-8" : "w-6";

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={liked}
      className={`inline-flex shrink-0 items-center rounded-full border-[1.5px] font-hand font-bold transition ${sizing} ${
        liked
          ? "border-line bg-tangerine-soft text-ink"
          : "border-line/35 bg-paper-card text-ink-soft hover:border-line hover:text-ink"
      }`}
    >
      <MiniTangerine className={faceSize} ripe={liked} />
      나도 궁금해요
      <span className="ml-0.5 tabular-nums text-ink">{count}</span>
    </button>
  );
}

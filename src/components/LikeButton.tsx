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

  const sizing = size === "lg" ? "gap-2 py-2 pl-2 pr-4 text-[15px]" : "gap-1.5 py-1 pl-1 pr-3 text-[13px]";
  const faceSize = size === "lg" ? "w-7" : "w-6";

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={liked}
      className={`inline-flex shrink-0 items-center rounded-full border-[1.5px] transition ${sizing} ${
        liked
          ? "border-taupe bg-tangerine-soft text-face"
          : "border-paper-line bg-paper-card text-ink-soft hover:border-taupe hover:text-ink"
      }`}
    >
      <MiniTangerine className={faceSize} ripe={liked} />
      나도 궁금해요
      <span className="font-medium tabular-nums text-face">{count}</span>
    </button>
  );
}

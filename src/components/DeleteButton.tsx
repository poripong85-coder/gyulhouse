"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { postJson, textButtonClass } from "./ui";

interface Props {
  url: string;
  label?: string;
  /** 한 번 더 묻는 말 */
  ask?: string;
  /** 지운 뒤 옮겨 갈 곳. 없으면 지금 화면을 새로 그린다 */
  redirectTo?: string;
}

/** 내 글 지우기. 되돌릴 수 없어서 한 번 더 묻는다. */
export function DeleteButton({ url, label = "지우기", ask = "정말 지울까요?", redirectTo }: Props) {
  const router = useRouter();
  const [asking, setAsking] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleDelete() {
    setPending(true);
    const result = await postJson(url, undefined, "DELETE");
    if (result.error) {
      setPending(false);
      setError(result.error);
      return;
    }
    if (redirectTo) router.push(redirectTo);
    router.refresh();
  }

  if (!asking) {
    return (
      <button type="button" onClick={() => setAsking(true)} className={textButtonClass}>
        {label}
      </button>
    );
  }

  return (
    <span className="flex basis-full flex-wrap items-baseline justify-center gap-x-3 font-hand text-[17px] text-ink-soft" role="alert">
      {error ?? ask}
      <button
        type="button"
        disabled={pending}
        onClick={handleDelete}
        className="font-bold text-tangerine-deep hover:underline disabled:opacity-50"
      >
        {label}
      </button>
      <button type="button" onClick={() => setAsking(false)} className={textButtonClass}>
        그대로 두기
      </button>
    </span>
  );
}

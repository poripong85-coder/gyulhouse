"use client";

import { useEffect, useState } from "react";
import { CopyIcon, ShareIcon } from "./characters";
import { primaryButtonClass, secondaryButtonClass } from "./ui";

interface Props {
  url: string;
  message: string;
  shareTitle: string;
  copyLabel: string;
  /** block: 복사·공유 버튼을 나란히(공유는 지원 기기에서만). inline: 버튼 하나, 공유 지원 기기면 공유 시트 */
  layout?: "block" | "inline";
}

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // 클립보드 API를 못 쓰는 환경(비보안 컨텍스트 등)을 위한 예전 방식
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand("copy");
    area.remove();
    return ok;
  }
}

export function ShareActions({ url, message, shareTitle, copyLabel, layout = "block" }: Props) {
  const [canShare, setCanShare] = useState(false);
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");

  useEffect(() => {
    setCanShare(typeof navigator !== "undefined" && typeof navigator.share === "function");
  }, []);

  useEffect(() => {
    if (status === "idle") return;
    const timer = setTimeout(() => setStatus("idle"), 2200);
    return () => clearTimeout(timer);
  }, [status]);

  async function handleCopy() {
    setStatus((await copyText(`${message}\n${url}`)) ? "copied" : "failed");
  }

  async function handleShare() {
    try {
      await navigator.share({ title: shareTitle, text: message, url });
    } catch {
      // 사용자가 공유 시트를 닫은 경우. 아무것도 하지 않는다.
    }
  }

  const buttonLabel =
    status === "copied" ? "복사했어요" : status === "failed" ? "복사하지 못했어요" : copyLabel;

  if (layout === "inline") {
    return (
      <button
        type="button"
        onClick={canShare ? handleShare : handleCopy}
        className={`${secondaryButtonClass} inline-flex items-center gap-2 py-1.5 text-xl`}
      >
        {canShare ? <ShareIcon className="w-[18px]" /> : <CopyIcon className="w-[18px]" />}
        <span aria-live="polite">{buttonLabel}</span>
      </button>
    );
  }

  return (
    <div className="flex w-full flex-col gap-2 sm:flex-row">
      <button
        type="button"
        onClick={handleCopy}
        className={`${primaryButtonClass} inline-flex flex-1 items-center justify-center gap-2`}
      >
        <CopyIcon className="w-[18px]" />
        <span aria-live="polite">{buttonLabel}</span>
      </button>
      {canShare && (
        <button
          type="button"
          onClick={handleShare}
          className={`${secondaryButtonClass} inline-flex flex-1 items-center justify-center gap-2`}
        >
          <ShareIcon className="w-[18px]" />
          바로 공유하기
        </button>
      )}
    </div>
  );
}

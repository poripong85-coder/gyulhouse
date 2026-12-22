/** 폼·버튼·카드 공통 스타일 (손그림 톤) */
export const inputClass =
  "w-full rounded-sketch-sm border-[1.5px] border-line/35 bg-paper-card px-4 py-3 font-sans text-base font-normal text-ink outline-none transition placeholder:text-ink-faint focus:border-line";

export const labelClass = "flex flex-col gap-2 font-hand text-lg font-bold text-ink";

export const primaryButtonClass =
  "rounded-full bg-line px-5 py-2 font-hand text-lg font-bold text-paper-card transition hover:bg-ink disabled:cursor-not-allowed disabled:opacity-50";

export const secondaryButtonClass =
  "rounded-full border-[1.5px] border-line bg-paper-card px-5 py-2 font-hand text-lg font-bold text-ink transition hover:bg-tangerine-soft";

export const alertClass = "rounded-sketch-sm bg-tangerine-soft px-4 py-3 text-[15px] text-ink";

/** 손으로 그린 테두리의 카드 */
export const cardClass = "rounded-sketch border-[1.5px] border-line/45 bg-paper-card";

/** 선택형 칩 (카테고리, 제안 종류) */
export function chipClass(active: boolean) {
  return `inline-flex items-center gap-2 rounded-full border-[1.5px] px-3.5 py-0.5 font-hand text-[17px] font-bold transition ${
    active
      ? "border-line bg-line text-paper-card"
      : "border-line/30 bg-paper-card text-ink-soft hover:border-line hover:text-ink"
  }`;
}

/** 글 아래에 작게 두는 글자 버튼 (신고, 지우기) */
export const textButtonClass = "font-hand text-[17px] text-ink-faint underline-offset-4 hover:text-ink hover:underline";

/** API에 JSON으로 보내고 오류 메시지를 꺼내준다 */
export async function postJson<T>(
  url: string,
  body?: unknown,
  method: "POST" | "PATCH" | "DELETE" = "POST",
): Promise<{ data?: T; error?: string }> {
  try {
    const response = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body ?? {}),
    });
    const payload = await response.json();
    if (!response.ok) return { error: payload.error ?? "요청에 실패했습니다." };
    return { data: payload as T };
  } catch {
    return { error: "네트워크 오류가 발생했습니다. 잠시 후 다시 시도해 주세요." };
  }
}

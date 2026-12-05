/** 폼·버튼 공통 스타일 */
export const inputClass =
  "w-full rounded-xl border-[1.5px] border-paper-line bg-paper-card px-4 py-3 text-[15px] font-normal text-ink outline-none transition placeholder:text-ink-faint focus:border-taupe";

export const labelClass = "flex flex-col gap-2 text-sm font-medium text-ink";

export const primaryButtonClass =
  "rounded-full bg-face px-5 py-3 text-sm font-medium text-paper-card transition hover:bg-ink disabled:cursor-not-allowed disabled:opacity-50";

export const secondaryButtonClass =
  "rounded-full border-[1.5px] border-taupe bg-paper-card px-5 py-3 text-sm font-medium text-ink transition hover:bg-pastel-cream";

export const alertClass = "rounded-xl bg-peach-soft px-4 py-3 text-sm text-face";

/** 선택형 칩 (카테고리, 제안 종류) */
export function chipClass(active: boolean) {
  return `inline-flex items-center gap-2 rounded-full border-[1.5px] px-3.5 py-1.5 text-sm transition ${
    active
      ? "border-face bg-face text-paper-card"
      : "border-paper-line bg-paper-card text-ink-soft hover:border-taupe hover:text-ink"
  }`;
}

/** API에 JSON으로 POST하고 오류 메시지를 꺼내준다 */
export async function postJson<T>(url: string, body?: unknown): Promise<{ data?: T; error?: string }> {
  try {
    const response = await fetch(url, {
      method: "POST",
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

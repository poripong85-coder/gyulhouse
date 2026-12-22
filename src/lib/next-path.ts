/** 로그인 뒤 돌아갈 주소. 우리 사이트 안의 경로만 받고, 나머지는 홈으로 보낸다. */
export function safeNext(value: unknown): string {
  if (typeof value !== "string" || !value.startsWith("/")) return "/";
  try {
    // //evil.com, /\evil.com 같은 값은 다른 사이트로 풀리므로 실제로 풀어 보고 확인한다
    const base = "http://internal.invalid";
    const url = new URL(value, base);
    return url.origin === base ? `${url.pathname}${url.search}${url.hash}` : "/";
  } catch {
    return "/";
  }
}

export function loginPath(next: string): string {
  return `/login?next=${encodeURIComponent(next)}`;
}

/** 카카오 로그인 (REST API, 인가 코드 방식). 회원번호만 쓰므로 추가 동의 항목은 요청하지 않는다. */

export function kakaoEnabled(): boolean {
  return Boolean(process.env.KAKAO_REST_API_KEY);
}

export function kakaoAuthorizeUrl(redirectUri: string, state: string): string {
  const url = new URL("https://kauth.kakao.com/oauth/authorize");
  url.searchParams.set("response_type", "code");
  url.searchParams.set("client_id", process.env.KAKAO_REST_API_KEY ?? "");
  url.searchParams.set("redirect_uri", redirectUri);
  url.searchParams.set("state", state);
  return url.toString();
}

/** 인가 코드를 카카오 회원번호로 바꾼다 */
export async function fetchKakaoId(code: string, redirectUri: string): Promise<string> {
  const form = new URLSearchParams({
    grant_type: "authorization_code",
    client_id: process.env.KAKAO_REST_API_KEY ?? "",
    redirect_uri: redirectUri,
    code,
  });
  if (process.env.KAKAO_CLIENT_SECRET) form.set("client_secret", process.env.KAKAO_CLIENT_SECRET);

  const tokenResponse = await fetch("https://kauth.kakao.com/oauth/token", {
    method: "POST",
    body: form,
    signal: AbortSignal.timeout(10_000),
  });
  const token = await tokenResponse.json();
  if (!tokenResponse.ok || typeof token.access_token !== "string") {
    throw new Error(`카카오 토큰 요청 실패 (${tokenResponse.status}): ${token.error_code ?? token.error ?? ""}`);
  }

  const meResponse = await fetch("https://kapi.kakao.com/v2/user/me", {
    headers: { Authorization: `Bearer ${token.access_token}` },
    signal: AbortSignal.timeout(10_000),
  });
  const me = await meResponse.json();
  if (!meResponse.ok || typeof me.id !== "number") {
    throw new Error(`카카오 회원 정보 요청 실패 (${meResponse.status})`);
  }
  return String(me.id);
}

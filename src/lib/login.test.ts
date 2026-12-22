import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchKakaoId, kakaoAuthorizeUrl } from "./kakao";
import { loginPath, safeNext } from "./next-path";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("로그인 뒤 돌아갈 주소", () => {
  it("우리 사이트 안의 경로만 받는다", () => {
    expect(safeNext("/ask?title=%EC%95%88%EB%85%95")).toBe("/ask?title=%EC%95%88%EB%85%95");
    expect(safeNext("/questions/q_1#a")).toBe("/questions/q_1#a");
    for (const bad of ["//evil.com", "/\\evil.com", "/\t/evil.com", "https://evil.com", "javascript:alert(1)", "", null, 3]) {
      expect(safeNext(bad)).toBe("/");
    }
  });

  it("질문 제목의 특수문자가 주소를 깨뜨리지 않는다", () => {
    const next = `/ask?title=${encodeURIComponent("A&B는 왜 100%일까?#1")}`;
    const url = new URL(loginPath(next), "http://x.test");
    expect(url.searchParams.get("next")).toBe(next);
  });
});

describe("카카오", () => {
  it("동의 항목을 따로 요청하지 않는다", () => {
    vi.stubEnv("KAKAO_REST_API_KEY", "key");
    const url = new URL(kakaoAuthorizeUrl("https://x.test/cb", "st"));
    expect(Object.fromEntries(url.searchParams)).toEqual({
      response_type: "code",
      client_id: "key",
      redirect_uri: "https://x.test/cb",
      state: "st",
    });
  });

  it("인가 코드를 회원번호로 바꾼다", async () => {
    vi.stubEnv("KAKAO_REST_API_KEY", "key");
    vi.stubEnv("KAKAO_CLIENT_SECRET", "secret");
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(Response.json({ access_token: "tok" }))
      .mockResolvedValueOnce(Response.json({ id: 987654321 }));
    vi.stubGlobal("fetch", fetchMock);

    expect(await fetchKakaoId("code", "https://x.test/cb")).toBe("987654321");
    const form = fetchMock.mock.calls[0][1].body as URLSearchParams;
    expect(form.get("client_secret")).toBe("secret");
    expect(form.get("code")).toBe("code");
    expect(fetchMock.mock.calls[1][1].headers.Authorization).toBe("Bearer tok");
  });

  it("카카오가 거절하면 로그인시키지 않는다", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ error: "invalid_grant", error_code: "KOE320" }, { status: 400 })));
    await expect(fetchKakaoId("bad", "https://x.test/cb")).rejects.toThrow("KOE320");
  });
});

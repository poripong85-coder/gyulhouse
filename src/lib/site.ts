import { headers } from "next/headers";

/** 공유 링크에 쓸 사이트 주소. NEXT_PUBLIC_SITE_URL이 있으면 그걸 쓰고, 없으면 요청 호스트로 만든다. */
export async function getSiteUrl(): Promise<string> {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "");
  if (configured) return configured;

  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

export function withRef(url: string, code: string | undefined): string {
  if (!code) return url;
  const next = new URL(url);
  next.searchParams.set("ref", code);
  return next.toString();
}

import type { Metadata } from "next";
import Link from "next/link";
import { MiniTangerine } from "@/components/characters";
import { claimReferral } from "@/lib/visitor";
import "@fontsource/gaegu/400.css";
import "@fontsource/gaegu/700.css";
import "@fontsource/gowun-dodum/400.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "질문상점",
  description: "궁금한 걸 올리면, 누군가는 그걸로 콘텐츠를 만들고 회사를 차린다",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // 초대 링크로 들어온 방문자면 초대한 사람에게 1명을 더한다
  await claimReferral();

  return (
    <html lang="ko">
      <body className="min-h-screen font-sans">
        <header>
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-4 sm:px-5">
            <Link href="/" className="flex items-center gap-2 font-hand text-[26px] font-bold tracking-tight">
              <MiniTangerine className="w-8" />
              질문상점
            </Link>
            <nav className="flex items-center gap-1 font-hand text-lg font-bold text-ink-soft sm:gap-2">
              <Link href="/" className="hidden rounded-full px-3 py-1 hover:text-ink sm:block">
                둘러보기
              </Link>
              <Link href="/insights" className="rounded-full px-3 py-1 hover:text-ink">
                아이디어 찾기
              </Link>
              <Link href="/ask" className="rounded-full bg-line px-4 py-1.5 text-paper-card hover:bg-ink">
                질문하기
              </Link>
            </nav>
          </div>
        </header>

        <main className="mx-auto max-w-5xl px-4 pb-10 sm:px-5">{children}</main>

        <footer className="mt-16">
          <div className="mx-auto flex max-w-5xl items-center gap-2 px-4 pb-10 font-hand text-lg text-ink-faint sm:px-5">
            <MiniTangerine className="w-6" />
            질문상점 · 아직은 결제 없이 제안만 주고받아요.
          </div>
        </footer>
      </body>
    </html>
  );
}

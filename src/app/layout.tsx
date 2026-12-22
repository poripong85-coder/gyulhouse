import type { Metadata } from "next";
import Link from "next/link";
import { MiniTangerine } from "@/components/characters";
import { getUserId } from "@/lib/auth";
import { countPendingReceived } from "@/lib/proposals";
import { claimReferral } from "@/lib/visitor";
import "@fontsource/gaegu/400.css";
import "@fontsource/gaegu/700.css";
import "@fontsource/gowun-dodum/400.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "질문상점",
  description: "궁금한 걸 올리면 같은 게 궁금한 사람과 답을 아는 사람이 모여요.",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // 초대 링크로 들어온 방문자면 초대한 사람에게 1명을 더한다
  await claimReferral();
  const userId = await getUserId();
  const pending = userId ? await countPendingReceived(userId) : 0;

  return (
    <html lang="ko">
      <body className="min-h-screen font-sans">
        <header>
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 px-4 py-4 sm:px-5">
            <Link href="/" className="flex shrink-0 items-center gap-1 font-hand text-[21px] sm:gap-2 sm:text-[26px] font-bold tracking-tight">
              <MiniTangerine className="w-7 sm:w-8" />
              <span className="max-[359px]:sr-only">질문상점</span>
            </Link>
            <nav className="flex items-center gap-0.5 whitespace-nowrap font-hand text-[17px] font-bold text-ink-soft sm:gap-2 sm:text-lg">
              <Link href="/" className="hidden rounded-full px-3 py-1 hover:text-ink sm:block">
                둘러보기
              </Link>
              <Link href="/insights" className="rounded-full px-1.5 py-1 hover:text-ink sm:px-3">
                아이디어<span className="hidden sm:inline"> 찾기</span>
              </Link>
              {userId ? (
                <Link href="/me" className="relative rounded-full px-1.5 py-1 hover:text-ink sm:px-3">
                  내 페이지
                  {pending > 0 && (
                    <span className="absolute -top-2 right-0 min-w-[1.4em] rounded-full bg-tangerine px-1 text-center text-sm leading-snug text-ink">
                      <span className="sr-only">새 제안 </span>
                      {pending > 99 ? "99+" : pending}
                    </span>
                  )}
                </Link>
              ) : (
                <Link href="/login" className="rounded-full px-1.5 py-1 hover:text-ink sm:px-3">
                  로그인
                </Link>
              )}
              <Link href="/ask" className="rounded-full bg-line px-3 py-1.5 text-paper-card hover:bg-ink sm:px-4">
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

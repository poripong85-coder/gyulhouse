import { redirect } from "next/navigation";
import { Tangerine } from "@/components/characters";
import { LoginOptions } from "@/components/LoginOptions";
import { Poster } from "@/components/Poster";
import { alertClass } from "@/components/ui";
import { getUserId } from "@/lib/auth";
import { safeNext } from "@/lib/next-path";

export const metadata = { title: "로그인 · 질문상점" };

interface Props {
  searchParams: Promise<{ next?: string; error?: string }>;
}

export default async function LoginPage({ searchParams }: Props) {
  const params = await searchParams;
  const next = safeNext(params.next);
  if (await getUserId()) redirect(next);

  return (
    <Poster art={<Tangerine className="w-32" arms="wave" />}>
      <h1 className="hand-title text-[40px] sm:text-[46px]">로그인</h1>
      <p className="font-hand text-[21px] leading-relaxed text-ink-soft sm:text-[22px]">
        질문을 올리거나 제안을 보낼 때만 필요해요.
        <br />
        카카오 이름이나 프로필은 가져오지 않아요.
      </p>
      {params.error && (
        <p role="alert" className={alertClass}>
          로그인하지 못했어요. 다시 한 번 해 주세요.
        </p>
      )}
      <div className="mt-3 flex w-full justify-center">
        <LoginOptions next={next} />
      </div>
    </Poster>
  );
}

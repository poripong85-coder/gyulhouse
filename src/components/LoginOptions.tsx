import { devLoginEnabled } from "@/lib/auth";
import { kakaoEnabled } from "@/lib/kakao";
import { inputClass, secondaryButtonClass } from "./ui";

/** 카카오 로그인 버튼. 개발 중에는 이름만 적고 들어가는 로그인도 함께 보인다. */
export function LoginOptions({ next }: { next: string }) {
  return (
    <div className="flex w-full max-w-xs flex-col gap-4">
      {kakaoEnabled() ? (
        // 색·심볼·문구는 카카오 로그인 디자인 가이드를 따른다
        <a
          href={`/api/auth/kakao?next=${encodeURIComponent(next)}`}
          className="flex h-12 items-center justify-center gap-2 rounded-xl bg-[#FEE500] text-[15px] text-black/85 transition hover:brightness-95"
        >
          <svg viewBox="0 0 24 24" className="w-5" aria-hidden="true">
            <path
              fill="#000"
              d="M12 3.5c-5.2 0-9.4 3.3-9.4 7.4 0 2.6 1.8 4.9 4.4 6.2l-.9 3.3c-.1.3.3.6.6.4l3.9-2.6c.5.1.9.1 1.4.1 5.2 0 9.4-3.3 9.4-7.4S17.2 3.5 12 3.5Z"
            />
          </svg>
          카카오 로그인
        </a>
      ) : (
        !devLoginEnabled && <p className="font-hand text-lg text-ink-faint">지금은 로그인할 수 없어요. 곧 열릴 거예요.</p>
      )}

      {devLoginEnabled && (
        <form action="/api/auth/dev" method="post" className="flex flex-col gap-2">
          <input type="hidden" name="next" value={next} />
          <input name="name" aria-label="개발용 로그인 이름" placeholder="아무 이름" className={inputClass} />
          <button type="submit" className={secondaryButtonClass}>
            개발용 로그인
          </button>
        </form>
      )}
    </div>
  );
}

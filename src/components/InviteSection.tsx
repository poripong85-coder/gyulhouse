import { getSiteUrl, withRef } from "@/lib/site";
import { getMyInvite } from "@/lib/visitor";
import { Buddy, Letter, MiniFace } from "./characters";
import { ShareActions } from "./ShareActions";

const MESSAGE = "질문상점에 다녀왔어요. 나만 궁금한 게 아니더라고요. 너는 요즘 뭐가 궁금해?";
const FACES = 5;

function InviteArt() {
  return (
    <div className="flex items-end gap-3 sm:gap-5">
      <Buddy className="w-16 sm:w-20" mood="smile" />
      <Letter className="mb-10 w-20 -rotate-6 sm:mb-14 sm:w-24" />
      <Buddy className="w-12 sm:w-16" mood="curious" />
    </div>
  );
}

/** 홈 하단: 방문자가 자기 초대 링크로 친구를 데려오는 카드 */
export async function InviteSection() {
  const invite = await getMyInvite();
  const url = withRef(`${await getSiteUrl()}/`, invite?.code);
  const display = url.replace(/^https?:\/\//, "");
  const friends = invite?.friends ?? 0;

  return (
    <section
      aria-labelledby="invite-title"
      className="flex flex-col items-center gap-7 rounded-[28px] bg-pastel-sage px-5 py-12 text-center sm:py-14"
    >
      <InviteArt />

      <div className="flex flex-col items-center gap-2">
        <h2 id="invite-title" className="text-[26px] tracking-tight sm:text-[32px]">
          질문상점에 다녀왔어요.
        </h2>
        <p className="text-[15px] text-ink-soft">친구는 요즘 뭐가 궁금할까요? 초대장을 보내 보세요.</p>
      </div>

      <div className="flex w-full max-w-xl flex-col gap-4">
        <figure className="flex flex-col gap-2 rounded-2xl border-[1.5px] border-dashed border-taupe bg-paper-card px-5 py-5">
          <figcaption className="text-[13px] text-ink-faint">친구에게 보낼 초대장</figcaption>
          <p className="text-[15px] leading-relaxed">{MESSAGE}</p>
          <p className="break-all text-sm text-peach-deep">{display}</p>
        </figure>

        <ShareActions url={url} message={MESSAGE} shareTitle="질문상점" copyLabel="초대장 복사" />
      </div>

      <div className="flex flex-col items-center gap-2">
        <div className="flex gap-1.5" aria-hidden>
          {Array.from({ length: FACES }, (_, index) => (
            <MiniFace key={index} className="w-7" happy={index < friends} />
          ))}
        </div>
        <p className="text-sm text-ink-soft">
          {friends === 0 ? (
            "아직 내 초대장으로 온 친구가 없어요."
          ) : (
            <>
              내 초대장으로 온 친구 <strong className="font-medium text-face">{friends}명</strong>
              {friends > FACES && " — 다 못 그릴 만큼 왔어요"}
            </>
          )}
        </p>
      </div>
    </section>
  );
}

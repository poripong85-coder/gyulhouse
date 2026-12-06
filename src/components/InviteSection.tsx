import { getSiteUrl, withRef } from "@/lib/site";
import { getMyInvite } from "@/lib/visitor";
import { Tangerine } from "./characters";
import { ShareActions } from "./ShareActions";
import { cardClass } from "./ui";

const MESSAGE = "궁금한 걸 올리면 같이 궁금해하고 답해 주는 곳이 있어. 너도 궁금한 거 있으면 올려 봐.";

/** 홈 하단: 방문자가 자기 링크로 친구를 데려오는 카드 */
export async function InviteSection() {
  const invite = await getMyInvite();
  const url = withRef(`${await getSiteUrl()}/`, invite?.code);
  const friends = invite?.friends ?? 0;

  return (
    <section
      aria-labelledby="invite-title"
      className={`flex flex-col items-center gap-5 p-6 text-center sm:flex-row sm:p-8 sm:text-left ${cardClass}`}
    >
      <Tangerine className="w-24 shrink-0 sm:w-28" arms="wave" />

      <div className="flex w-full flex-col gap-3">
        <div>
          <h2 id="invite-title" className="hand-title text-[30px]">
            친구에게도 알려 주세요
          </h2>
          <p className="font-hand text-xl text-ink-soft">궁금한 게 많은 친구가 있다면 링크를 보내 주세요.</p>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
          <div className="sm:w-56">
            <ShareActions url={url} message={MESSAGE} shareTitle="질문상점" copyLabel="링크 복사" />
          </div>
          {friends > 0 && (
            <p className="font-hand text-lg text-ink-soft">
              내 링크로 온 친구 <strong className="font-bold text-ink">{friends}명</strong>
            </p>
          )}
        </div>
      </div>
    </section>
  );
}

import { getSiteUrl, withRef } from "@/lib/site";
import { getMyInvite } from "@/lib/visitor";
import { MiniTangerine, ShopScene } from "./characters";
import { ShareActions } from "./ShareActions";

const MESSAGE = "질문상점에 다녀왔어요. 나만 궁금한 게 아니더라고요. 너는 요즘 뭐가 궁금해?";
const FACES = 5;

/** 홈 하단: 방문자가 자기 초대 링크로 친구를 데려오는 카드 */
export async function InviteSection() {
  const invite = await getMyInvite();
  const url = withRef(`${await getSiteUrl()}/`, invite?.code);
  const display = url.replace(/^https?:\/\//, "");
  const friends = invite?.friends ?? 0;

  return (
    <section
      aria-labelledby="invite-title"
      className="flex flex-col items-center gap-6 rounded-sketch bg-paper-deep px-5 py-12 text-center sm:py-14"
    >
      <ShopScene className="w-[280px] sm:w-[360px]" />

      <div className="flex flex-col items-center gap-2">
        <h2 id="invite-title" className="hand-title text-[36px] sm:text-[42px]">
          질문상점에 다녀왔어요.
        </h2>
        <p className="font-hand text-[21px] text-ink-soft sm:text-[22px]">
          친구는 요즘 뭐가 궁금할까요? 초대장을 보내 보세요.
        </p>
      </div>

      <div className="flex w-full max-w-xl flex-col gap-4">
        <figure className="flex flex-col gap-1.5 rounded-sketch border-[1.5px] border-dashed border-line/60 bg-paper-card px-5 py-5">
          <figcaption className="font-hand text-lg text-ink-faint">친구에게 보낼 초대장</figcaption>
          <p className="font-hand text-xl leading-relaxed">{MESSAGE}</p>
          <p className="break-all text-sm text-tangerine-deep">{display}</p>
        </figure>

        <ShareActions url={url} message={MESSAGE} shareTitle="질문상점" copyLabel="초대장 복사" />
      </div>

      <div className="flex flex-col items-center gap-2">
        <div className="flex gap-1.5" aria-hidden>
          {Array.from({ length: FACES }, (_, index) => (
            <MiniTangerine key={index} className="w-8" ripe={index < friends} />
          ))}
        </div>
        <p className="font-hand text-lg text-ink-soft">
          {friends === 0 ? (
            "친구가 한 명 올 때마다 귤이 하나씩 익어요."
          ) : (
            <>
              내 초대장으로 온 친구 <strong className="font-bold text-ink">{friends}명</strong>
              {friends > FACES && " — 다 못 그릴 만큼 왔어요"}
            </>
          )}
        </p>
      </div>
    </section>
  );
}

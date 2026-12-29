import { FROM, funnel } from '@/lib/funnel';

const NEED = 30;
export function Funnel({ days }: { days: number }) {
  const f = funnel(days), pct = (a: number, b: number) => (b ? Math.round(a / b * 100) : 0);
  const steps: [string, number, string][] = [
    ['첫 화면을 봤어요', f.home, ''], ['가입 화면까지 왔어요', f.form, '첫 화면에서 뭘 해 주는 곳인지, 누를 단추가 눈에 띄는지 살펴봐요.'], ['가입했어요', f.joined, '가입 화면에서 무엇을 받는지 알려 주고, 적을 칸을 줄여요.'],
    ['집 짓기를 시작했어요', f.started, '가입한 뒤 맛보기 단추를 한 번 더 눌러야 해요. 이 단계를 줄여요.'], ['사진을 올렸어요', f.photo, '올릴 사진을 고르기 어려운지, 사진이 어디로 가는지 걱정하는지 물어봐요.'], ['그림이 나왔어요', f.drawn, '기다리다 떠났거나 그리기가 실패했는지 봐요.'],
    ['집들이를 열었어요', f.opened, '그림이 마음에 들었는지 물어봐요.'], ['이용권을 신청했어요', f.asked, '맛보기 다음에 무엇이 더 좋은지 보여 줘요.'], ['입금까지 했어요', f.paid, '신청하고 입금하지 않은 분께 안내를 보내요.']];
  /* 앞 단계 사람이 적으면 한두 명으로 크게 흔들려서, 많이 모인 단계만 견줘요. */
  const lost = steps.map(([, n], i) => (i && steps[i - 1][1] >= NEED ? 1 - Math.min(1, n / steps[i - 1][1]) : -1)), w = lost.indexOf(Math.max(...lost)), worst = lost[w] > 0 ? w : -1, top = Math.max(1, ...steps.map(s => s[1]));
  return <section className="card" id="funnel"><div className="row between"><h2>손님이 어디까지 왔나요?</h2><span className="row">{[7, 30, 90].map(d => d === days ? <b key={d}>{d}일</b> : <a key={d} href={`/admin?d=${d}#funnel`}>{d}일</a>)}</span></div>
    <ol className="funnel">{steps.map(([t, n], i) => <li key={t} className={i === worst ? 'worst' : ''}><span className="row between"><span>{t}</span><span><b>{n}명</b>{i > 0 && steps[i - 1][1] > 0 && <span className="soft"> · 앞 단계의 {pct(n, steps[i - 1][1])}%</span>}</span></span><i style={{ width: Math.max(1, n / top * 100) + '%' }} /></li>)}</ol>
    {worst > 0 ? <p className="note"><b>가장 많이 떠난 곳: &lsquo;{steps[worst - 1][0]}&rsquo; 다음</b><br />{steps[worst - 1][1]}명 가운데 {steps[worst - 1][1] - steps[worst][1]}명이 멈췄어요. {steps[worst][2]}</p> : <p className="note">한 단계에 {NEED}명이 모이면 가장 많이 떠난 곳을 알려 드려요. 지금은 사람이 적어서 비율이 크게 흔들려요.</p>}
    {f.from.length > 0 && <p>온 곳: {f.from.map(s => `${FROM[s.src]} ${s.n}`).join(' · ')}</p>}
    <p>가입 화면: 맛보기로 {f.formTaste} · 이용권으로 {f.formBuy}<br />시안 북스테이 구경 {f.cyan} · 고객 집에 놀러 온 친구 {f.guests}<br />선물하기 화면 {f.gift} · 선물을 받아 본 친구 {f.giftOpen}</p>
    <p className="soft">{f.first ? `방문은 ${f.first}부터 셌어요. ` : '방문은 이 화면이 올라간 뒤부터 세요. '}방문은 하루에 한 번씩 세서 같은 분이 다음 날 오면 또 늘어요. 가입부터는 이 기간에 가입한 분이 지금 어디까지 왔는지예요. 내가 시험하려고 만든 계정도 들어 있어요. 관리자로 들어온 브라우저, 심사용 계정, 시험 결제는 뺐어요.</p></section>;
}

/* 메일 보내기: Resend의 주소로 한 통씩 보내요. RESEND_API_KEY와 MAIL_FROM이 다 있어야 켜져요. */
export const mailReady = () => !!(process.env.RESEND_API_KEY && process.env.MAIL_FROM);

async function send(to: string, subject: string, text: string, html: string) {
  const r = await fetch((process.env.RESEND_API_BASE || 'https://api.resend.com') + '/emails', {
    method: 'POST', signal: AbortSignal.timeout(20_000), cache: 'no-store',
    headers: { Authorization: 'Bearer ' + process.env.RESEND_API_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: process.env.MAIL_FROM, to: [to], subject, text, html, ...(process.env.CONTACT_EMAIL ? { reply_to: process.env.CONTACT_EMAIL } : {}) })
  });
  if (!r.ok) throw new Error('메일을 보내지 못했어요: ' + r.status + ' ' + (await r.text()).slice(0, 200));
}
export const sendReset = (to: string, link: string) => send(to, '온라인 집들이 비밀번호를 새로 정해 주세요',
  `아래 링크를 열어 비밀번호를 새로 정해 주세요. 1시간 동안 한 번만 쓸 수 있어요.\n\n${link}\n\n직접 요청한 적이 없다면 이 메일을 지워 주세요. 비밀번호는 그대로예요.`,
  `<div style="max-width:440px;margin:0 auto;padding:24px;font-size:16px;line-height:1.7;color:#3B2416;font-family:sans-serif"><h1 style="font-size:22px">비밀번호를 새로 정해 주세요</h1><p>아래 버튼은 1시간 동안 한 번만 쓸 수 있어요.</p><p style="margin:24px 0"><a href="${link}" style="display:inline-block;background:#F98A1C;color:#2A1A0E;border:3px solid #3B2416;padding:12px 22px;font-weight:bold;text-decoration:none">새 비밀번호 정하기</a></p><p style="font-size:14px;color:#6B5A4D">버튼이 안 눌리면 이 주소를 붙여 넣어 주세요.<br><span style="word-break:break-all">${link}</span></p><p style="font-size:14px;color:#6B5A4D">직접 요청한 적이 없다면 이 메일을 지워 주세요. 비밀번호는 그대로예요.</p></div>`);

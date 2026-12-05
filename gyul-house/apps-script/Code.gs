/**
 * 귤 하우스 신청 받기 (Google Apps Script) · 이 파일 하나만 붙여 넣으면 돼요.
 *
 *   1. 홈페이지 신청 양식에서 보낸 신청(책읽기, 모임·클래스)을 보관함에 쌓아요.
 *      시트에 붙여 만들었다면 그 시트에, 따로 만들었다면 '귤 하우스 신청 보관함' 시트를 저절로 만들어요.
 *   2. 새 신청이 오면 NOTIFY_EMAIL 과 이 스크립트를 만든 구글 계정 메일로 알려요.
 *   3. 관리실(신청 관리 페이지) 주소는 처음 연결할 때 메일로 보내 드려요.
 *
 * 처음 연결: 배포 → 새 배포 → 웹 앱(실행: 나, 액세스: 모든 사용자) → 나온 주소를 브라우저에서 한 번 열기.
 */

const NOTIFY_EMAIL = 'essayhee1@gmail.com';
const SHEET_NAME = '신청';
const STATUSES = ['대기', '확정', '보류', '취소'];
const HEADERS = ['신청ID', '접수시각', '상태', '프로그램', '이름', '전화번호', '인스타', '인원', '희망1', '희망2', '희망3', '가져올 책', '알게 된 경로', '한마디', '메모'];
const COL = { id: 1, at: 2, status: 3, memo: 15 };
const DEFAULT_PROGRAM = '2시간 책읽기';

/* ---------- 처음 설정 ---------- */

/** (선택) 편집기에서 직접 실행해도 돼요. 보관함과 관리자 키를 준비해요. */
function setup() {
  sheet_();
  const key = ensureKey_();
  MailApp.getRemainingDailyQuota(); // 메일 보내기 권한을 이때 함께 받아 둬요
  Logger.log('준비됐어요. 관리자 키: ' + key);
  Logger.log('관리실 주소 = 웹 앱 주소(…/exec) 뒤에 ?admin=' + key);
}

function ensureKey_() {
  const props = PropertiesService.getScriptProperties();
  let key = props.getProperty('ADMIN_KEY');
  if (!key) {
    key = Utilities.getUuid().replace(/-/g, '');
    props.setProperty('ADMIN_KEY', key);
  }
  return key;
}

/** 관리자 키를 새로 바꾸고 새 관리실 주소를 메일로 보내요. 관리실 주소가 다른 사람에게 알려졌을 때 실행하세요. */
function resetAdminKey() {
  PropertiesService.getScriptProperties().deleteProperty('ADMIN_KEY');
  ensureKey_();
  sendAdminLink_();
}

/* ---------- 홈페이지에서 오는 신청 ---------- */

/** 정식 홈페이지(Netlify 등)의 양식은 여기로 보내요. */
function doPost(e) {
  return json_(apply_((e && e.parameter) || {}));
}

/** claude.ai 링크의 양식은 새 창으로 여기를 열어요(?apply=1). 관리자 페이지도 여기서 열려요. */
function doGet(e) {
  const p = (e && e.parameter) || {};
  if (p.apply === '1') return resultPage_(apply_(p));
  const key = p.admin || '';
  if (key && keyOk_(key)) {
    const t = HtmlService.createTemplate(ADMIN_HTML);
    t.key = key;
    return t.evaluate()
      .setTitle('귤 하우스 관리실')
      .addMetaTag('viewport', 'width=device-width, initial-scale=1');
  }
  return welcome_(p.sendadmin === '1');
}

/** 웹 앱 주소를 그냥 열었을 때. 처음이면 보관함과 관리자 키를 만들고 관리실 주소를 메일로 보내요. */
function welcome_(resend) {
  const props = PropertiesService.getScriptProperties();
  const first = !props.getProperty('ADMIN_KEY');
  ensureKey_();
  sheet_();
  let mailed = false, msg;
  const last = Number(props.getProperty('ADMIN_MAIL_AT') || 0);
  if (first || (resend && Date.now() - last > 10 * 60 * 1000)) {
    try {
      sendAdminLink_();
      props.setProperty('ADMIN_MAIL_AT', String(Date.now()));
      mailed = true;
    } catch (err) { console.error(err); }
  }
  if (first && mailed) {
    msg = '<h1>연결됐어요!</h1><p>관리실(신청 관리 페이지) 주소를 알림 받는 메일로 보냈어요. 메일함을 확인해 주세요.</p>' +
      '<p>이제 <b>지금 이 창의 주소</b>(…/exec)를 Claude에게 보내 주세요. 집들이 페이지에 연결하면 신청이 들어오기 시작해요.</p>';
  } else if (mailed) {
    msg = '<h1>관리실 주소를 다시 보냈어요</h1><p>알림 받는 메일함을 확인해 주세요.</p>';
  } else if (resend) {
    msg = '<h1>조금 전에 이미 보냈어요</h1><p>메일함(스팸함 포함)을 확인해 주세요. 10분 뒤에 다시 받을 수 있어요.</p>';
  } else {
    msg = '<h1>귤 하우스 신청을 받는 주소예요</h1><p>관리실 주소를 잃어버렸다면 <a target="_top" href="' + ScriptApp.getService().getUrl() + '?sendadmin=1">알림 메일로 다시 받기</a>를 눌러 주세요.</p>';
  }
  return HtmlService.createHtmlOutput(page_(msg)).setTitle('귤 하우스').addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

function sendAdminLink_() {
  MailApp.sendEmail({
    to: recipients_(),
    subject: '[귤 하우스] 관리실 주소',
    body: [
      '귤 하우스 신청 받기가 연결됐어요.',
      '',
      '관리실(신청 관리 페이지) 주소:',
      adminUrl_(),
      '',
      '이 주소는 비밀번호와 같아요. 휴대폰 즐겨찾기에 넣어 두고 다른 사람에게 보내지 마세요.',
      '신청이 들어오면 이 메일로 알려 드려요.'
    ].join('\n'),
    name: '귤 하우스'
  });
}

/** 신청 한 건을 확인하고 시트에 쌓은 뒤 알림 메일을 보내요. {ok, error} 를 돌려줘요. */
function apply_(p) {
  try {
    if (p.website) return { ok: true };                                // 스팸 봇이 채우는 숨은 칸
    if (Number(p.elapsed || 0) < 3000) return { ok: false, error: '조금만 천천히 작성해 주세요.' };

    const r = {
      rid: line_(p.rid, 40).replace(/[^A-Za-z0-9_-]/g, '') || ('r' + Utilities.getUuid()),
      program: line_(p.program, 60) || DEFAULT_PROGRAM,
      fixed: p.fixed === 'yes',
      name: line_(p.name, 40),
      contact: line_(p.contact, 80),
      insta: line_(p.insta, 40).replace(/[^A-Za-z0-9._@]/g, ''),
      people: ['1명', '2명', '3명 이상'].indexOf(p.people) >= 0 ? p.people : '1명',
      w1: p.fixed === 'yes' ? line_(p.when, 60) : slot_(p.d1, p.t1),
      w2: slot_(p.d2, p.t2),
      w3: slot_(p.d3, p.t3),
      book: line_(p.book, 200),
      source: line_(p.source, 40),
      message: text_(p.message, 500)
    };
    if (!r.name) return { ok: false, error: '이름이나 닉네임을 적어 주세요.' };
    if (!r.contact) return { ok: false, error: '전화번호를 적어 주세요.' };
    const digits = r.contact.replace(/[^0-9]/g, '');
    if (!/^[0-9+\-\s().]+$/.test(r.contact) || digits.length < 9 || digits.length > 12) return { ok: false, error: '전화번호를 다시 확인해 주세요. 예: 010-1234-5678' };
    if (!r.w1 && !r.fixed) return { ok: false, error: '1순위 날짜와 시간을 골라 주세요.' };
    if (p.consent !== 'yes') return { ok: false, error: '개인정보 수집·이용에 동의해야 신청할 수 있어요.' };

    const lock = LockService.getScriptLock();
    lock.waitLock(10000);
    let added = false;
    try {
      const sh = sheet_();
      if (findRow_(sh, r.rid) < 0) {                                   // 같은 신청을 두 번 보내도 한 줄만 남겨요
        sh.appendRow([r.rid, new Date(), '대기', asText_(r.program), asText_(r.name), asText_(r.contact), asText_(r.insta), r.people,
          asText_(r.w1), asText_(r.w2), asText_(r.w3), asText_(r.book), asText_(r.source), asText_(r.message), '']);
        added = true;
      }
    } finally {
      lock.releaseLock();
    }
    if (added) {
      try { notify_(r); } catch (mailErr) { console.error('알림 메일 실패: ' + mailErr); }
    }
    return { ok: true, program: r.program, when: r.w1 };
  } catch (err) {
    console.error(err);
    return { ok: false, error: '접수 중에 문제가 생겼어요. 잠시 후 다시 시도해 주세요.' };
  }
}

/** 새 창으로 신청했을 때 보여 주는 결과 화면 */
function resultPage_(res) {
  const esc = function (v) { return String(v || '').replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
  const body = res.ok
    ? '<h1>신청이 접수됐어요</h1><p>' + (res.program ? esc(res.program) + (res.when ? ' · ' + esc(res.when) : '') + '<br>' : '') +
      '적어 주신 전화번호로 입금 계좌와 프로그램 안내를 보내드릴게요. 고마워요!</p><p class="s">이 창은 닫아도 돼요.</p>'
    : '<h1>신청을 접수하지 못했어요</h1><p>' + esc(res.error) + '</p><p class="s">이 창을 닫고 귤 하우스 페이지에서 다시 신청해 주세요.</p>';
  return HtmlService.createHtmlOutput(page_(body)).setTitle('귤 하우스 신청').addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

/** 귤 하우스 모양의 작은 안내 화면 */
function page_(inner) {
  return '<!doctype html><html lang="ko"><head><meta charset="utf-8">' +
    '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Jua&family=Gowun+Dodum&display=swap">' +
    '<style>body{margin:0;background:#E3EFD3;color:#3B2416;font-family:"Gowun Dodum",sans-serif;padding:40px 16px}' +
    '.c{max-width:440px;margin:0 auto;background:#fff;border:3px solid #3B2416;box-shadow:5px 5px 0 #3B2416;padding:24px}' +
    'h1{font-family:Jua,sans-serif;font-weight:400;font-size:26px;margin:0 0 12px}p{margin:0 0 10px;font-size:17px;line-height:1.7}' +
    '.s{font-size:14px;color:#6B5A4D}.o{display:inline-block;width:28px;height:28px;border-radius:50%;background:#F98A1C;border:3px solid #3B2416;margin-bottom:12px}</style>' +
    '</head><body><div class="c"><div class="o"></div>' + inner + '</div></body></html>';
}

/** 관리자 페이지가 부르는 함수들. 모두 관리자 키를 확인해요. */
function listRequests(key) {
  assertKey_(key);
  const sh = sheet_();
  const n = sh.getLastRow();
  if (n < 2) return [];
  const rows = sh.getRange(2, 1, n - 1, HEADERS.length).getValues();
  return rows.map(function (row) {
    return {
      id: String(row[0]),
      at: row[1] instanceof Date ? row[1].toISOString() : String(row[1]),
      status: STATUSES.indexOf(String(row[2])) >= 0 ? String(row[2]) : '대기',
      program: String(row[3]) || DEFAULT_PROGRAM,
      name: String(row[4]),
      contact: String(row[5]),
      insta: String(row[6]),
      people: String(row[7]),
      wishes: [row[8], row[9], row[10]].map(String).filter(function (w) { return w; }),
      book: String(row[11]),
      source: String(row[12]),
      message: String(row[13]),
      memo: String(row[14])
    };
  }).filter(function (r) { return r.id; }).reverse();
}

function updateRequest(key, id, patch) {
  assertKey_(key);
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sh = sheet_();
    const row = findRow_(sh, String(id));
    if (row < 0) throw new Error('이미 지워진 신청이에요. 새로고침해 주세요.');
    if (patch && patch.status != null) {
      if (STATUSES.indexOf(patch.status) < 0) throw new Error('알 수 없는 상태예요.');
      sh.getRange(row, COL.status).setValue(patch.status);
    }
    if (patch && patch.memo != null) sh.getRange(row, COL.memo).setValue(asText_(text_(patch.memo, 1000)));
    return true;
  } finally {
    lock.releaseLock();
  }
}

function deleteRequest(key, id) {
  assertKey_(key);
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sh = sheet_();
    const row = findRow_(sh, String(id));
    if (row > 0) sh.deleteRow(row);
    return true;
  } finally {
    lock.releaseLock();
  }
}

/* ---------- 내부 도우미 (이름 끝의 _ 는 페이지에서 부를 수 없다는 뜻) ---------- */

/** 보관함: 시트에 붙은 스크립트면 그 시트, 아니면 '귤 하우스 신청 보관함'을 한 번 만들어 계속 써요. */
function book_() {
  let ss = null;
  try { ss = SpreadsheetApp.getActiveSpreadsheet(); } catch (e) {}
  if (ss) return ss;
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty('BOOK_ID');
  if (id) {
    try { return SpreadsheetApp.openById(id); } catch (e) {}
  }
  ss = SpreadsheetApp.create('귤 하우스 신청 보관함');
  props.setProperty('BOOK_ID', ss.getId());
  return ss;
}

function sheet_() {
  const ss = book_();
  let sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) sh = ss.insertSheet(SHEET_NAME);
  if (sh.getLastRow() === 0) {
    sh.appendRow(HEADERS);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold');
  }
  return sh;
}

function findRow_(sh, id) {
  const n = sh.getLastRow();
  if (n < 2 || !id) return -1;
  const ids = sh.getRange(2, COL.id, n - 1, 1).getValues();
  for (let i = ids.length - 1; i >= 0; i--) if (String(ids[i][0]) === id) return i + 2;
  return -1;
}

function keyOk_(key) {
  const real = PropertiesService.getScriptProperties().getProperty('ADMIN_KEY');
  return !!real && String(key) === real;
}

function assertKey_(key) {
  if (!keyOk_(key)) throw new Error('관리자 주소가 맞지 않아요.');
}

function adminUrl_() {
  const key = PropertiesService.getScriptProperties().getProperty('ADMIN_KEY');
  const base = ScriptApp.getService().getUrl();
  return base && key ? base + '?admin=' + key : '';
}

/** 한 줄 글: 줄바꿈과 제어 문자를 없애고 길이를 자른다. */
function line_(v, max) {
  return String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, max);
}

/** 여러 줄 글: 줄바꿈은 남긴다. */
function text_(v, max) {
  return String(v == null ? '' : v).replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f\u007f]+/g, ' ').trim().slice(0, max);
}

/** 시트가 숫자·날짜·수식으로 바꾸지 않게 글자로 저장한다. */
function asText_(v) {
  return v ? "'" + v : '';
}

/** '2026-12-14' + '14:00' → '2026-12-14 (일) 14:00' */
function slot_(d, t) {
  d = String(d || '');
  t = String(t || '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return '';
  const parts = d.split('-').map(Number);
  const wd = '일월화수목금토'.charAt(new Date(Date.UTC(parts[0], parts[1] - 1, parts[2])).getUTCDay());
  return d + ' (' + wd + ')' + (/^\d{2}:\d{2}$/.test(t) ? ' ' + t : '');
}

function notify_(r) {
  const link = adminUrl_();
  const lines = [
    '귤 하우스에 새 신청이 들어왔어요.',
    '',
    '프로그램: ' + r.program,
    '이름: ' + r.name,
    '전화번호: ' + r.contact,
    '인스타: ' + (r.insta || '없음'),
    '인원: ' + r.people,
    (r.fixed ? '일정: ' : '희망 1순위: ') + (r.w1 || '미정')
  ];
  if (r.w2) lines.push('희망 2순위: ' + r.w2);
  if (r.w3) lines.push('희망 3순위: ' + r.w3);
  if (r.book) lines.push('가져올 책: ' + r.book);
  if (r.source) lines.push('알게 된 곳: ' + r.source);
  if (r.message) lines.push('', '하고 싶은 말:', r.message);
  if (link) lines.push('', '관리자 페이지: ' + link);
  MailApp.sendEmail({
    to: recipients_(),
    subject: '[귤 하우스] 새 신청 · ' + r.program + ' · ' + r.name,
    body: lines.join('\n'),
    name: '귤 하우스'
  });
}

/** 알림 받을 주소: NOTIFY_EMAIL 과 이 스크립트를 만든 구글 계정(같으면 한 번만) */
function recipients_() {
  const list = [NOTIFY_EMAIL];
  try {
    const me = Session.getEffectiveUser().getEmail();
    if (me && list.indexOf(me) < 0) list.push(me);
  } catch (e) {}
  return list.join(',');
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

/* ---------- 관리실 화면 ----------
   admin.html 을 그대로 넣어 둔 거예요. 화면을 고치려면 admin.html 을 고치고 build_gs.py 를 실행하세요. */
// ==ADMIN_HTML_START==
const ADMIN_HTML = `<!DOCTYPE html>
<html lang="ko">
<head>
<base target="_top">
<meta charset="utf-8">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Jua&family=Gowun+Dodum&display=swap">
<style>
/* Layout: one column of request cards, newest first, with status filters on top. */
:root{
  --ground:#E3EFD3; --paper:#FFFFFF; --ink:#3B2416; --ink-soft:#6B5A4D;
  --peel:#F98A1C; --peel-soft:#FFE3BE; --leaf:#2F6E37;
  --wait:#FFE3BE; --ok:#CFE8C0; --hold:#E4E0F2; --cancel:#ECE8E2;
  --display:"Jua","Gowun Dodum","Apple SD Gothic Neo","Malgun Gothic",system-ui,sans-serif;
  --body:"Gowun Dodum","Apple SD Gothic Neo","Malgun Gothic",system-ui,sans-serif;
}
*{box-sizing:border-box}
html,body{margin:0;background:var(--ground);color:var(--ink)}
body{font-family:var(--body);font-size:15px;line-height:1.6;padding:20px max(16px,env(safe-area-inset-right,0px)) 48px max(16px,env(safe-area-inset-left,0px))}
.wrap{max-width:640px;margin:0 auto;display:flex;flex-direction:column;gap:16px}
header{display:flex;align-items:center;gap:12px}
header svg{width:39px;height:33px;flex:none}
h1{font-family:var(--display);font-weight:400;font-size:28px;line-height:1.1;margin:0}
.sub{margin:2px 0 0;font-size:13px;color:var(--ink-soft)}
.head-text{flex:1;min-width:0}
button{font:inherit;color:var(--ink);cursor:pointer}
button:focus-visible,textarea:focus-visible{outline:3px solid var(--leaf);outline-offset:2px}
.refresh{font-family:var(--display);font-size:15px;background:var(--paper);border:2px solid var(--ink);box-shadow:2px 2px 0 var(--ink);padding:7px 12px 5px;flex:none}
.filters{display:flex;flex-wrap:wrap;gap:6px}
.filters button{font-size:14px;background:var(--paper);border:2px solid var(--ink);padding:4px 10px;font-variant-numeric:tabular-nums}
.filters button[aria-pressed="true"]{background:var(--peel)}
.filters.programs button[aria-pressed="true"]{background:var(--ok)}
.program{font-size:12px;border:1.5px solid var(--ink);background:var(--peel-soft);padding:0 6px;width:max-content;max-width:100%}
.state{margin:0;font-size:14px;color:var(--ink-soft)}
.error{margin:0;font-size:14px;color:#A12B14;background:#FFF1EC;border:2px solid #C8361E;padding:8px 10px}
.empty{background:var(--paper);border:2px dashed var(--ink-soft);padding:20px;text-align:center;color:var(--ink-soft)}
.list{display:flex;flex-direction:column;gap:14px}
.card{background:var(--paper);border:3px solid var(--ink);box-shadow:4px 4px 0 var(--ink);padding:14px 16px;display:flex;flex-direction:column;gap:10px}
.card[data-status="취소"]{opacity:.7}
.card-top{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap}
.name{font-family:var(--display);font-size:21px;line-height:1.2;margin:0}
.people{font-size:14px;color:var(--ink-soft)}
.pill{margin-left:auto;font-size:13px;border:2px solid var(--ink);padding:0 8px}
.pill[data-s="대기"]{background:var(--wait)} .pill[data-s="확정"]{background:var(--ok)}
.pill[data-s="보류"]{background:var(--hold)} .pill[data-s="취소"]{background:var(--cancel)}
.at{font-size:12px;color:var(--ink-soft);width:100%}
dl{margin:0;display:grid;grid-template-columns:5.5em minmax(0,1fr);gap:4px 10px}
dt{font-size:13px;color:var(--ink-soft)}
dd{margin:0;overflow-wrap:anywhere;white-space:pre-wrap}
.wishes{margin:0;padding:0;list-style:none;font-variant-numeric:tabular-nums}
.contact{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.contact span{user-select:all}
.mini{font-size:12px;background:var(--paper);border:1.5px solid var(--ink);padding:0 6px}
.statusbar{display:flex;gap:0;flex-wrap:wrap}
.statusbar button{font-size:14px;background:var(--paper);border:2px solid var(--ink);padding:5px 12px}
.statusbar button+button{border-left:0}
.statusbar button[aria-pressed="true"][data-s="대기"]{background:var(--wait)}
.statusbar button[aria-pressed="true"][data-s="확정"]{background:var(--ok)}
.statusbar button[aria-pressed="true"][data-s="보류"]{background:var(--hold)}
.statusbar button[aria-pressed="true"][data-s="취소"]{background:var(--cancel)}
.memo{display:flex;flex-direction:column;gap:6px}
.memo label{font-size:13px;color:var(--ink-soft)}
.memo textarea{font:inherit;font-size:15px;color:var(--ink);background:#FFFDF8;border:2px solid var(--ink);padding:6px 8px;resize:vertical;min-height:2.6em;width:100%}
.memo-row{display:flex;gap:8px;align-items:center}
.memo-row .saved{font-size:12px;color:var(--leaf)}
.save{font-size:13px;background:var(--peel);border:2px solid var(--ink);padding:3px 10px}
.del{margin-left:auto;font-size:13px;background:none;border:0;border-bottom:1.5px dashed var(--ink-soft);color:var(--ink-soft);padding:2px 0}
.del.armed{color:#A12B14;border-color:#A12B14;font-weight:700}
@media (prefers-reduced-motion:no-preference){.card{transition:opacity .2s}}
</style>
</head>
<body>
<div class="wrap">
  <header>
    <svg viewBox="0 0 13 11" shape-rendering="crispEdges" aria-hidden="true"><rect x="6" y="0" width="2" height="1" fill="#3B2416"/><rect x="5" y="1" width="1" height="1" fill="#3B2416"/><rect x="6" y="1" width="1" height="1" fill="#2F6E37"/><rect x="7" y="1" width="1" height="1" fill="#5AA65A"/><rect x="8" y="1" width="1" height="1" fill="#3B2416"/><rect x="3" y="2" width="7" height="1" fill="#3B2416"/><rect x="2" y="3" width="1" height="1" fill="#3B2416"/><rect x="3" y="3" width="2" height="1" fill="#FFB347"/><rect x="5" y="3" width="5" height="1" fill="#F98A1C"/><rect x="10" y="3" width="1" height="1" fill="#3B2416"/><rect x="1" y="4" width="1" height="1" fill="#3B2416"/><rect x="2" y="4" width="2" height="1" fill="#FFB347"/><rect x="4" y="4" width="1" height="1" fill="#3B2416"/><rect x="5" y="4" width="3" height="1" fill="#F98A1C"/><rect x="8" y="4" width="1" height="1" fill="#3B2416"/><rect x="9" y="4" width="2" height="1" fill="#F98A1C"/><rect x="11" y="4" width="1" height="1" fill="#3B2416"/><rect x="1" y="5" width="1" height="1" fill="#3B2416"/><rect x="2" y="5" width="2" height="1" fill="#FFB347"/><rect x="4" y="5" width="7" height="1" fill="#F98A1C"/><rect x="11" y="5" width="1" height="1" fill="#3B2416"/><rect x="1" y="6" width="1" height="1" fill="#3B2416"/><rect x="2" y="6" width="1" height="1" fill="#FFB347"/><rect x="3" y="6" width="2" height="1" fill="#FF7B7B"/><rect x="5" y="6" width="1" height="1" fill="#F98A1C"/><rect x="6" y="6" width="1" height="1" fill="#3B2416"/><rect x="7" y="6" width="1" height="1" fill="#F98A1C"/><rect x="8" y="6" width="2" height="1" fill="#FF7B7B"/><rect x="10" y="6" width="1" height="1" fill="#F98A1C"/><rect x="11" y="6" width="1" height="1" fill="#3B2416"/><rect x="1" y="7" width="1" height="1" fill="#3B2416"/><rect x="2" y="7" width="2" height="1" fill="#FFB347"/><rect x="4" y="7" width="2" height="1" fill="#F98A1C"/><rect x="6" y="7" width="1" height="1" fill="#3B2416"/><rect x="7" y="7" width="4" height="1" fill="#F98A1C"/><rect x="11" y="7" width="1" height="1" fill="#3B2416"/><rect x="2" y="8" width="1" height="1" fill="#3B2416"/><rect x="3" y="8" width="1" height="1" fill="#FFB347"/><rect x="4" y="8" width="6" height="1" fill="#F98A1C"/><rect x="10" y="8" width="1" height="1" fill="#3B2416"/><rect x="3" y="9" width="7" height="1" fill="#3B2416"/><rect x="3" y="10" width="2" height="1" fill="#3B2416"/><rect x="8" y="10" width="2" height="1" fill="#3B2416"/></svg>
    <div class="head-text">
      <h1>귤 하우스 관리실</h1>
      <p class="sub">홈페이지 방문·모임 신청이 여기 쌓여요. 최신 신청이 맨 위예요.</p>
    </div>
    <button type="button" class="refresh" id="refresh">새로고침</button>
  </header>
  <div class="filters programs" id="programs" role="group" aria-label="프로그램별로 보기"></div>
  <div class="filters" id="filters" role="group" aria-label="상태별로 보기"></div>
  <p class="state" id="state" aria-live="polite">불러오는 중…</p>
  <p class="error" id="error" role="alert" hidden></p>
  <div class="list" id="list"></div>
</div>

<script>
const KEY = <?!= JSON.stringify(key) ?>;
const STATUSES = ['대기','확정','보류','취소'];
let items = [], filter = '전체', program = '모든 프로그램';
const drafts = {};   // unsaved memo text survives re-renders and refreshes
const $ = id => document.getElementById(id);

function call(fn, ...args){
  return new Promise((resolve, reject) => {
    google.script.run.withSuccessHandler(resolve).withFailureHandler(e => reject(e))[fn](KEY, ...args);
  });
}
function el(tag, attrs, ...kids){
  const n = document.createElement(tag);
  for (const [k,v] of Object.entries(attrs || {})){
    if (k === 'text') n.textContent = v;
    else if (k === 'on') for (const [ev,fn] of Object.entries(v)) n.addEventListener(ev, fn);
    else n.setAttribute(k, v);
  }
  for (const kid of kids) if (kid != null) n.append(kid);
  return n;
}
function when(iso){
  const d = new Date(iso);
  if (isNaN(d)) return iso;
  return d.toLocaleString('ko-KR', {month:'long', day:'numeric', weekday:'short', hour:'2-digit', minute:'2-digit'});
}
function showError(msg){ $('error').textContent = msg; $('error').hidden = !msg; }

async function load(){
  $('state').textContent = '불러오는 중…';
  try {
    items = await call('listRequests');
    showError('');
    $('state').textContent = '마지막으로 불러온 시각 ' + new Date().toLocaleTimeString('ko-KR', {hour:'2-digit', minute:'2-digit'});
    render();
  } catch(e){
    $('state').textContent = '';
    showError('신청을 불러오지 못했어요. ' + (e && e.message ? e.message : '잠시 후 새로고침해 주세요.'));
  }
}

function inProgram(i){ return program === '모든 프로그램' || i.program === program; }
function renderFilters(){
  const names = [...new Set(items.map(i => i.program))];
  if (program !== '모든 프로그램' && !names.includes(program)) program = '모든 프로그램';
  $('programs').hidden = names.length < 2;
  $('programs').replaceChildren(...['모든 프로그램', ...names].map(n =>
    el('button', {type:'button', 'aria-pressed': String(program === n), on:{click:() => { program = n; render(); }}},
      n + ' ' + (n === '모든 프로그램' ? items.length : items.filter(i => i.program === n).length))
  ));
  const pool = items.filter(inProgram);
  const counts = {전체: pool.length};
  for (const s of STATUSES) counts[s] = pool.filter(i => i.status === s).length;
  $('filters').replaceChildren(...['전체', ...STATUSES].map(s =>
    el('button', {type:'button', 'aria-pressed': String(filter === s), on:{click:() => { filter = s; render(); }}}, s + ' ' + counts[s])
  ));
}

function render(){
  renderFilters();
  const pool = items.filter(inProgram);
  const shown = filter === '전체' ? pool : pool.filter(i => i.status === filter);
  if (!shown.length){
    $('list').replaceChildren(el('div', {class:'empty', text: items.length
      ? '이 상태의 신청이 없어요.'
      : '아직 신청이 없어요. 홈페이지에서 신청이 들어오면 여기 쌓이고, 메일로도 알려드려요.'}));
    return;
  }
  $('list').replaceChildren(...shown.map(card));
}

function card(r){
  const pill = el('span', {class:'pill', 'data-s': r.status, text: r.status});
  const c = el('article', {class:'card', 'data-status': r.status});

  const copyBtn = el('button', {type:'button', class:'mini', on:{click: async () => {
    try { await navigator.clipboard.writeText(r.contact); copyBtn.textContent = '복사됨'; }
    catch(e){ const range = document.createRange(); range.selectNodeContents(contactText); const s = getSelection(); s.removeAllRanges(); s.addRange(range); copyBtn.textContent = '선택됨'; }
    setTimeout(() => { copyBtn.textContent = '복사'; }, 1500);
  }}}, '복사');
  const contactText = el('span', {text: r.contact});

  const details = el('dl', {},
    el('dt', {text:'전화번호'}), el('dd', {}, el('div', {class:'contact'}, contactText, copyBtn)),
    ...(r.insta ? [el('dt', {text:'인스타'}), el('dd', {text: r.insta})] : []),
    el('dt', {text:'날짜·시간'}),
    el('dd', {}, r.wishes.length ? el('ol', {class:'wishes'}, ...r.wishes.map((w,i) => el('li', {text: r.wishes.length > 1 ? (i+1) + '순위 · ' + w : w}))) : '미정')
  );
  if (r.book) details.append(el('dt', {text:'가져올 책'}), el('dd', {text: r.book}));
  if (r.source) details.append(el('dt', {text:'알게 된 곳'}), el('dd', {text: r.source}));
  if (r.message) details.append(el('dt', {text:'한마디'}), el('dd', {text: r.message}));

  const bar = el('div', {class:'statusbar', role:'group', 'aria-label': r.name + ' 신청 상태'});
  for (const s of STATUSES){
    bar.append(el('button', {type:'button', 'data-s': s, 'aria-pressed': String(r.status === s), on:{click: async () => {
      if (r.status === s) return;
      const before = r.status; r.status = s; render();
      try { await call('updateRequest', r.id, {status: s}); showError(''); }
      catch(e){ r.status = before; render(); showError('상태를 바꾸지 못했어요. ' + (e && e.message || '')); }
    }}}, s));
  }

  const memoId = 'memo-' + r.id;
  const saved = el('span', {class:'saved'});
  const memo = el('textarea', {id: memoId, rows:'2', maxlength:'1000', placeholder:'예: 12/14 14시로 확정, 주소 보냄'});
  memo.value = drafts[r.id] != null ? drafts[r.id] : (r.memo || '');
  memo.addEventListener('input', () => { drafts[r.id] = memo.value; saved.textContent = ''; });
    const saveBtn = el('button', {type:'button', class:'save', on:{click: async () => {
    saveBtn.disabled = true; saved.textContent = '저장 중…';
    try { await call('updateRequest', r.id, {memo: memo.value}); r.memo = memo.value; delete drafts[r.id]; saved.textContent = '저장됨'; showError(''); }
    catch(e){ saved.textContent = ''; showError('메모를 저장하지 못했어요. ' + (e && e.message || '')); }
    saveBtn.disabled = false;
  }}}, '메모 저장');

  let armTimer = null;
  const del = el('button', {type:'button', class:'del', on:{click: async () => {
    if (!del.classList.contains('armed')){
      del.classList.add('armed'); del.textContent = '한 번 더 누르면 삭제';
      armTimer = setTimeout(() => { del.classList.remove('armed'); del.textContent = '신청 삭제'; }, 3000);
      return;
    }
    clearTimeout(armTimer); del.disabled = true;
    try { await call('deleteRequest', r.id); items = items.filter(i => i !== r); render(); showError(''); }
    catch(e){ del.disabled = false; showError('삭제하지 못했어요. ' + (e && e.message || '')); }
  }}}, '신청 삭제');

  c.append(
    el('span', {class:'program', text: r.program}),
    el('div', {class:'card-top'}, el('h2', {class:'name', text: r.name}), el('span', {class:'people', text: r.people}), pill, el('span', {class:'at', text: '접수 ' + when(r.at)})),
    details,
    bar,
    el('div', {class:'memo'}, el('label', {for: memoId, text:'메모 (나만 봐요)'}), memo, el('div', {class:'memo-row'}, saveBtn, saved, del))
  );
  return c;
}

$('refresh').addEventListener('click', load);
const typing = () => document.activeElement && document.activeElement.tagName === 'TEXTAREA';
document.addEventListener('visibilitychange', () => { if (!document.hidden && !typing()) load(); });
setInterval(() => { if (!document.hidden && !typing()) load(); }, 120000);
load();
</script>
</body>
</html>
`;
// ==ADMIN_HTML_END==

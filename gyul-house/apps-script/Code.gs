/**
 * 귤 하우스 방문 신청 접수 (Google Apps Script)
 *
 * 이 스크립트는 구글 시트에 붙어서 세 가지 일을 해요.
 *   1. 홈페이지 신청 양식에서 보낸 신청(책읽기 방문, 모임)을 '신청' 시트에 한 줄씩 쌓아요.
 *   2. 새 신청이 오면 NOTIFY_EMAIL 과 이 스크립트를 만든 구글 계정 메일로 알림을 보내요.
 *   3. 웹 앱 주소 뒤에 ?admin=관리자키 를 붙여 열면 관리자 페이지를 보여줘요.
 *
 * 처음 한 번은 편집기에서 setup 함수를 실행하세요. 관리자 키가 만들어지고
 * 시트 머리글이 준비돼요. 자세한 순서는 설정 안내 문서를 보세요.
 */

const NOTIFY_EMAIL = 'essayhee1@gmail.com';
const SHEET_NAME = '신청';
const STATUSES = ['대기', '확정', '보류', '취소'];
const HEADERS = ['신청ID', '접수시각', '상태', '프로그램', '이름', '전화번호', '인스타', '인원', '희망1', '희망2', '희망3', '가져올 책', '알게 된 경로', '한마디', '메모'];
const COL = { id: 1, at: 2, status: 3, memo: 15 };
const DEFAULT_PROGRAM = '2시간 책읽기';

/* ---------- 처음 설정 ---------- */

function setup() {
  sheet_();
  const props = PropertiesService.getScriptProperties();
  let key = props.getProperty('ADMIN_KEY');
  if (!key) {
    key = Utilities.getUuid().replace(/-/g, '');
    props.setProperty('ADMIN_KEY', key);
  }
  MailApp.getRemainingDailyQuota(); // 메일 보내기 권한을 이때 함께 받아 둬요
  Logger.log('준비됐어요. 관리자 키: ' + key);
  Logger.log('관리자 페이지 = 웹 앱 주소(…/exec) 뒤에 ?admin=' + key);
}

/** 관리자 키를 새로 바꿔요. 관리자 주소가 다른 사람에게 알려졌을 때 실행하세요. */
function resetAdminKey() {
  PropertiesService.getScriptProperties().deleteProperty('ADMIN_KEY');
  setup();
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
    const t = HtmlService.createTemplateFromFile('admin');
    t.key = key;
    return t.evaluate()
      .setTitle('귤 하우스 관리실')
      .addMetaTag('viewport', 'width=device-width, initial-scale=1');
  }
  return HtmlService.createHtmlOutput('<p style="font-family:sans-serif;padding:24px">귤 하우스 신청을 받는 주소예요.</p>')
    .setTitle('귤 하우스');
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
  const html = '<!doctype html><html lang="ko"><head><meta charset="utf-8">' +
    '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Jua&family=Gowun+Dodum&display=swap">' +
    '<style>body{margin:0;background:#E3EFD3;color:#3B2416;font-family:"Gowun Dodum",sans-serif;padding:40px 16px}' +
    '.c{max-width:440px;margin:0 auto;background:#fff;border:3px solid #3B2416;box-shadow:5px 5px 0 #3B2416;padding:24px}' +
    'h1{font-family:Jua,sans-serif;font-weight:400;font-size:26px;margin:0 0 12px}p{margin:0 0 10px;font-size:17px;line-height:1.7}' +
    '.s{font-size:14px;color:#6B5A4D}.o{display:inline-block;width:28px;height:28px;border-radius:50%;background:#F98A1C;border:3px solid #3B2416;margin-bottom:12px}</style>' +
    '</head><body><div class="c"><div class="o"></div>' + body + '</div></body></html>';
  return HtmlService.createHtmlOutput(html).setTitle('귤 하우스 신청').addMetaTag('viewport', 'width=device-width, initial-scale=1');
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

function sheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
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

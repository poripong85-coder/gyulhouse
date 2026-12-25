export async function call<T = unknown>(url: string, method = 'GET', data?: object | FormData): Promise<T> {
  const form = data instanceof FormData;
  const r = await fetch(url, { method, headers: data && !form ? { 'Content-Type': 'application/json' } : undefined, body: form ? data : data ? JSON.stringify(data) : undefined }).catch(() => { throw new Error('인터넷 연결을 확인해 주세요.'); });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || '잠시 문제가 생겼어요.');
  return j;
}
export const say = (e: unknown) => (e instanceof Error ? e.message : '잠시 문제가 생겼어요.');

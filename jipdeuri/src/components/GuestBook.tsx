'use client';
import { useState } from 'react';
import { call, say } from './client';

export type Note = { id: string; name: string; body: string; created: number };
export function GuestBook({ slug, first, owner }: { slug: string; first: Note[]; owner: boolean }) {
  const [notes, setNotes] = useState(first), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); const el = e.currentTarget, f = new FormData(el); setBusy(true); setErr('');
    try { setNotes(await call<Note[]>('/api/notes', 'POST', { slug, name: f.get('name'), body: f.get('body') })); el.reset(); } catch (x) { setErr(say(x)); }
    setBusy(false);
  }
  return (
    <section className="card peel" aria-labelledby="gb"><h2 id="gb">방명록</h2>
      <form onSubmit={submit} className="room"><label className="f">이름<input name="name" required maxLength={12} /></label><label className="f">집들이 한마디<textarea name="body" required maxLength={200} /></label>{err && <p className="err" role="alert">{err}</p>}<button className="btn" disabled={busy}>남기기</button></form>
      {notes.length > 0 && <ul className="guest">{notes.map(n => <li key={n.id}><div className="row between"><b>{n.name}</b>{owner && <button className="link" aria-label={`${n.name}님의 글 지우기`} onClick={async () => { try { await call('/api/notes', 'DELETE', { id: n.id }); setNotes(notes.filter(x => x.id !== n.id)); } catch (x) { setErr(say(x)); } }}>지우기</button>}</div><p>{n.body}</p></li>)}</ul>}
    </section>
  );
}

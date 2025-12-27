import { useRouter } from 'next/router';
import useSWR, { mutate } from 'swr';
import { FormEvent, useState } from 'react';
import { apiFetch } from '../../../lib/fetcher';

type Message = { id: string; body: string; lang: string; created_at: string; translations?: any };

export default function DealChat() {
  const router = useRouter();
  const { id } = router.query as { id: string };
  const { data } = useSWR<Message[]>(id ? `/deals/${id}/messages` : null, apiFetch);
  const [body, setBody] = useState('');

  const send = async (e: FormEvent) => {
    e.preventDefault();
    if (!id || !body) return;
    await apiFetch(`/deals/${id}/messages`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ body, lang: 'ru' }),
    });
    setBody('');
    mutate(`/deals/${id}/messages`);
  };

  return (
    <div>
      <div className="card">
        <h2>Чат</h2>
        <form onSubmit={send} className="stack">
          <input style={{ flex: 1, padding: 8 }} value={body} onChange={(e) => setBody(e.target.value)} placeholder="Сообщение" />
          <button className="btn" type="submit">
            Отправить
          </button>
        </form>
      </div>
      {(data || []).map((m) => (
        <div className="card" key={m.id}>
          <div>{m.body}</div>
          <div style={{ fontSize: 12, color: '#64748b' }}>
            {m.lang} • {new Date(m.created_at).toLocaleString()}
          </div>
        </div>
      ))}
    </div>
  );
}


import { useRouter } from 'next/router';
import useSWR, { mutate } from 'swr';
import { apiFetch } from '../../../lib/fetcher';
import { useState } from 'react';

type Item = { id: string; code: string; title: string; status: string; comment?: string };
type Checklist = { id: string; status: string; items: Item[] };

function CustomsItemRow({ dealId, item }: { dealId: string; item: Item }) {
  const [status, setStatus] = useState(item.status);
  const [comment, setComment] = useState(item.comment || '');
  const save = async () => {
    await apiFetch(`/deals/${dealId}/customs/items/${item.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status, comment: comment || undefined }),
    });
    mutate(`/deals/${dealId}/customs`);
  };
  return (
    <div style={{ borderTop: '1px solid #eef2f7', paddingTop: 10, marginTop: 10 }}>
      <div>
        <strong>{item.title}</strong> <span style={{ color: '#64748b' }}>({item.code})</span>
      </div>
      <div className="stack" style={{ marginTop: 8, flexWrap: 'wrap' }}>
        <select value={status} onChange={(e) => setStatus(e.target.value)} style={{ padding: 8 }}>
          <option value="pending">pending</option>
          <option value="in_progress">in_progress</option>
          <option value="done">done</option>
          <option value="blocked">blocked</option>
        </select>
        <input style={{ flex: 1, padding: 8 }} value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Комментарий" />
        <button className="btn" onClick={save}>
          Сохранить
        </button>
      </div>
    </div>
  );
}

export default function CustomsPage() {
  const router = useRouter();
  const { id } = router.query as { id: string };
  const { data } = useSWR<Checklist>(id ? `/deals/${id}/customs` : null, apiFetch);

  if (!data) return <div className="card">Загрузка...</div>;

  return (
    <div className="card">
      <h2>Таможня: чек-лист</h2>
      {(data.items || []).map((i) => (
        <CustomsItemRow key={i.id} dealId={id} item={i} />
      ))}
    </div>
  );
}


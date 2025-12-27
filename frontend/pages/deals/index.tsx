import Link from 'next/link';
import useSWR, { mutate } from 'swr';
import { FormEvent, useEffect, useState } from 'react';
import { apiFetch } from '../../lib/fetcher';

type Deal = { id: string; title_ru: string; current_stage: string; status: string };

export default function Deals() {
  const { data } = useSWR<Deal[]>('/deals?limit=50', apiFetch);
  const [activeOrgId, setActiveOrgId] = useState<string | null>(null);
  const [title, setTitle] = useState('');

  useEffect(() => {
    const stored = typeof window !== 'undefined' ? localStorage.getItem('active_org_id') : null;
    setActiveOrgId(stored);
  }, []);

  const create = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeOrgId) return;
    await apiFetch('/deals', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ org_id: activeOrgId, title }),
    });
    setTitle('');
    mutate('/deals?limit=50');
  };

  return (
    <div>
      <div className="card">
        <h2>Сделки</h2>
        <form onSubmit={create} className="stack">
          <input
            style={{ flex: 1, padding: 8 }}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Название сделки (RU)"
          />
          <button className="btn" type="submit" disabled={!activeOrgId || !title}>
            Создать
          </button>
        </form>
        {!activeOrgId && (
          <div style={{ marginTop: 8, color: '#b45309' }}>
            Выберите активную организацию в меню слева или создайте её в разделе <Link href="/orgs">«Организации»</Link>.
          </div>
        )}
      </div>

      {(data || []).map((d) => (
        <div className="card stack" key={d.id}>
          <div style={{ flex: 1 }}>
            <div>
              <strong>{d.title_ru}</strong>
            </div>
            <div style={{ color: '#475569' }}>
              Этап: {d.current_stage} • Статус: {d.status}
            </div>
          </div>
          <Link className="btn" href={`/deals/${d.id}`}>
            Открыть
          </Link>
        </div>
      ))}
    </div>
  );
}

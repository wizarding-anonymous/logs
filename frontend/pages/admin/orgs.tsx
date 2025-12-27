import useSWR, { mutate } from 'swr';
import { apiFetch } from '../../lib/fetcher';
import { useState } from 'react';

type Org = { id: string; name_ru: string; inn?: string; ogrn?: string; kyb_status: string; created_at: string };

export default function AdminOrgsPage() {
  const { data } = useSWR<Org[]>('/admin/orgs', apiFetch);
  const [note, setNote] = useState('');

  const setStatus = async (orgId: string, kyb_status: string) => {
    await apiFetch(`/admin/orgs/${orgId}/kyb`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ kyb_status, note: note || undefined }),
    });
    mutate('/admin/orgs');
  };

  return (
    <div>
      <div className="card">
        <h2>Backoffice: организации (KYB)</h2>
        <input style={{ width: '100%', padding: 8 }} value={note} onChange={(e) => setNote(e.target.value)} placeholder="note (опц.)" />
      </div>
      {(data || []).map((o) => (
        <div className="card" key={o.id}>
          <div className="stack" style={{ justifyContent: 'space-between' }}>
            <div>
              <div>
                <strong>{o.name_ru}</strong>
              </div>
              <div style={{ color: '#64748b' }}>{o.id}</div>
              <div style={{ color: '#64748b' }}>KYB: {o.kyb_status}</div>
            </div>
            <div className="stack">
              <button className="btn" onClick={() => setStatus(o.id, 'pending')}>
                pending
              </button>
              <button className="btn" onClick={() => setStatus(o.id, 'approved')}>
                approved
              </button>
              <button className="btn" onClick={() => setStatus(o.id, 'rejected')}>
                rejected
              </button>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}


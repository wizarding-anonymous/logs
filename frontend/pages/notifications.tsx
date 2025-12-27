import useSWR, { mutate } from 'swr';
import { apiFetch } from '../lib/fetcher';

type Notification = { id: string; channel: string; payload: any; read: boolean; created_at: string };

export default function NotificationsPage() {
  const { data } = useSWR<Notification[]>('/notifications', apiFetch);

  const markRead = async (id: string) => {
    await apiFetch(`/notifications/${id}/read`, { method: 'PATCH' });
    mutate('/notifications');
  };

  return (
    <div>
      <div className="card">
        <h2>Уведомления</h2>
      </div>
      {(data || []).map((n) => (
        <div className="card" key={n.id} style={{ opacity: n.read ? 0.6 : 1 }}>
          <div className="stack" style={{ justifyContent: 'space-between' }}>
            <div>
              <div>
                <strong>{n.payload?.type || n.channel}</strong>
              </div>
              <div style={{ color: '#64748b' }}>{new Date(n.created_at).toLocaleString()}</div>
              {n.payload?.deal_id && <div style={{ color: '#64748b' }}>Сделка: {n.payload.deal_id}</div>}
            </div>
            {!n.read && (
              <button className="btn" onClick={() => markRead(n.id)}>
                Прочитано
              </button>
            )}
          </div>
          <pre style={{ whiteSpace: 'pre-wrap', fontSize: 12, color: '#334155', marginTop: 10 }}>{JSON.stringify(n.payload, null, 2)}</pre>
        </div>
      ))}
    </div>
  );
}


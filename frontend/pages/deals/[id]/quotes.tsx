import { FormEvent, useState } from 'react';
import { useRouter } from 'next/router';
import useSWR, { mutate } from 'swr';
import { apiFetch } from '../../../lib/fetcher';
import { sessionRoles, useSession } from '../../../lib/useSession';

type Quote = {
  id: string;
  total_price?: number;
  currency?: string;
  incoterm?: string;
  lead_time_days?: number;
  note?: string;
  status: string;
  supplier_org: { id: string; name_ru: string };
  created_at: string;
};

export default function QuotesPage() {
  const router = useRouter();
  const { id } = router.query as { id: string };
  const { session } = useSession();
  const roles = sessionRoles(session);

  const { data } = useSWR<Quote[]>(id ? `/deals/${id}/quotes` : null, apiFetch);

  const [price, setPrice] = useState('0');
  const [currency, setCurrency] = useState('USD');
  const [incoterm, setIncoterm] = useState('FOB');
  const [lead, setLead] = useState('30');
  const [note, setNote] = useState('');

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!id) return;
    await apiFetch(`/deals/${id}/quotes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        total_price: Number(price),
        currency,
        incoterm,
        lead_time_days: Number(lead),
        note: note || undefined,
      }),
    });
    setNote('');
    mutate(`/deals/${id}/quotes`);
  };

  const select = async (quoteId: string) => {
    await apiFetch(`/deals/${id}/quotes/${quoteId}/select`, { method: 'POST' });
    mutate(`/deals/${id}/quotes`);
    mutate(`/deals/${id}`);
  };

  return (
    <div>
      <div className="card">
        <h2>RFQ / Quotes</h2>
        {roles.includes('supplier_manager') && (
          <form onSubmit={submit} className="stack" style={{ flexWrap: 'wrap' }}>
            <input style={{ width: 120, padding: 8 }} value={price} onChange={(e) => setPrice(e.target.value)} placeholder="price" />
            <input style={{ width: 90, padding: 8 }} value={currency} onChange={(e) => setCurrency(e.target.value)} placeholder="currency" />
            <input style={{ width: 90, padding: 8 }} value={incoterm} onChange={(e) => setIncoterm(e.target.value)} placeholder="incoterm" />
            <input style={{ width: 120, padding: 8 }} value={lead} onChange={(e) => setLead(e.target.value)} placeholder="lead_time_days" />
            <input style={{ flex: 1, padding: 8 }} value={note} onChange={(e) => setNote(e.target.value)} placeholder="note (опц.)" />
            <button className="btn" type="submit">
              Отправить quote
            </button>
          </form>
        )}
        {!roles.includes('supplier_manager') && <div style={{ color: '#64748b' }}>Отправка quote доступна роли supplier_manager.</div>}
      </div>

      {(data || []).map((q) => (
        <div className="card stack" key={q.id} style={{ justifyContent: 'space-between' }}>
          <div>
            <div>
              <strong>{q.supplier_org?.name_ru}</strong>
            </div>
            <div style={{ color: '#475569' }}>
              {q.total_price} {q.currency} • {q.incoterm} • lead: {q.lead_time_days}d • {q.status}
            </div>
            {q.note && <div style={{ color: '#64748b' }}>{q.note}</div>}
          </div>
          {roles.includes('importer_admin') && q.status !== 'selected' && (
            <button className="btn" onClick={() => select(q.id)}>
              Выбрать
            </button>
          )}
        </div>
      ))}
    </div>
  );
}


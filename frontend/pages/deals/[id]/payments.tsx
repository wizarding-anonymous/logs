import { FormEvent, useState } from 'react';
import { useRouter } from 'next/router';
import useSWR, { mutate } from 'swr';
import { apiFetch } from '../../../lib/fetcher';

type Payment = { id: string; title: string; amount: number; currency: string; status: string; due_at?: string; created_at: string };

export default function PaymentsPage() {
  const router = useRouter();
  const { id } = router.query as { id: string };
  const { data } = useSWR<Payment[]>(id ? `/deals/${id}/payments` : null, apiFetch);

  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('0');
  const [currency, setCurrency] = useState('USD');
  const [dueAt, setDueAt] = useState('');

  const create = async (e: FormEvent) => {
    e.preventDefault();
    if (!id) return;
    await apiFetch(`/deals/${id}/payments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title,
        amount: Number(amount),
        currency,
        due_at: dueAt || undefined,
      }),
    });
    setTitle('');
    setAmount('0');
    setDueAt('');
    mutate(`/deals/${id}/payments`);
  };

  const confirm = async (paymentId: string) => {
    await apiFetch(`/deals/${id}/payments/${paymentId}/confirm`, { method: 'PATCH' });
    mutate(`/deals/${id}/payments`);
  };

  return (
    <div>
      <div className="card">
        <h2>Оплаты (учет, без реальных платежей)</h2>
        <form onSubmit={create} className="stack" style={{ flexWrap: 'wrap' }}>
          <input style={{ flex: 2, padding: 8 }} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="milestone title" />
          <input style={{ width: 120, padding: 8 }} value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="amount" />
          <input style={{ width: 90, padding: 8 }} value={currency} onChange={(e) => setCurrency(e.target.value)} placeholder="currency" />
          <input style={{ width: 220, padding: 8 }} value={dueAt} onChange={(e) => setDueAt(e.target.value)} placeholder="due_at (ISO, опц.)" />
          <button className="btn" type="submit" disabled={!title}>
            Добавить
          </button>
        </form>
      </div>

      {(data || []).map((p) => (
        <div className="card stack" key={p.id} style={{ justifyContent: 'space-between' }}>
          <div>
            <div>
              <strong>{p.title}</strong>
            </div>
            <div style={{ color: '#475569' }}>
              {p.amount} {p.currency} • {p.status} • due: {p.due_at ? new Date(p.due_at).toLocaleString() : '—'}
            </div>
          </div>
          {(p.status === 'planned' || p.status === 'overdue') && (
            <button className="btn" onClick={() => confirm(p.id)}>
              Подтвердить
            </button>
          )}
        </div>
      ))}
    </div>
  );
}


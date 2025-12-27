import { FormEvent, useState } from 'react';
import { useRouter } from 'next/router';
import useSWR, { mutate } from 'swr';
import { apiFetch } from '../../../lib/fetcher';

type Inspection = { id: string; status: string; summary?: string; report_doc?: { id: string; filename: string } };

export default function InspectionPage() {
  const router = useRouter();
  const { id } = router.query as { id: string };
  const { data } = useSWR<Inspection>(id ? `/deals/${id}/inspection` : null, apiFetch);

  const [reportDocId, setReportDocId] = useState('');
  const [summary, setSummary] = useState('');

  const complete = async (e: FormEvent) => {
    e.preventDefault();
    if (!id || !reportDocId) return;
    await apiFetch(`/deals/${id}/inspection/complete`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ report_doc_id: reportDocId, summary: summary || undefined }),
    });
    setReportDocId('');
    setSummary('');
    mutate(`/deals/${id}/inspection`);
  };

  if (!data) return <div className="card">Загрузка...</div>;

  return (
    <div>
      <div className="card">
        <h2>Инспекция качества (QC)</h2>
        <div>
          Статус: <strong>{data.status}</strong>
        </div>
        {data.report_doc && (
          <div>
            Отчет: {data.report_doc.filename} ({data.report_doc.id})
          </div>
        )}
        {data.summary && <div>Итог: {data.summary}</div>}
      </div>

      <div className="card">
        <h3>Завершить инспекцию</h3>
        <form onSubmit={complete} className="stack" style={{ flexWrap: 'wrap' }}>
          <input
            style={{ flex: 1, padding: 8 }}
            value={reportDocId}
            onChange={(e) => setReportDocId(e.target.value)}
            placeholder="report_doc_id (из раздела «Документы»)"
          />
          <input style={{ flex: 2, padding: 8 }} value={summary} onChange={(e) => setSummary(e.target.value)} placeholder="summary (опц.)" />
          <button className="btn" type="submit">
            Завершить
          </button>
        </form>
      </div>
    </div>
  );
}


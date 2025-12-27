import { useRouter } from 'next/router';
import useSWR from 'swr';
import { apiFetch } from '../../../lib/fetcher';

type Template = { code: string; title_ru: string; title_cn?: string; required: boolean; stage_code?: string };
type Doc = { id: string; filename: string; type: string; version: number; created_at: string };
type Row = { template: Template; status: string; documents: Doc[] };

export default function DossierPage() {
  const router = useRouter();
  const { id } = router.query as { id: string };
  const { data } = useSWR<Row[]>(id ? `/deals/${id}/dossier` : null, apiFetch);

  if (!data) return <div className="card">Загрузка...</div>;

  return (
    <div className="card">
      <h2>Досье сделки</h2>
      {data.map((r) => (
        <div key={r.template.code} style={{ borderTop: '1px solid #eef2f7', paddingTop: 10, marginTop: 10 }}>
          <div className="stack" style={{ justifyContent: 'space-between' }}>
            <div>
              <strong>{r.template.title_ru}</strong> <span style={{ color: '#64748b' }}>({r.template.code})</span>
            </div>
            <div style={{ color: r.status === 'missing' ? '#b91c1c' : '#16a34a' }}>{r.status}</div>
          </div>
          {r.documents?.slice(0, 3).map((d) => (
            <div key={d.id} style={{ color: '#64748b', marginTop: 6 }}>
              v{d.version} • {d.filename} • {new Date(d.created_at).toLocaleString()}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}


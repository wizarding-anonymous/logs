import { FormEvent, useState } from 'react';
import { useRouter } from 'next/router';
import useSWR, { mutate } from 'swr';
import { apiFetch } from '../../../lib/fetcher';

type Doc = {
  id: string;
  type: string;
  version: number;
  version_of?: string;
  filename: string;
  mime: string;
  visibility: string;
  locale: string;
  scan_status: string;
  created_at: string;
};

type Comment = { id: string; body: string; created_at: string };

function Comments({ dealId, docId }: { dealId: string; docId: string }) {
  const { data } = useSWR<Comment[]>(`/deals/${dealId}/documents/${docId}/comments`, apiFetch);
  const [body, setBody] = useState('');

  const send = async (e: FormEvent) => {
    e.preventDefault();
    if (!body) return;
    await apiFetch(`/deals/${dealId}/documents/${docId}/comments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ body }),
    });
    setBody('');
    mutate(`/deals/${dealId}/documents/${docId}/comments`);
  };

  return (
    <div style={{ marginTop: 8 }}>
      <form onSubmit={send} className="stack">
        <input style={{ flex: 1, padding: 8 }} value={body} onChange={(e) => setBody(e.target.value)} placeholder="Комментарий" />
        <button className="btn" type="submit">
          Отправить
        </button>
      </form>
      {(data || []).map((c) => (
        <div key={c.id} style={{ marginTop: 8, padding: 8, background: '#f8fafc', borderRadius: 8 }}>
          <div>{c.body}</div>
          <div style={{ fontSize: 12, color: '#64748b' }}>{new Date(c.created_at).toLocaleString()}</div>
        </div>
      ))}
    </div>
  );
}

export default function DealDocuments() {
  const router = useRouter();
  const { id } = router.query as { id: string };
  const { data } = useSWR<Doc[]>(id ? `/deals/${id}/documents` : null, apiFetch);

  const [file, setFile] = useState<File | null>(null);
  const [type, setType] = useState('generic');
  const [visibility, setVisibility] = useState('all');
  const [locale, setLocale] = useState('ru');
  const [versionOf, setVersionOf] = useState('');

  const upload = async (e: FormEvent) => {
    e.preventDefault();
    if (!id || !file) return;
    const form = new FormData();
    form.append('file', file);
    form.append('type', type);
    form.append('visibility', visibility);
    form.append('locale', locale);
    if (versionOf) form.append('version_of', versionOf);
    await fetch(`${process.env.NEXT_PUBLIC_API_URL || ''}/deals/${id}/documents`, {
      method: 'POST',
      credentials: 'include',
      body: form,
    });
    setFile(null);
    setVersionOf('');
    mutate(`/deals/${id}/documents`);
  };

  const download = async (docId: string) => {
    const res = await apiFetch<{ url: string }>(`/deals/${id}/documents/${docId}/download`);
    window.open(res.url, '_blank');
  };

  return (
    <div>
      <div className="card">
        <h2>Документы</h2>
        <form onSubmit={upload} className="stack" style={{ flexWrap: 'wrap' }}>
          <input type="file" onChange={(e) => setFile(e.target.files?.[0] || null)} />
          <input style={{ padding: 8 }} value={type} onChange={(e) => setType(e.target.value)} placeholder="type (например: contract)" />
          <select value={visibility} onChange={(e) => setVisibility(e.target.value)} style={{ padding: 8 }}>
            <option value="all">all</option>
            <option value="importer">importer</option>
            <option value="supplier">supplier</option>
            <option value="logistics">logistics</option>
            <option value="customs">customs</option>
            <option value="qc">qc</option>
            <option value="cert">cert</option>
          </select>
          <select value={locale} onChange={(e) => setLocale(e.target.value)} style={{ padding: 8 }}>
            <option value="ru">ru</option>
            <option value="cn">cn</option>
            <option value="en">en</option>
          </select>
          <input style={{ padding: 8 }} value={versionOf} onChange={(e) => setVersionOf(e.target.value)} placeholder="version_of (опц.)" />
          <button className="btn" type="submit" disabled={!file}>
            Загрузить
          </button>
        </form>
      </div>

      {(data || []).map((d) => (
        <div className="card" key={d.id}>
          <div className="stack" style={{ justifyContent: 'space-between' }}>
            <div>
              <div>
                <strong>{d.filename}</strong>
              </div>
              <div style={{ color: '#475569' }}>
                {d.type} • v{d.version} • {d.visibility} • {d.locale} • scan:{d.scan_status}
              </div>
            </div>
            <button className="btn" onClick={() => download(d.id)}>
              Скачать
            </button>
          </div>
          <Comments dealId={id} docId={d.id} />
        </div>
      ))}
    </div>
  );
}


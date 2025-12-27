import Link from 'next/link';
import { useRouter } from 'next/router';
import useSWR, { mutate } from 'swr';
import { FormEvent, useMemo, useState } from 'react';
import { apiFetch } from '../../lib/fetcher';
import { sessionRoles, useSession } from '../../lib/useSession';

type Stage = { id: string; code: string; status: string; sla_due_at?: string | null };
type Participant = { id: string; role: string; org: { id: string; name_ru: string } };
type Deal = {
  id: string;
  title_ru: string;
  title_cn?: string;
  current_stage: string;
  status: string;
  stages: Stage[];
  participants: Participant[];
};

export default function DealView() {
  const router = useRouter();
  const { id } = router.query as { id: string };
  const { session } = useSession();
  const roles = sessionRoles(session);

  const { data } = useSWR<Deal>(id ? `/deals/${id}` : null, apiFetch);
  const { data: participants } = useSWR<Participant[]>(id ? `/deals/${id}/participants` : null, apiFetch);

  const [nextStage, setNextStage] = useState('');
  const [participantOrgId, setParticipantOrgId] = useState('');
  const [participantRole, setParticipantRole] = useState('logistics');

  const stageList = useMemo(() => data?.stages || [], [data]);

  const advance = async (e: FormEvent) => {
    e.preventDefault();
    if (!id || !nextStage) return;
    await apiFetch(`/deals/${id}/advance`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ next_stage: nextStage }),
    });
    setNextStage('');
    mutate(`/deals/${id}`);
  };

  const addParticipant = async (e: FormEvent) => {
    e.preventDefault();
    if (!id || !participantOrgId || !participantRole) return;
    await apiFetch(`/deals/${id}/participants`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ org_id: participantOrgId, role: participantRole }),
    });
    setParticipantOrgId('');
    mutate(`/deals/${id}/participants`);
    mutate(`/deals/${id}`);
  };

  if (!data) return <div className="card">Загрузка...</div>;

  return (
    <div>
      <div className="card">
        <div className="stack" style={{ justifyContent: 'space-between' }}>
          <div>
            <h2 style={{ margin: 0 }}>{data.title_ru}</h2>
            <div style={{ color: '#475569' }}>
              Этап: {data.current_stage} • Статус: {data.status}
            </div>
          </div>
          <div className="stack">
            <Link className="btn" href={`/deals/${id}/documents`}>
              Документы
            </Link>
            <Link className="btn" href={`/deals/${id}/chat`}>
              Чат
            </Link>
            <Link className="btn" href={`/deals/${id}/shipments`}>
              Перевозка
            </Link>
            <Link className="btn" href={`/deals/${id}/customs`}>
              Таможня
            </Link>
            <Link className="btn" href={`/deals/${id}/certification`}>
              Сертификация
            </Link>
            <Link className="btn" href={`/deals/${id}/inspection`}>
              Инспекция (QC)
            </Link>
            <Link className="btn" href={`/deals/${id}/payments`}>
              Оплаты
            </Link>
            <Link className="btn" href={`/deals/${id}/quotes`}>
              RFQ/Quotes
            </Link>
            <Link className="btn" href={`/deals/${id}/dossier`}>
              Досье
            </Link>
          </div>
        </div>
      </div>

      {(roles.includes('importer_admin') || roles.includes('backoffice')) && (
        <div className="card">
          <h3>Управление стадией</h3>
          <form onSubmit={advance} className="stack">
            <input
              style={{ flex: 1, padding: 8 }}
              value={nextStage}
              onChange={(e) => setNextStage(e.target.value)}
              placeholder="next_stage (например: Contracted)"
            />
            <button className="btn" type="submit">
              Перевести
            </button>
          </form>

          <form onSubmit={addParticipant} className="stack" style={{ marginTop: 12 }}>
            <input
              style={{ flex: 1, padding: 8 }}
              value={participantOrgId}
              onChange={(e) => setParticipantOrgId(e.target.value)}
              placeholder="org_id организации-участника"
            />
            <select value={participantRole} onChange={(e) => setParticipantRole(e.target.value)} style={{ padding: 8 }}>
              <option value="supplier">supplier</option>
              <option value="logistics">logistics</option>
              <option value="customs">customs</option>
              <option value="qc">qc</option>
              <option value="cert">cert</option>
            </select>
            <button className="btn" type="submit">
              Добавить
            </button>
          </form>
        </div>
      )}

      <div className="card">
        <h3>Участники</h3>
        {(participants || data.participants || []).map((p) => (
          <div key={p.id} className="stack" style={{ marginBottom: 6 }}>
            <div style={{ width: 90 }}>{p.role}</div>
            <div style={{ color: '#334155' }}>
              {p.org?.name_ru}{' '}
              <span style={{ color: '#64748b' }}>
                ({p.org?.id})
              </span>
            </div>
          </div>
        ))}
      </div>

      <div className="card">
        <h3>Таймлайн (этапы)</h3>
        {stageList.map((s) => (
          <div className="stack" key={s.id} style={{ marginBottom: 6 }}>
            <div style={{ width: 220 }}>{s.code}</div>
            <div style={{ width: 120 }}>{s.status}</div>
            <div style={{ color: '#64748b' }}>{s.sla_due_at ? `SLA: ${new Date(s.sla_due_at).toLocaleString()}` : ''}</div>
          </div>
        ))}
      </div>
    </div>
  );
}


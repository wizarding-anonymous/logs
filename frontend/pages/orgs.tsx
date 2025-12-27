import { FormEvent, useEffect, useMemo, useState } from 'react';
import { apiFetch, ApiError } from '../lib/fetcher';
import { useSession } from '../lib/useSession';

type Membership = { org: { id: string; name_ru: string; name_cn?: string; inn?: string; ogrn?: string; kyb_status?: string }; role: string };

export default function OrgsPage() {
  const { session, isLoading, mutate } = useSession();
  const memberships = useMemo(() => (session?.memberships || []) as Membership[], [session]);
  const [activeOrgId, setActiveOrgId] = useState<string | null>(null);

  const [nameRu, setNameRu] = useState('');
  const [nameCn, setNameCn] = useState('');
  const [inn, setInn] = useState('');
  const [ogrn, setOgrn] = useState('');
  const [addressRu, setAddressRu] = useState('');
  const [addressCn, setAddressCn] = useState('');
  const [memberRole, setMemberRole] = useState('importer_admin');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const stored = typeof window !== 'undefined' ? localStorage.getItem('active_org_id') : null;
    setActiveOrgId(stored);
  }, []);

  const setActive = (orgId: string) => {
    localStorage.setItem('active_org_id', orgId);
    setActiveOrgId(orgId);
  };

  const create = async (e: FormEvent) => {
    e.preventDefault();
    if (!nameRu) return;
    setError(null);
    try {
      const res = await apiFetch<{ org: { id: string } }>('/orgs/self', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name_ru: nameRu,
          name_cn: nameCn || undefined,
          inn: inn || undefined,
          ogrn: ogrn || undefined,
          address_ru: addressRu || undefined,
          address_cn: addressCn || undefined,
          member_role: memberRole || undefined,
        }),
      });

      await mutate();
      if (res?.org?.id) setActive(res.org.id);
      window.location.href = '/deals';
    } catch (e: any) {
      const err = e as ApiError;
      setError(err.body ? `Ошибка: ${err.status} — ${err.body}` : `Ошибка: ${err.status}`);
    }
  };

  if (isLoading) return <div className="card">Загрузка...</div>;
  if (!session) return <div className="card">Нужно войти</div>;

  return (
    <div>
      <div className="card">
        <h2>Организации</h2>
        <div style={{ color: '#64748b' }}>Выберите активную организацию (используется при создании сделок).</div>
      </div>

      <div className="card">
        <h3>Мои организации</h3>
        {memberships.length === 0 && <div style={{ color: '#b45309' }}>У вас пока нет организаций. Создайте первую ниже.</div>}
        {memberships.map((m) => (
          <div key={`${m.org.id}:${m.role}`} className="stack" style={{ justifyContent: 'space-between', marginTop: 10 }}>
            <div>
              <div>
                <strong>{m.org.name_ru}</strong> {m.org.name_cn ? <span style={{ color: '#64748b' }}>({m.org.name_cn})</span> : null}
              </div>
              <div style={{ color: '#64748b' }}>
                {m.org.id} • role: {m.role} • KYB: {m.org.kyb_status || 'pending'}
              </div>
            </div>
            <button className="btn" onClick={() => setActive(m.org.id)} disabled={activeOrgId === m.org.id}>
              {activeOrgId === m.org.id ? 'Активная' : 'Сделать активной'}
            </button>
          </div>
        ))}
      </div>

      <div className="card">
        <h3>Создать организацию</h3>
        <form onSubmit={create} className="stack" style={{ flexDirection: 'column', alignItems: 'stretch' }}>
          <div className="stack" style={{ flexWrap: 'wrap' }}>
            <input style={{ flex: 1, padding: 8, minWidth: 260 }} value={nameRu} onChange={(e) => setNameRu(e.target.value)} placeholder="Название (RU) *" />
            <input style={{ flex: 1, padding: 8, minWidth: 260 }} value={nameCn} onChange={(e) => setNameCn(e.target.value)} placeholder="Название (CN)" />
          </div>
          <div className="stack" style={{ flexWrap: 'wrap' }}>
            <input style={{ flex: 1, padding: 8, minWidth: 180 }} value={inn} onChange={(e) => setInn(e.target.value)} placeholder="ИНН (опц.)" />
            <input style={{ flex: 1, padding: 8, minWidth: 180 }} value={ogrn} onChange={(e) => setOgrn(e.target.value)} placeholder="ОГРН (опц.)" />
          </div>
          <div className="stack" style={{ flexWrap: 'wrap' }}>
            <input style={{ flex: 1, padding: 8, minWidth: 260 }} value={addressRu} onChange={(e) => setAddressRu(e.target.value)} placeholder="Адрес (RU, опц.)" />
            <input style={{ flex: 1, padding: 8, minWidth: 260 }} value={addressCn} onChange={(e) => setAddressCn(e.target.value)} placeholder="Адрес (CN, опц.)" />
          </div>
          <div className="stack" style={{ flexWrap: 'wrap' }}>
            <select style={{ padding: 8 }} value={memberRole} onChange={(e) => setMemberRole(e.target.value)}>
              <option value="importer_admin">importer_admin</option>
              <option value="supplier_manager">supplier_manager</option>
              <option value="logistics_agent">logistics_agent</option>
              <option value="customs_broker">customs_broker</option>
              <option value="qc_inspector">qc_inspector</option>
              <option value="cert_agent">cert_agent</option>
            </select>
            <button className="btn" type="submit" disabled={!nameRu}>
              Создать
            </button>
          </div>
        </form>
        {error && <div style={{ marginTop: 10, color: '#b91c1c' }}>{error}</div>}
      </div>
    </div>
  );
}


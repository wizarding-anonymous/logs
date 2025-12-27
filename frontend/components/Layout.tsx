import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { apiFetch } from '../lib/fetcher';
import { sessionRoles, useSession } from '../lib/useSession';

export function Layout({ children }: { children: any }) {
  const { session, isLoading, mutate } = useSession();
  const roles = sessionRoles(session);
  const [activeOrgId, setActiveOrgId] = useState<string | null>(null);

  useEffect(() => {
    const stored = typeof window !== 'undefined' ? localStorage.getItem('active_org_id') : null;
    if (stored) setActiveOrgId(stored);
  }, []);

  useEffect(() => {
    if (!activeOrgId && session?.memberships?.length) {
      const first = session.memberships[0].org.id;
      setActiveOrgId(first);
      if (typeof window !== 'undefined') localStorage.setItem('active_org_id', first);
    }
  }, [activeOrgId, session]);

  const orgOptions = useMemo(() => session?.memberships || [], [session]);

  const logout = async () => {
    await apiFetch('/auth/logout', { method: 'POST' });
    await mutate();
    if (typeof window !== 'undefined') window.location.href = '/login';
  };

  return (
    <div className="layout">
      <div className="sidebar">
        <h3>ВЭД-под ключ</h3>
        <div style={{ fontSize: 12, opacity: 0.9 }}>
          {isLoading ? 'Загрузка...' : session ? session.user.email : <Link href="/login">Войти</Link>}
        </div>

        {session && (
          <div style={{ marginTop: 12 }}>
            <div style={{ fontSize: 12, opacity: 0.9 }}>Организация</div>
            <select
              style={{ width: '100%', padding: 6, borderRadius: 6 }}
              value={activeOrgId || ''}
              onChange={(e) => {
                setActiveOrgId(e.target.value);
                localStorage.setItem('active_org_id', e.target.value);
              }}
            >
              {orgOptions.map((m) => (
                <option key={m.org.id} value={m.org.id}>
                  {m.org.name_ru}
                </option>
              ))}
            </select>
          </div>
        )}

        <div style={{ marginTop: 16 }}>
          <div>
            <Link href="/deals">Сделки</Link>
          </div>
          <div>
            <Link href="/orgs">Организации</Link>
          </div>
          <div>
            <Link href="/notifications">Уведомления</Link>
          </div>
          {roles.includes('backoffice') && (
            <div>
              <Link href="/admin/orgs">Backoffice: организации</Link>
            </div>
          )}
        </div>

        {session && (
          <div style={{ marginTop: 16 }}>
            <button className="btn" onClick={logout}>
              Выйти
            </button>
          </div>
        )}
      </div>
      <div className="content">{children}</div>
    </div>
  );
}

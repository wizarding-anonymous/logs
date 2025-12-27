import { FormEvent, useState } from 'react';
import { apiFetch, ApiError } from '../lib/fetcher';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  const login = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await apiFetch('/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      window.location.href = '/deals';
    } catch (e: any) {
      const err = e as ApiError;
      setError(err.body ? `Ошибка: ${err.status} — ${err.body}` : `Ошибка: ${err.status}`);
    }
  };

  const signup = async () => {
    setError(null);
    try {
      await apiFetch('/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      window.location.href = '/deals';
    } catch (e: any) {
      const err = e as ApiError;
      setError(err.body ? `Ошибка регистрации: ${err.status} — ${err.body}` : `Ошибка регистрации: ${err.status}`);
    }
  };

  return (
    <div className="layout">
      <div className="sidebar">
        <h3>ВЭД-под ключ</h3>
        <div style={{ fontSize: 12, opacity: 0.9 }}>Login (dev)</div>
      </div>
      <div className="content">
        <div className="card" style={{ maxWidth: 520 }}>
          <h2>Вход</h2>
          <form onSubmit={login} className="stack" style={{ flexDirection: 'column', alignItems: 'stretch' }}>
            <input style={{ padding: 10 }} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="email" />
            <input
              style={{ padding: 10 }}
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="password"
            />
            <div className="stack">
              <button className="btn" type="submit" disabled={!email || !password}>
                Войти
              </button>
              <button className="btn" type="button" onClick={signup} disabled={!email || !password}>
                Создать аккаунт (dev)
              </button>
            </div>
          </form>
          {error && <div style={{ marginTop: 12, color: '#b91c1c' }}>{error}</div>}
        </div>
      </div>
    </div>
  );
}


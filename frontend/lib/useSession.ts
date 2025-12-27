import useSWR from 'swr';
import { apiFetch } from './fetcher';

export type Session = {
  user: { id: string; email: string; locale: string; roles: string[] };
  memberships: Array<{ org: { id: string; name_ru: string; name_cn?: string }; role: string }>;
};

export function useSession() {
  const { data, error, isLoading, mutate } = useSWR<Session>('/auth/me', apiFetch, { shouldRetryOnError: false });
  return { session: data, error, isLoading, mutate };
}

export function sessionRoles(session?: Session): string[] {
  if (!session) return [];
  const roles = new Set<string>(session.user.roles || []);
  for (const m of session.memberships || []) roles.add(m.role);
  return Array.from(roles);
}


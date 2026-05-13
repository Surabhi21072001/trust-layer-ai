import { getAllUsers, type RegisteredUser } from './userStore';

const SESSION_KEY = 'consent_session_user_id';

export function loginByEmail(email: string): RegisteredUser | null {
  const user = getAllUsers().find(u => u.email.toLowerCase() === email.trim().toLowerCase());
  if (!user) return null;
  sessionStorage.setItem(SESSION_KEY, user.user_id);
  return user;
}

export function getSessionUser(): RegisteredUser | null {
  try {
    const id = sessionStorage.getItem(SESSION_KEY);
    if (!id) return null;
    return getAllUsers().find(u => u.user_id === id) ?? null;
  } catch { return null; }
}

export function logout(): void {
  try { sessionStorage.removeItem(SESSION_KEY); } catch { /* noop */ }
}

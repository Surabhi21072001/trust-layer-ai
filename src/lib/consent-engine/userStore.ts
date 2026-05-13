export type ConsentMode = 'allow_all' | 'restricted' | 'strict';

export interface RegisteredUser {
  user_id: string;
  name: string;
  email: string;
  face_embedding: number[];
  consent_mode: ConsentMode;
  created_at: number;
}

const STORAGE_KEY = 'consent_engine_users';

function loadAll(): RegisteredUser[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as RegisteredUser[]) : [];
  } catch {
    return [];
  }
}

function saveAll(users: RegisteredUser[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(users));
}

export function registerUser(user: RegisteredUser): void {
  const users = loadAll();
  users.push(user);
  saveAll(users);
}

/** Used by the Consent Engine for face matching */
export function getAllRegisteredUsers(): Pick<RegisteredUser, 'user_id' | 'face_embedding' | 'consent_mode'>[] {
  return loadAll().map(({ user_id, face_embedding, consent_mode }) => ({
    user_id,
    face_embedding,
    consent_mode,
  }));
}

export function getUserById(user_id: string): RegisteredUser | undefined {
  return loadAll().find(u => u.user_id === user_id);
}

export function updateUser(user_id: string, patch: Partial<Pick<RegisteredUser, 'name' | 'email' | 'consent_mode'>>): boolean {
  const users = loadAll();
  const idx = users.findIndex(u => u.user_id === user_id);
  if (idx === -1) return false;
  users[idx] = { ...users[idx], ...patch };
  saveAll(users);
  return true;
}

export function deleteUser(user_id: string): boolean {
  const users = loadAll();
  const filtered = users.filter(u => u.user_id !== user_id);
  if (filtered.length === users.length) return false;
  saveAll(filtered);
  return true;
}

export function getAllUsers(): RegisteredUser[] {
  return loadAll();
}

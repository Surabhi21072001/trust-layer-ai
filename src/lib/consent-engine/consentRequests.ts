export type ConsentRequestStatus = 'pending' | 'approved' | 'denied';

export interface ConsentRequest {
  request_id: string;
  user_id: string;
  requester: string;       // display name of who is requesting
  requester_id?: string;   // user_id of the logged-in requester (if registered)
  action: string;
  created_at: number;
  status: ConsentRequestStatus;
  resolved_at?: number;
}

const STORAGE_KEY = 'consent_requests';

function loadAll(): ConsentRequest[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as ConsentRequest[]) : [];
  } catch { return []; }
}

function saveAll(requests: ConsentRequest[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(requests));
}

export function createConsentRequest(
  user_id: string,
  action: string,
  requesterName?: string,
  requesterId?: string
): ConsentRequest {
  const req: ConsentRequest = {
    request_id: 'req_' + Math.random().toString(36).slice(2, 10),
    user_id,
    requester: requesterName ?? 'AI Chat System',
    requester_id: requesterId,
    action,
    created_at: Date.now(),
    status: 'pending',
  };
  const all = loadAll();
  all.push(req);
  saveAll(all);
  return req;
}

export function getRequestsForUser(user_id: string): ConsentRequest[] {
  return loadAll().filter(r => r.user_id === user_id);
}

export function getPendingRequests(): ConsentRequest[] {
  return loadAll().filter(r => r.status === 'pending');
}

export function resolveRequest(request_id: string, status: 'approved' | 'denied'): void {
  const all = loadAll();
  const idx = all.findIndex(r => r.request_id === request_id);
  if (idx !== -1) {
    all[idx] = { ...all[idx], status, resolved_at: Date.now() };
    saveAll(all);
  }
}

export function getAllRequests(): ConsentRequest[] {
  return loadAll();
}

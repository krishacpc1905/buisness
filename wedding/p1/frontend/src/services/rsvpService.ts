import { SITE_CONFIG } from '../config/site';
import type { RsvpPayload, RsvpRecord, RsvpStats, WishItem } from '../types/rsvp';

const WEDDING_SLUG = 'aanya-vivaan';

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(`${SITE_CONFIG.apiBaseUrl}${path}`, {
      ...init,
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        ...(init?.headers || {}),
      },
    });
    const body = await res.json();
    if (!res.ok || body?.success === false) {
      throw new Error(body?.error || `Request failed (${res.status})`);
    }
    return body.data as T;
  } finally {
    window.clearTimeout(timeout);
  }
}

export async function submitRsvp(payload: RsvpPayload): Promise<{ record: RsvpRecord; online: boolean }> {
  try {
    const record = await request<RsvpRecord>('/rsvps', {
      method: 'POST',
      body: JSON.stringify({ ...payload, weddingSlug: WEDDING_SLUG }),
    });
    localStorage.setItem(SITE_CONFIG.storageKeys.rsvp, JSON.stringify(record));
    return { record, online: true };
  } catch {
    // Graceful offline fallback matching the reference app behavior
    const now = new Date().toISOString();
    const fallback: RsvpRecord = {
      id: `local-${Date.now()}`,
      confirmationCode: `AV-LOCAL-${Math.floor(1000 + Math.random() * 9000)}`,
      name: payload.name,
      phone: payload.phone,
      attending: payload.attending,
      guests: payload.attending === 'no' ? 0 : payload.guests,
      functions: payload.attending === 'no' ? [] : payload.functions,
      familySide: payload.familySide,
      language: payload.language,
      dietaryNotes: payload.dietaryNotes,
      message: payload.message,
      isPublicWish: payload.isPublicWish,
      source: 'web',
      createdAt: now,
      updatedAt: now,
    };
    localStorage.setItem(SITE_CONFIG.storageKeys.rsvp, JSON.stringify(fallback));
    return { record: fallback, online: false };
  }
}

export function loadSavedRsvp(): RsvpRecord | null {
  try {
    const raw = localStorage.getItem(SITE_CONFIG.storageKeys.rsvp);
    return raw ? (JSON.parse(raw) as RsvpRecord) : null;
  } catch {
    return null;
  }
}

export async function fetchWishes(): Promise<WishItem[]> {
  try {
    return await request<WishItem[]>(`/wishes?weddingSlug=${WEDDING_SLUG}`);
  } catch {
    return [
      {
        id: 'fallback-1',
        name: 'Priya & Rohan Mehta',
        familySide: 'bride',
        message: 'May your home forever glow with laughter, grace, and endless blessings!',
        createdAt: '2026-12-10T10:20:00.000Z',
      },
      {
        id: 'fallback-2',
        name: 'Kiranbhai & Snehaben Shah',
        familySide: 'groom',
        message: 'Heartiest congratulations to both families! Excited to dance Garba all night.',
        createdAt: '2026-12-12T15:10:00.000Z',
      },
    ];
  }
}

export async function adminLogin(pin: string): Promise<string> {
  const res = await fetch(`${SITE_CONFIG.apiBaseUrl}/admin/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ pin }),
  });
  const body = await res.json();
  if (!res.ok || !body.success) throw new Error(body.error || 'Invalid PIN');
  return body.token as string;
}

export async function fetchAdminStats(token: string): Promise<RsvpStats> {
  return request<RsvpStats>(`/admin/stats?weddingSlug=${WEDDING_SLUG}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
}

export async function fetchAdminRsvps(token: string, search = ''): Promise<RsvpRecord[]> {
  const q = new URLSearchParams({ weddingSlug: WEDDING_SLUG });
  if (search) q.set('search', search);
  return request<RsvpRecord[]>(`/admin/rsvps?${q.toString()}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
}

export async function toggleWishPublic(token: string, id: string, isPublicWish: boolean): Promise<void> {
  await request(`/admin/rsvps/${id}`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify({ isPublicWish }),
  });
}

export async function deleteAdminRsvp(token: string, id: string): Promise<void> {
  await request(`/admin/rsvps/${id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
}

export async function downloadAdminCsv(token: string) {
  const res = await fetch(`${SITE_CONFIG.apiBaseUrl}/admin/rsvps/export.csv?weddingSlug=${WEDDING_SLUG}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error('Unable to export CSV');
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${WEDDING_SLUG}-rsvps.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

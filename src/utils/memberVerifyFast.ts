import firebaseConfig from '../../firebase-applet-config.json';
import type { MemberRecord } from '../types/platform';

const FIRESTORE_REST_BASE = `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/${firebaseConfig.firestoreDatabaseId}/documents`;
const CACHE_PREFIX = 'se_member_verify_v1:';
const CACHE_MAX_AGE_MS = 5 * 60 * 1000;
const REST_TIMEOUT_MS = 4500;

export interface CachedMemberVerifyEntry {
  member: MemberRecord;
  stickerKeys: string[] | null;
  cachedAt: number;
}

export type RestDocResult<T> =
  | { found: true; data: T }
  | { found: false; data: null };

export function sanitizeMemberIdFast(raw: string): string {
  const cleaned = String(raw || '').trim().replace(/[^a-zA-Z0-9_\-]/g, '');
  if (cleaned.length >= 3 && cleaned.length <= 40) return cleaned;
  return '';
}

interface FirestoreRestValue {
  nullValue?: null;
  booleanValue?: boolean;
  integerValue?: string;
  doubleValue?: number;
  timestampValue?: string;
  stringValue?: string;
  bytesValue?: string;
  referenceValue?: string;
  geoPointValue?: { latitude: number; longitude: number };
  arrayValue?: { values?: FirestoreRestValue[] };
  mapValue?: { fields?: Record<string, FirestoreRestValue> };
}

function decodeFirestoreValue(value: FirestoreRestValue | undefined): unknown {
  if (!value || 'nullValue' in value) return null;
  if ('booleanValue' in value) return value.booleanValue;
  if ('integerValue' in value) return Number(value.integerValue);
  if ('doubleValue' in value) return value.doubleValue;
  if ('stringValue' in value) return value.stringValue;
  if ('timestampValue' in value) return value.timestampValue;
  if ('bytesValue' in value) return value.bytesValue;
  if ('referenceValue' in value) return value.referenceValue;
  if ('geoPointValue' in value) return value.geoPointValue;
  if ('arrayValue' in value) {
    return (value.arrayValue?.values ?? []).map(decodeFirestoreValue);
  }
  if ('mapValue' in value) {
    const out: Record<string, unknown> = {};
    const fields = value.mapValue?.fields ?? {};
    for (const [k, v] of Object.entries(fields)) {
      out[k] = decodeFirestoreValue(v);
    }
    return out;
  }
  return null;
}

function decodeFirestoreDocument<T>(docJson: { fields?: Record<string, FirestoreRestValue> }): T {
  const out: Record<string, unknown> = {};
  const fields = docJson.fields ?? {};
  for (const [k, v] of Object.entries(fields)) {
    out[k] = decodeFirestoreValue(v);
  }
  return out as T;
}

async function fetchPublicDocRest<T>(
  collectionName: 'members' | 'stickers',
  docId: string,
  externalSignal?: AbortSignal,
): Promise<RestDocResult<T>> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REST_TIMEOUT_MS);
  const onExternalAbort = () => controller.abort();
  if (externalSignal) {
    if (externalSignal.aborted) {
      clearTimeout(timeoutId);
      throw new DOMException('Aborted', 'AbortError');
    }
    externalSignal.addEventListener('abort', onExternalAbort, { once: true });
  }

  try {
    const url = `${FIRESTORE_REST_BASE}/${collectionName}/${encodeURIComponent(docId)}?key=${encodeURIComponent(firebaseConfig.apiKey)}`;
    const res = await fetch(url, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    if (res.status === 404) {
      return { found: false, data: null };
    }
    if (!res.ok) {
      throw new Error(`Firestore REST ${res.status}`);
    }
    const json = (await res.json()) as { fields?: Record<string, FirestoreRestValue> };
    return {
      found: true,
      data: decodeFirestoreDocument<T>(json),
    };
  } finally {
    clearTimeout(timeoutId);
    if (externalSignal) {
      externalSignal.removeEventListener('abort', onExternalAbort);
    }
  }
}

export function fetchMemberPublicRest(
  memberId: string,
  signal?: AbortSignal,
): Promise<RestDocResult<MemberRecord>> {
  return fetchPublicDocRest<MemberRecord>('members', memberId, signal);
}

export function fetchStickersPublicRest(
  memberId: string,
  signal?: AbortSignal,
): Promise<RestDocResult<{ earned?: unknown }>> {
  return fetchPublicDocRest<{ earned?: unknown }>('stickers', memberId, signal);
}

export function readCachedMemberVerify(memberId: string): CachedMemberVerifyEntry | null {
  try {
    const raw = localStorage.getItem(`${CACHE_PREFIX}${memberId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CachedMemberVerifyEntry>;
    if (!parsed || !parsed.member || typeof parsed.cachedAt !== 'number') return null;
    if (Date.now() - parsed.cachedAt > CACHE_MAX_AGE_MS) {
      localStorage.removeItem(`${CACHE_PREFIX}${memberId}`);
      return null;
    }
    return {
      member: parsed.member,
      stickerKeys: Array.isArray(parsed.stickerKeys) ? parsed.stickerKeys : null,
      cachedAt: parsed.cachedAt,
    };
  } catch {
    return null;
  }
}

export function writeCachedMemberVerify(
  memberId: string,
  member: MemberRecord,
  stickerKeys: string[] | null,
): void {
  try {
    const compactMember: MemberRecord = { ...member };
    // Avoid bloating localStorage with large inline base64 photos.
    if (
      typeof compactMember.profilePhoto === 'string' &&
      compactMember.profilePhoto.startsWith('data:') &&
      compactMember.profilePhoto.length > 40000
    ) {
      compactMember.profilePhoto = null;
    }
    const entry: CachedMemberVerifyEntry = {
      member: compactMember,
      stickerKeys,
      cachedAt: Date.now(),
    };
    localStorage.setItem(`${CACHE_PREFIX}${memberId}`, JSON.stringify(entry));
  } catch {
    // Ignore storage quota or private-mode restrictions.
  }
}

export function removeCachedMemberVerify(memberId: string): void {
  try {
    localStorage.removeItem(`${CACHE_PREFIX}${memberId}`);
  } catch {
    // Ignore storage errors.
  }
}

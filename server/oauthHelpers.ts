import crypto from 'node:crypto';

const STATE_TTL_MS = 10 * 60 * 1000; // 10 minutes
const MAX_PENDING_STATES = 1000;

interface PendingOAuthStateEntry {
  nonceHash: string;
  initiatedByUid: string;
  expiresAt: number;
}

const globalOAuthStore = globalThis as typeof globalThis & {
  __tiktokOAuthPendingStates?: Map<string, PendingOAuthStateEntry>;
};

const pendingStates = (globalOAuthStore.__tiktokOAuthPendingStates ??= new Map());

export const TIKTOK_STATE_COOKIE_NAME = 'tiktok_oauth_state_nonce';
export const TIKTOK_CALLBACK_PATH = '/api/auth/tiktok/callback';

export function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const cookies: Record<string, string> = {};
  if (!cookieHeader) return cookies;
  for (const part of cookieHeader.split(';')) {
    const eqIndex = part.indexOf('=');
    if (eqIndex <= 0) continue;
    const rawKey = part.slice(0, eqIndex).trim();
    const rawVal = part.slice(eqIndex + 1).trim();
    if (!rawKey) continue;
    try {
      cookies[rawKey] = decodeURIComponent(rawVal);
    } catch {
      cookies[rawKey] = rawVal;
    }
  }
  return cookies;
}

export function getAppUrl(): string {
  const raw = (process.env['APP_URL'] || '').trim();
  if (!raw || raw === 'MY_APP_URL') {
    return 'http://localhost:3000';
  }
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return raw.replace(/\/+$/, '');
    }
  } catch {
    // Fallback below
  }
  return 'http://localhost:3000';
}

export function getTikTokRedirectUri(): string {
  return `${getAppUrl()}${TIKTOK_CALLBACK_PATH}`;
}

function sha256Hex(value: string): string {
  return crypto.createHash('sha256').update(value, 'utf8').digest('hex');
}

export function createTikTokOAuthState(initiatedByUid = 'owner'): { state: string; nonce: string } {
  const now = Date.now();
  for (const [key, entry] of pendingStates.entries()) {
    if (entry.expiresAt <= now) pendingStates.delete(key);
  }
  while (pendingStates.size >= MAX_PENDING_STATES) {
    const oldestKey = pendingStates.keys().next().value;
    if (!oldestKey) break;
    pendingStates.delete(oldestKey);
  }
  const state = crypto.randomBytes(32).toString('hex');
  const nonce = crypto.randomBytes(32).toString('hex');
  pendingStates.set(state, {
    nonceHash: sha256Hex(nonce),
    initiatedByUid,
    expiresAt: now + STATE_TTL_MS,
  });
  return { state, nonce };
}

export function consumeTikTokOAuthState(
  incomingState: string | undefined,
  cookieNonce: string | undefined,
): { valid: boolean; initiatedByUid?: string } {
  if (!incomingState || !cookieNonce) return { valid: false };
  const entry = pendingStates.get(incomingState);
  if (!entry) return { valid: false };
  pendingStates.delete(incomingState); // Single-use CSRF token
  if (entry.expiresAt <= Date.now()) return { valid: false };

  const expectedBuf = Buffer.from(entry.nonceHash, 'utf8');
  const actualBuf = Buffer.from(sha256Hex(cookieNonce), 'utf8');
  if (
    expectedBuf.length !== actualBuf.length ||
    !crypto.timingSafeEqual(expectedBuf, actualBuf)
  ) {
    return { valid: false };
  }
  return { valid: true, initiatedByUid: entry.initiatedByUid };
}

export function renderTikTokOAuthCallbackHtml(options: {
  success: boolean;
  errorMessage?: string;
  channelName?: string;
}): string {
  const { success, errorMessage, channelName } = options;
  const payload = success
    ? { type: 'OAUTH_AUTH_SUCCESS', provider: 'tiktok', channelName: channelName || '@safeera.hse' }
    : { type: 'OAUTH_AUTH_ERROR', provider: 'tiktok', error: errorMessage || 'TikTok authorization failed' };
  const safeJson = JSON.stringify(payload).replace(/</g, '\\u003c');
  const fallbackRedirect = success
    ? '/admin/publisher-settings?tiktok=connected'
    : `/admin/publisher-settings?tiktok=error&reason=${encodeURIComponent(errorMessage || 'oauth_failed')}`;
  const safeRedirectJson = JSON.stringify(fallbackRedirect).replace(/</g, '\\u003c');
  const statusText = success
    ? 'TikTok account connected successfully. This window will close automatically.'
    : 'TikTok connection failed. You may close this window and try again.';

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>TikTok OAuth Callback — Safe Era</title>
  </head>
  <body style="font-family:system-ui,-apple-system,sans-serif;background:#0B1120;color:#e2e8f0;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;padding:24px;text-align:center;">
    <div style="max-width:420px;background:#0F172A;border:1px solid #1E293B;border-radius:16px;padding:24px;">
      <p style="font-size:14px;line-height:1.6;margin:0 0 12px 0;">${statusText}</p>
      <a href="${fallbackRedirect.replace(/"/g, '&quot;')}" style="color:#34D399;font-size:13px;font-weight:600;text-decoration:none;">Return to Publisher Settings</a>
    </div>
    <script>
      (function () {
        var msg = ${safeJson};
        var redirectTarget = ${safeRedirectJson};
        if (window.opener) {
          try {
            window.opener.postMessage(msg, window.location.origin);
          } catch (e) {}
          window.close();
        } else {
          window.location.href = redirectTarget;
        }
      })();
    </script>
  </body>
</html>`;
}

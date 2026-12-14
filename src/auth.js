// Hello World Media — Admin auth helpers (Cloudflare Workers)
// Password kabhi kisi file me nahi hota. Do jagah ho sakta hai:
//  1. Cloudflare secret ADMIN_PASSWORD — set karo:
//       npx wrangler secret put ADMIN_PASSWORD
//  2. D1 site_content key 'admin_password_hash' me SHA-256 hash — ye sirf
//     POST /api/admin/change-password se likha jata hai, jab Aadil login
//     karke Admin me naya password chunta hai.
// Login pehle stored hash check karta hai; hash na ho to secret check hota hai.
// Token: <base64url(expiryMs)>.<HMAC-SHA256(secret, expiryMs)>, 12 ghante.

export async function sha256Hex(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function hmacHex(key, text) {
  const k = await crypto.subtle.importKey(
    'raw', new TextEncoder().encode(key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'],
  );
  const sig = await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(text));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function b64urlEncode(str) {
  return btoa(str).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function b64urlDecode(str) {
  return atob(str.replace(/-/g, '+').replace(/_/g, '/'));
}

async function tokenKey(env) {
  // Secret ho to wahi key; na ho to stored password hash key banta hai,
  // taaki sirf D1 hash se bhi Admin login chal sake.
  return env.ADMIN_PASSWORD || (await getStoredHash(env)) || '';
}

export async function makeToken(env) {
  const exp = String(Date.now() + 12 * 60 * 60 * 1000);
  const sig = await hmacHex(await tokenKey(env), exp);
  return `${b64urlEncode(exp)}.${sig}`;
}

export async function checkToken(env, request) {
  const header = request.headers.get('authorization') || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  const key = await tokenKey(env);
  if (!token || !key) return false;
  const [expB64, sig] = token.split('.');
  if (!expB64 || !sig) return false;
  let exp;
  try { exp = b64urlDecode(expB64); } catch { return false; }
  if (!/^\d+$/.test(exp) || Number(exp) < Date.now()) return false;
  const expect = await hmacHex(key, exp);
  if (sig.length !== expect.length) return false;
  let diff = 0;
  for (let i = 0; i < sig.length; i++) diff |= sig.charCodeAt(i) ^ expect.charCodeAt(i);
  return diff === 0;
}

export async function getStoredHash(env) {
  const row = await env.DB.prepare(
    "SELECT value FROM site_content WHERE key = 'admin_password_hash'",
  ).first();
  return row ? row.value : '';
}

export async function verifyAdminPassword(env, password) {
  if (!password) return false;
  const stored = await getStoredHash(env);
  if (stored) return (await sha256Hex(password)) === stored;
  if (!env.ADMIN_PASSWORD) return false; // secret set nahi -> login band
  return password === env.ADMIN_PASSWORD;
}

// Hello World Media — Backend API (Cloudflare Worker + D1, free tier)
// Password file me kabhi nahi hota: Cloudflare secret ADMIN_PASSWORD se
// aata hai (npx wrangler secret put ADMIN_PASSWORD). Admin me password
// badalne par SHA-256 hash D1 me save hota hai (site_content).
//
// Public:  GET /api/health, /api/content, /api/services, /api/work, /api/blogs
// work_items category: 'work' = Hamara Kaam, 'blog' = Hamare Blog box.
// Admin (Bearer token, POST /api/admin/login se, 12 ghante):
//   POST /api/admin/change-password
//   GET  /api/admin/dashboard
//   POST /api/admin/services          PUT/DELETE /api/admin/services/:id
//   POST /api/admin/work              PUT/DELETE /api/admin/work/:id
//
// Language: name/description = Hinglish (default). name_hi/description_hi =
// Hindi (Devanagari), name_en/description_en = English. Khaali ho to
// frontend Hinglish wala text hi dikhata hai (admin ka likha jaisa hai waisa).

import { sha256Hex, makeToken, checkToken, verifyAdminPassword, getStoredHash } from './auth.js';

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8' },
  });
}

function corsHeaders(request, env) {
  const origin = request.headers.get('Origin') || '';
  const allowed = env.ALLOWED_ORIGIN
    ? (origin === env.ALLOWED_ORIGIN ? origin : '')
    : '*';
  return {
    'Access-Control-Allow-Origin': allowed,
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Max-Age': '86400',
  };
}

function withCors(response, request, env) {
  const out = new Response(response.body, response);
  for (const [k, v] of Object.entries(corsHeaders(request, env))) {
    if (v) out.headers.set(k, v);
  }
  return out;
}

async function readJson(request) {
  try { return await request.json(); } catch { return {}; }
}

function rowService(r) {
  return {
    id: r.id, name: r.name, description: r.description || '', icon: r.icon || '',
    nameHi: r.name_hi || '', descriptionHi: r.description_hi || '',
    nameEn: r.name_en || '', descriptionEn: r.description_en || '',
  };
}
function rowWork(r) {
  return {
    id: r.id, category: r.category || 'work', name: r.name, description: r.description || '',
    link: r.link || '', logoUrl: r.logo_url || '', tag: r.tag || '',
    nameHi: r.name_hi || '', descriptionHi: r.description_hi || '', tagHi: r.tag_hi || '',
    nameEn: r.name_en || '', descriptionEn: r.description_en || '', tagEn: r.tag_en || '',
  };
}

function cleanLink(link) {
  const v = String(link || '').trim();
  if (!v) return '';
  let u;
  try { u = new URL(v); } catch { return null; }
  return u.protocol === 'https:' ? v : null;
}

// Logo: https:// link ya frontend ke andar ka path (images/logos/...).
// Khaali = frontend built-in logo dikhayega.
function cleanLogoUrl(v) {
  const s = String(v || '').trim();
  if (!s) return '';
  if (/^images\/[a-z0-9._\/-]+$/i.test(s) && !s.includes('..')) return s;
  return cleanLink(s);
}

function slugId(name) {
  const base = String(name || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  return (base || 'item') + '-' + Date.now().toString(36);
}

async function listServices(env) {
  const rows = (await env.DB.prepare('SELECT * FROM services ORDER BY sort_order ASC, id ASC').all()).results || [];
  return rows.map(rowService);
}
async function listWork(env, category = 'work') {
  const rows = (await env.DB.prepare(
    'SELECT * FROM work_items WHERE category = ? ORDER BY sort_order ASC, id ASC',
  ).bind(category).all()).results || [];
  return rows.map(rowWork);
}
function cleanCategory(v) {
  return v === 'blog' ? 'blog' : 'work';
}

async function handleApi(request, env) {
  const url = new URL(request.url);
  const parts = url.pathname.replace(/^\/api\//, '').split('/').filter(Boolean);
  const method = request.method;
  if (!env.DB) return json({ ok: false, error: 'Database not connected (D1 binding DB missing).' }, 500);

  try {
    // ---------------------------------------------------------- public GET
    if (method === 'GET' && parts[0] === 'health' && parts.length === 1) {
      return json({ ok: true, service: 'hello-world-media-backend', time: new Date().toISOString() });
    }
    if (method === 'GET' && parts[0] === 'content' && parts.length === 1) {
      return json({ ok: true, services: await listServices(env), work: await listWork(env, 'work'), blogs: await listWork(env, 'blog') });
    }
    if (method === 'GET' && parts[0] === 'services' && parts.length === 1) {
      return json({ ok: true, services: await listServices(env) });
    }
    if (method === 'GET' && parts[0] === 'work' && parts.length === 1) {
      return json({ ok: true, work: await listWork(env, 'work') });
    }
    if (method === 'GET' && parts[0] === 'blogs' && parts.length === 1) {
      return json({ ok: true, blogs: await listWork(env, 'blog') });
    }

    // ---------------------------------------------------------- admin login
    if (method === 'POST' && parts[0] === 'admin' && parts[1] === 'login' && parts.length === 2) {
      const b = await readJson(request);
      const hasStoredHash = Boolean(await getStoredHash(env));
      if (!env.ADMIN_PASSWORD && !hasStoredHash) {
        return json({ ok: false, error: 'Admin password abhi set nahi hai. ADMIN_PASSWORD secret set karo (README dekho).' }, 503);
      }
      if (!(await verifyAdminPassword(env, b.password || ''))) {
        return json({ ok: false, error: 'Galat password. Phir try karo.' }, 401);
      }
      return json({ ok: true, token: await makeToken(env) });
    }

    // ------------------------------------------- neeche sab admin-only hai
    if (parts[0] === 'admin') {
      if (!(await checkToken(env, request))) {
        return json({ ok: false, error: 'Admin login chahiye.' }, 401);
      }

      if (method === 'POST' && parts[1] === 'change-password' && parts.length === 2) {
        const b = await readJson(request);
        if (!b.current || !b.next || String(b.next).length < 6) {
          return json({ ok: false, error: 'Naya password kam se kam 6 akshar ka rakho.' }, 400);
        }
        if (!(await verifyAdminPassword(env, b.current))) {
          return json({ ok: false, error: 'Abhi wala password galat hai.' }, 401);
        }
        await env.DB.prepare(
          "INSERT INTO site_content (key, value) VALUES ('admin_password_hash', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
        ).bind(await sha256Hex(String(b.next))).run();
        return json({ ok: true });
      }

      if (method === 'GET' && parts[1] === 'dashboard' && parts.length === 2) {
        const count = async (t) => ((await env.DB.prepare(`SELECT COUNT(*) AS n FROM ${t}`).first()) || {}).n || 0;
        const countCat = async (c) => ((await env.DB.prepare('SELECT COUNT(*) AS n FROM work_items WHERE category = ?').bind(c).first()) || {}).n || 0;
        return json({ ok: true, counts: { services: await count('services'), work: await countCat('work'), blogs: await countCat('blog') } });
      }

      // ------------------------------------------------------------ services
      if (method === 'POST' && parts[1] === 'services' && parts.length === 2) {
        const b = await readJson(request);
        if (!b.name || !String(b.name).trim()) return json({ ok: false, error: 'Service ka naam chahiye.' }, 400);
        const id = b.id && /^[a-z0-9-]+$/.test(b.id) ? b.id : slugId(b.name);
        const maxOrder = ((await env.DB.prepare('SELECT MAX(sort_order) AS m FROM services').first()) || {}).m || 0;
        await env.DB.prepare(
          `INSERT INTO services (id, name, description, icon, name_hi, description_hi, name_en, description_en, sort_order)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT(id) DO UPDATE SET name=excluded.name, description=excluded.description,
             icon=excluded.icon, name_hi=excluded.name_hi, description_hi=excluded.description_hi,
             name_en=excluded.name_en, description_en=excluded.description_en`,
        ).bind(id, String(b.name).trim(), String(b.description || ''), String(b.icon || ''),
          String(b.nameHi || ''), String(b.descriptionHi || ''),
          String(b.nameEn || ''), String(b.descriptionEn || ''), maxOrder + 1).run();
        const row = await env.DB.prepare('SELECT * FROM services WHERE id = ?').bind(id).first();
        return json({ ok: true, service: rowService(row) }, 201);
      }
      if (method === 'PUT' && parts[1] === 'services' && parts[2] && parts.length === 3) {
        const row = await env.DB.prepare('SELECT * FROM services WHERE id = ?').bind(parts[2]).first();
        if (!row) return json({ ok: false, error: 'Service nahi mili.' }, 404);
        const b = await readJson(request);
        if (b.name !== undefined && !String(b.name).trim()) return json({ ok: false, error: 'Service ka naam chahiye.' }, 400);
        await env.DB.prepare(
          `UPDATE services SET name=?, description=?, icon=?, name_hi=?, description_hi=?, name_en=?, description_en=? WHERE id=?`,
        ).bind(
          b.name !== undefined ? String(b.name).trim() : row.name,
          b.description !== undefined ? String(b.description) : row.description,
          b.icon !== undefined ? String(b.icon) : row.icon,
          b.nameHi !== undefined ? String(b.nameHi) : row.name_hi,
          b.descriptionHi !== undefined ? String(b.descriptionHi) : row.description_hi,
          b.nameEn !== undefined ? String(b.nameEn) : row.name_en,
          b.descriptionEn !== undefined ? String(b.descriptionEn) : row.description_en,
          parts[2],
        ).run();
        const updated = await env.DB.prepare('SELECT * FROM services WHERE id = ?').bind(parts[2]).first();
        return json({ ok: true, service: rowService(updated) });
      }
      if (method === 'DELETE' && parts[1] === 'services' && parts[2] && parts.length === 3) {
        await env.DB.prepare('DELETE FROM services WHERE id = ?').bind(parts[2]).run();
        return json({ ok: true });
      }

      // ---------------------------------------------------------------- work
      if (method === 'POST' && parts[1] === 'work' && parts.length === 2) {
        const b = await readJson(request);
        if (!b.name || !String(b.name).trim()) return json({ ok: false, error: 'Kaam ka naam chahiye.' }, 400);
        const link = cleanLink(b.link);
        if (link === null) return json({ ok: false, error: 'Link https:// se shuru hona chahiye, ya khaali chhodo.' }, 400);
        const logoUrl = cleanLogoUrl(b.logoUrl);
        if (logoUrl === null) return json({ ok: false, error: 'Logo URL https:// link ya images/logos/ wala path hona chahiye, ya khaali chhodo.' }, 400);
        const id = b.id && /^[a-z0-9-]+$/.test(b.id) ? b.id : slugId(b.name);
        const category = cleanCategory(b.category);
        const maxOrder = ((await env.DB.prepare('SELECT MAX(sort_order) AS m FROM work_items WHERE category = ?').bind(category).first()) || {}).m || 0;
        await env.DB.prepare(
          `INSERT INTO work_items (id, category, name, description, link, logo_url, tag, name_hi, description_hi, tag_hi, name_en, description_en, tag_en, sort_order)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT(id) DO UPDATE SET category=excluded.category, name=excluded.name, description=excluded.description,
             link=excluded.link, logo_url=excluded.logo_url, tag=excluded.tag, name_hi=excluded.name_hi,
             description_hi=excluded.description_hi, tag_hi=excluded.tag_hi,
             name_en=excluded.name_en, description_en=excluded.description_en, tag_en=excluded.tag_en`,
        ).bind(id, category, String(b.name).trim(), String(b.description || ''), link, logoUrl, String(b.tag || ''),
          String(b.nameHi || ''), String(b.descriptionHi || ''), String(b.tagHi || ''),
          String(b.nameEn || ''), String(b.descriptionEn || ''), String(b.tagEn || ''), maxOrder + 1).run();
        const row = await env.DB.prepare('SELECT * FROM work_items WHERE id = ?').bind(id).first();
        return json({ ok: true, work: rowWork(row) }, 201);
      }
      if (method === 'PUT' && parts[1] === 'work' && parts[2] && parts.length === 3) {
        const row = await env.DB.prepare('SELECT * FROM work_items WHERE id = ?').bind(parts[2]).first();
        if (!row) return json({ ok: false, error: 'Kaam nahi mila.' }, 404);
        const b = await readJson(request);
        if (b.name !== undefined && !String(b.name).trim()) return json({ ok: false, error: 'Kaam ka naam chahiye.' }, 400);
        const link = b.link !== undefined ? cleanLink(b.link) : row.link;
        if (link === null) return json({ ok: false, error: 'Link https:// se shuru hona chahiye, ya khaali chhodo.' }, 400);
        const logoUrl = b.logoUrl !== undefined ? cleanLogoUrl(b.logoUrl) : (row.logo_url || '');
        if (logoUrl === null) return json({ ok: false, error: 'Logo URL https:// link ya images/logos/ wala path hona chahiye, ya khaali chhodo.' }, 400);
        await env.DB.prepare(
          `UPDATE work_items SET category=?, name=?, description=?, link=?, logo_url=?, tag=?, name_hi=?, description_hi=?,
             tag_hi=?, name_en=?, description_en=?, tag_en=?, updated_at=datetime('now') WHERE id=?`,
        ).bind(
          b.category !== undefined ? cleanCategory(b.category) : (row.category || 'work'),
          b.name !== undefined ? String(b.name).trim() : row.name,
          b.description !== undefined ? String(b.description) : row.description,
          link,
          logoUrl,
          b.tag !== undefined ? String(b.tag) : row.tag,
          b.nameHi !== undefined ? String(b.nameHi) : row.name_hi,
          b.descriptionHi !== undefined ? String(b.descriptionHi) : row.description_hi,
          b.tagHi !== undefined ? String(b.tagHi) : row.tag_hi,
          b.nameEn !== undefined ? String(b.nameEn) : row.name_en,
          b.descriptionEn !== undefined ? String(b.descriptionEn) : row.description_en,
          b.tagEn !== undefined ? String(b.tagEn) : row.tag_en,
          parts[2],
        ).run();
        const updated = await env.DB.prepare('SELECT * FROM work_items WHERE id = ?').bind(parts[2]).first();
        return json({ ok: true, work: rowWork(updated) });
      }
      if (method === 'DELETE' && parts[1] === 'work' && parts[2] && parts.length === 3) {
        await env.DB.prepare('DELETE FROM work_items WHERE id = ?').bind(parts[2]).run();
        return json({ ok: true });
      }
    }

    return json({ ok: false, error: 'Not found.' }, 404);
  } catch (e) {
    return json({ ok: false, error: 'Server error: ' + (e.message || 'unknown') }, 500);
  }
}

function statusPage(title, body) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${title}</title></head><body style="font-family:system-ui,sans-serif;max-width:640px;margin:40px auto;padding:0 16px;line-height:1.6"><h1>${title}</h1>${body}</body></html>`;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === 'OPTIONS') {
      return withCors(new Response(null, { status: 204 }), request, env);
    }
    let response;
    if (url.pathname === '/' || url.pathname === '/admin') {
      response = new Response(
        statusPage(
          'Hello World Media — Backend API',
          `<p>Backend chal raha hai. Public API: <a href="/api/content">/api/content</a> · Health: <a href="/api/health">/api/health</a></p><p>Admin Panel frontend ke <code>admin.html</code> me hai. Frontend ke <code>js/config.js</code> me is Worker ka link daalo.</p>`,
        ),
        { status: 200, headers: { 'content-type': 'text/html; charset=utf-8' } },
      );
    } else if (url.pathname.startsWith('/api/')) {
      response = await handleApi(request, env);
    } else {
      response = json({ ok: false, error: 'Not found.' }, 404);
    }
    return withCors(response, request, env);
  },
};

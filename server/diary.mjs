const COOKIE = '__Host-aiolus_diary';
const SESSION_SECONDS = 7 * 24 * 3600;
const MAX_IMAGE = 1024 * 1024;
const MAX_BODY = 10 * 1024 * 1024;
const MAX_IMAGES = 9;
const MAX_CONTENT = 30000;
const encoder = new TextEncoder();
const UUID = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
const now = () => Math.floor(Date.now() / 1000);
const headers = {
  'Cache-Control': 'no-store, private, max-age=0',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'X-Robots-Tag': 'noindex, nofollow',
  'Vary': 'Cookie',
};

class ApiError extends Error {
  constructor(status, code) { super(code); this.status = status; }
}
const json = (data, status = 200, extra = {}) => Response.json(data, { status, headers: { ...headers, ...extra } });
function fail(status, code) { throw new ApiError(status, code); }
export const hex = (bytes) => [...new Uint8Array(bytes)].map(b => b.toString(16).padStart(2, '0')).join('');
export async function sha256(value) { return hex(await crypto.subtle.digest('SHA-256', typeof value === 'string' ? encoder.encode(value) : value)); }

export async function passwordHash(password, salt) {
  const key = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: encoder.encode(salt), iterations: 100000 }, key, 256));
}
export function equalStrings(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
export function validateDate(date) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date.slice(0, 4) < '1900' || date.slice(0, 4) > '2200') return false;
  const parsed = new Date(`${date}T00:00:00Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === date;
}
export function imageType(buffer) {
  const b = new Uint8Array(buffer);
  if (b.length >= 12 && hex(b.slice(0, 8)) === '89504e470d0a1a0a') return 'image/png';
  if (b.length >= 4 && b[0] === 255 && b[1] === 216 && b[2] === 255) return 'image/jpeg';
  if (b.length >= 12 && String.fromCharCode(...b.slice(0, 4)) === 'RIFF' && String.fromCharCode(...b.slice(8, 12)) === 'WEBP') return 'image/webp';
  return null;
}
const extension = (mime) => ({ 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' })[mime];
function tokenFrom(request) {
  const value = (request.headers.get('Cookie') || '').split(';').map(x => x.trim()).find(x => x.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1);
  return /^[a-f0-9]{64}$/.test(value || '') ? value : null;
}
function cookie(token, age = SESSION_SECONDS) {
  return `${COOKIE}=${token}; Path=/; Max-Age=${age}; HttpOnly; Secure; SameSite=Strict`;
}
async function session(request, db) {
  const token = tokenFrom(request);
  if (!token) return null;
  const tokenHash = await sha256(token);
  const found = await db.prepare('SELECT token_hash FROM diary_sessions WHERE token_hash = ? AND expires > ?').bind(tokenHash, now()).first();
  return found ? tokenHash : null;
}
async function limitedBody(request, max) {
  if (Number(request.headers.get('Content-Length')) > max) fail(413, 'too_large');
  if (!request.body) fail(400, 'empty_request');
  const reader = request.body.getReader();
  const parts = [];
  let length = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    length += value.length;
    if (length > max) { await reader.cancel(); fail(413, 'too_large'); }
    parts.push(value);
  }
  const bytes = new Uint8Array(length);
  let offset = 0;
  for (const part of parts) { bytes.set(part, offset); offset += part.length; }
  return bytes;
}
async function readJson(request, max = 4096) {
  try { return JSON.parse(new TextDecoder().decode(await limitedBody(request, max))); }
  catch (e) { if (e instanceof ApiError) throw e; fail(400, 'invalid_request'); }
}
async function login(request, env) {
  const db = env.DIARY_DB;
  const salt = env.DIARY_PASSWORD_SALT;
  if (!salt || !env.DIARY_PASSWORD_HASH) fail(503, 'not_configured');
  const ip = request.headers.get('CF-Connecting-IP') || 'local';
  const ipKey = await sha256(`${salt}:${ip}`);
  const time = now();
  const limitStatement = key => db.prepare(`
    INSERT INTO diary_login_limits(key, attempts, expires) VALUES (?, 1, ?)
    ON CONFLICT(key) DO UPDATE SET attempts = CASE WHEN expires <= ? THEN 1 ELSE attempts + 1 END,
      expires = CASE WHEN expires <= ? THEN excluded.expires ELSE expires END
    RETURNING attempts, expires`).bind(key, time + 900, time, time);
  const globalLimit = await limitStatement('global').first();
  if (globalLimit.attempts > 40) fail(429, 'too_many_attempts');
  const ipLimit = await limitStatement(ipKey).first();
  if (ipLimit.attempts > 8) fail(429, 'too_many_attempts');
  await db.prepare('DELETE FROM diary_login_limits WHERE expires <= ?').bind(time).run();
  const { password } = await readJson(request);
  if (typeof password !== 'string' || password.length > 128 || !equalStrings(await passwordHash(password, salt), env.DIARY_PASSWORD_HASH)) fail(401, 'invalid_password');
  const token = hex(crypto.getRandomValues(new Uint8Array(32)));
  await db.batch([
    db.prepare('INSERT INTO diary_sessions(token_hash, expires) VALUES (?, ?)').bind(await sha256(token), time + SESSION_SECONDS),
    db.prepare('DELETE FROM diary_sessions WHERE expires <= ?').bind(time),
    db.prepare('DELETE FROM diary_login_limits WHERE key = ? OR expires <= ?').bind(ipKey, time),
  ]);
  return json({ authenticated: true }, 200, { 'Set-Cookie': cookie(token) });
}

async function entryData(db, id) {
  const entry = await db.prepare('SELECT id, diary_date AS date, content, version, created_at, updated_at, backed_version FROM diary_entries WHERE id = ? AND deleted = 0').bind(id).first();
  if (!entry) fail(404, 'not_found');
  const { results } = await db.prepare('SELECT id, mime, size FROM diary_images WHERE entry_id = ? ORDER BY position, id').bind(id).all();
  entry.images = results.map(image => ({ ...image, url: `/api/diary/images/${image.id}` }));
  return entry;
}
async function backupStatus(db) {
  const pending = await db.prepare('SELECT COUNT(*) AS count FROM diary_backup_jobs').first();
  const lastError = await db.prepare('SELECT error FROM diary_backup_jobs WHERE error IS NOT NULL ORDER BY next_at DESC LIMIT 1').first();
  const storage = await db.prepare('SELECT COALESCE(SUM(size), 0) AS bytes FROM diary_images').first();
  return { pending: pending.count, error: lastError?.error || null, imageBytes: storage.bytes };
}
async function listEntries(url, db) {
  let cursor = null;
  if (url.searchParams.has('cursor')) {
    try {
      cursor = JSON.parse(atob(url.searchParams.get('cursor')));
      if (!validateDate(cursor.date) || !UUID.test(cursor.id) || typeof cursor.created !== 'string') throw new Error();
    } catch { fail(400, 'invalid_cursor'); }
  }
  const where = cursor ? 'AND (diary_date, created_at, id) < (?, ?, ?)' : '';
  const statement = db.prepare(`SELECT id, diary_date AS date, SUBSTR(content, 1, 180) AS excerpt, version, created_at, updated_at, backed_version,
    (SELECT COUNT(*) FROM diary_images WHERE entry_id = diary_entries.id) AS image_count
    FROM diary_entries WHERE deleted = 0 ${where} ORDER BY diary_date DESC, created_at DESC, id DESC LIMIT 31`);
  const { results } = await (cursor ? statement.bind(cursor.date, cursor.created, cursor.id) : statement).all();
  const hasMore = results.length > 30;
  const entries = results.slice(0, 30);
  const last = entries.at(-1);
  return { entries, cursor: hasMore ? btoa(JSON.stringify({ date: last.date, created: last.created_at, id: last.id })) : null, backup: await backupStatus(db) };
}
async function parseEntry(request) {
  let form;
  try {
    const bytes = await limitedBody(request, MAX_BODY);
    form = await new Response(bytes, { headers: { 'Content-Type': request.headers.get('Content-Type') || '' } }).formData();
  } catch (e) { if (e instanceof ApiError) throw e; fail(400, 'invalid_request'); }
  const date = form.get('date');
  const content = form.get('content');
  const version = Number(form.get('version'));
  const mutationId = form.get('mutationId');
  let retain;
  try { retain = JSON.parse(form.get('retain') || '[]'); } catch { fail(400, 'invalid_request'); }
  if (typeof date !== 'string' || !validateDate(date)) fail(400, 'invalid_date');
  if (typeof content !== 'string' || content.length > MAX_CONTENT) fail(400, 'invalid_content');
  if (!Number.isSafeInteger(version) || version < 0) fail(400, 'invalid_version');
  if (typeof mutationId !== 'string' || !UUID.test(mutationId)) fail(400, 'invalid_request');
  if (!Array.isArray(retain) || retain.length > MAX_IMAGES || retain.some(id => typeof id !== 'string' || !UUID.test(id)) || new Set(retain).size !== retain.length) fail(400, 'invalid_images');
  const files = form.getAll('images');
  if (retain.length + files.length > MAX_IMAGES) fail(400, 'too_many_images');
  const images = [];
  for (const file of files) {
    if (typeof file === 'string' || file.size > MAX_IMAGE || file.size === 0) fail(413, 'image_too_large');
    const data = await file.arrayBuffer();
    const mime = imageType(data);
    if (!mime) fail(415, 'unsupported_image');
    images.push({ id: crypto.randomUUID(), mime, data, size: file.size });
  }
  if (!content.trim() && !retain.length && !images.length) fail(400, 'empty_entry');
  return { date, content: content.replace(/\r\n?/g, '\n'), version, retain, images, mutationId };
}
async function saveEntry(request, db, id) {
  const input = await parseEntry(request);
  const old = await db.prepare('SELECT version, deleted, write_nonce FROM diary_entries WHERE id = ?').bind(id).first();
  if (old && !old.deleted && old.write_nonce === input.mutationId) return { id, version: old.version };
  if ((old && (old.deleted || old.version !== input.version)) || (!old && input.version !== 0)) fail(409, 'edit_conflict');
  const existing = await db.prepare('SELECT id FROM diary_images WHERE entry_id = ?').bind(id).all();
  if (input.retain.some(imageId => !existing.results.some(image => image.id === imageId))) fail(400, 'invalid_images');
  const nonce = input.mutationId;
  const stamp = new Date().toISOString();
  const nextVersion = input.version + 1;
  const guard = 'EXISTS (SELECT 1 FROM diary_entries WHERE id = ? AND write_nonce = ?)';
  const statements = [old
    ? db.prepare('UPDATE diary_entries SET diary_date = ?, content = ?, version = ?, updated_at = ?, write_nonce = ? WHERE id = ? AND version = ? AND deleted = 0').bind(input.date, input.content, nextVersion, stamp, nonce, id, input.version)
    : db.prepare('INSERT INTO diary_entries(id, diary_date, content, version, created_at, updated_at, write_nonce) VALUES (?, ?, ?, 1, ?, ?, ?) ON CONFLICT(id) DO NOTHING').bind(id, input.date, input.content, stamp, stamp, nonce),
  ];
  const placeholders = input.retain.map(() => '?').join(',');
  statements.push(db.prepare(`DELETE FROM diary_images WHERE entry_id = ? ${input.retain.length ? `AND id NOT IN (${placeholders})` : ''} AND ${guard}`).bind(id, ...input.retain, id, nonce));
  input.retain.forEach((imageId, position) => statements.push(db.prepare(`UPDATE diary_images SET position = ? WHERE id = ? AND entry_id = ? AND ${guard}`).bind(position, imageId, id, id, nonce)));
  input.images.forEach((image, position) => statements.push(db.prepare(`INSERT INTO diary_images(id, entry_id, mime, position, data, size) SELECT ?, ?, ?, ?, ?, ? WHERE ${guard}`).bind(image.id, id, image.mime, input.retain.length + position, image.data, image.size, id, nonce)));
  statements.push(db.prepare(`INSERT INTO diary_backup_jobs(entry_id, version) SELECT ?, ? WHERE ${guard}
    ON CONFLICT(entry_id) DO UPDATE SET version = excluded.version, attempts = 0, next_at = 0, error = NULL`).bind(id, nextVersion, id, nonce));
  const results = await db.batch(statements);
  if (!results[0].meta.changes) fail(409, 'edit_conflict');
  return { id, version: nextVersion };
}
async function deleteEntry(request, db, id) {
  const { version } = await readJson(request);
  if (!Number.isSafeInteger(version) || version < 1) fail(400, 'invalid_version');
  const nonce = crypto.randomUUID();
  const guard = 'EXISTS (SELECT 1 FROM diary_entries WHERE id = ? AND write_nonce = ?)';
  const results = await db.batch([
    db.prepare('UPDATE diary_entries SET deleted = 1, content = ?, version = version + 1, updated_at = ?, write_nonce = ? WHERE id = ? AND version = ? AND deleted = 0').bind('', new Date().toISOString(), nonce, id, version),
    db.prepare(`DELETE FROM diary_images WHERE entry_id = ? AND ${guard}`).bind(id, id, nonce),
    db.prepare(`INSERT INTO diary_backup_jobs(entry_id, version) SELECT ?, ? WHERE ${guard}
      ON CONFLICT(entry_id) DO UPDATE SET version = excluded.version, attempts = 0, next_at = 0, error = NULL`).bind(id, version + 1, id, nonce),
  ]);
  if (!results[0].meta.changes) fail(409, 'edit_conflict');
}

function bytesToBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let offset = 0; offset < bytes.length; offset += 8192) binary += String.fromCharCode(...bytes.subarray(offset, offset + 8192));
  return btoa(binary);
}
export function backupDirectory(entry) { return `${entry.diary_date}/${entry.id}`; }

async function github(env, method, endpoint, body) {
  const fetcher = env.GITHUB_FETCH || fetch;
  const response = await fetcher(`https://api.github.com/repos/${env.DIARY_GITHUB_REPO || 'Aiolus-X/Daily'}${endpoint}`, {
    method,
    headers: { Authorization: `Bearer ${env.DIARY_GITHUB_TOKEN}`, 'User-Agent': 'Aiolus-private-diary', Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', ...(body ? { 'Content-Type': 'application/json' } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {}),
    signal: AbortSignal.timeout(12000),
  });
  if (!response.ok) {
    const error = new Error(response.status === 401 || response.status === 403 ? 'github_auth' : 'github_unavailable');
    error.status = response.status;
    throw error;
  }
  return response.status === 204 ? null : response.json();
}

async function backupOne(env, job, owner) {
  const db = env.DIARY_DB;
  // Every upload rechecks privacy; never send diary text/images to a public repo.
  const repo = await github(env, 'GET', '');
  if (!repo.private) throw new Error('repository_not_private');
  const branch = repo.default_branch || 'main';
  const snapshot = await db.batch([
    db.prepare('SELECT * FROM diary_entries WHERE id = ?').bind(job.entry_id),
    db.prepare('SELECT * FROM diary_images WHERE entry_id = ? ORDER BY position, id').bind(job.entry_id),
    db.prepare('SELECT paths FROM diary_backup_files WHERE entry_id = ?').bind(job.entry_id),
  ]);
  const entry = snapshot[0].results[0];
  if (!entry || entry.version !== job.version) return;
  const oldPaths = JSON.parse(snapshot[2].results[0]?.paths || '[]');
  const files = [];
  if (!entry.deleted) {
    const directory = backupDirectory(entry);
    files.push({ path: `${directory}/${entry.diary_date}.txt`, mode: '100644', type: 'blob', content: entry.content });
    files.push({ path: `${directory}/metadata.json`, mode: '100644', type: 'blob', content: JSON.stringify({ id: entry.id, date: entry.diary_date, created_at: entry.created_at, updated_at: entry.updated_at, version: entry.version }, null, 2) + '\n' });
    for (const [i, image] of snapshot[1].results.entries()) {
      const blob = await github(env, 'POST', '/git/blobs', { content: bytesToBase64(image.data), encoding: 'base64' });
      files.push({ path: `${directory}/${String(i + 1).padStart(2, '0')}-${image.id}.${extension(image.mime)}`, mode: '100644', type: 'blob', sha: blob.sha });
    }
  }
  let published = false;
  for (let attempt = 0; attempt < 3 && !published; attempt++) {
    const renewed = await db.prepare('UPDATE diary_locks SET expires = ? WHERE name = ? AND owner = ?').bind(now() + 240, 'backup', owner).run();
    if (!renewed.meta.changes) throw new Error('backup_busy');
    const ref = await github(env, 'GET', `/git/ref/heads/${encodeURIComponent(branch)}`);
    const commit = await github(env, 'GET', `/git/commits/${ref.object.sha}`);
    const oldTree = await github(env, 'GET', `/git/trees/${commit.tree.sha}?recursive=1`);
    if (oldTree.truncated) throw new Error('backup_tree_too_large');
    const present = new Set(oldTree.tree.map(file => file.path));
    const paths = new Set(files.map(file => file.path));
    // Recover even if the previous request published a commit but crashed before
    // recording backup_files. Only touch date directories owned by this UUID.
    const ownedPaths = oldTree.tree.filter(file => new RegExp(`^\\d{4}-\\d{2}-\\d{2}/${entry.id}/`).test(file.path) && file.type === 'blob').map(file => file.path);
    const deletions = [...new Set([...oldPaths, ...ownedPaths])].filter(p => present.has(p) && !paths.has(p)).map(p => ({ path: p, mode: '100644', type: 'blob', sha: null }));
    if (files.length || deletions.length) {
      const tree = await github(env, 'POST', '/git/trees', { base_tree: commit.tree.sha, tree: [...deletions, ...files] });
      const next = await github(env, 'POST', '/git/commits', { message: `Diary ${entry.deleted ? 'delete' : 'save'} ${entry.diary_date}`, tree: tree.sha, parents: [ref.object.sha] });
      try { await github(env, 'PATCH', `/git/refs/heads/${encodeURIComponent(branch)}`, { sha: next.sha, force: false }); }
      catch (error) { if ((error.status === 409 || error.status === 422) && attempt < 2) continue; throw error; }
    }
    published = true;
  }
  if (!published) throw new Error('github_unavailable');
  await db.batch([
    db.prepare('INSERT INTO diary_backup_files(entry_id, paths) VALUES (?, ?) ON CONFLICT(entry_id) DO UPDATE SET paths = excluded.paths').bind(entry.id, JSON.stringify(files.map(file => file.path))),
    db.prepare('UPDATE diary_entries SET backed_version = ? WHERE id = ?').bind(entry.version, entry.id),
    db.prepare('DELETE FROM diary_backup_jobs WHERE entry_id = ? AND version = ?').bind(entry.id, entry.version),
  ]);
}

export async function syncBackup(env, { entryId = null, manual = false } = {}) {
  if (!env.DIARY_GITHUB_TOKEN) return;
  const db = env.DIARY_DB;
  const owner = crypto.randomUUID();
  const lock = await db.prepare(`INSERT INTO diary_locks(name, owner, expires) VALUES ('backup', ?, ?)
    ON CONFLICT(name) DO UPDATE SET owner = excluded.owner, expires = excluded.expires WHERE diary_locks.expires <= ?`).bind(owner, now() + 240, now()).run();
  if (!lock.meta.changes) return;
  try {
    const where = entryId ? 'WHERE entry_id = ?' : manual ? '' : 'WHERE next_at <= ?';
    const statement = db.prepare(`SELECT * FROM diary_backup_jobs ${where} ORDER BY next_at, entry_id LIMIT 1`);
    const { results } = await (entryId ? statement.bind(entryId) : manual ? statement : statement.bind(now())).all();
    for (const job of results) {
      try { await backupOne(env, job, owner); }
      catch (error) {
        const known = ['repository_not_private', 'github_auth', 'backup_tree_too_large', 'backup_busy'];
        const code = known.includes(error.message) ? error.message : 'github_unavailable';
        await db.prepare('UPDATE diary_backup_jobs SET attempts = attempts + 1, next_at = ?, error = ? WHERE entry_id = ? AND version = ?').bind(now() + Math.min(3600, 30 * 2 ** Math.min(job.attempts, 7)), code, job.entry_id, job.version).run();
      }
    }
  } finally {
    await db.prepare('DELETE FROM diary_locks WHERE name = ? AND owner = ?').bind('backup', owner).run();
  }
}

export async function handleDiary(request, env, ctx = {}) {
  try {
    const url = new URL(request.url);
    const origin = env.DIARY_ORIGIN || 'https://aiolus.io';
    if (url.origin !== origin) fail(403, 'origin_denied');
    if (!env.DIARY_DB) fail(503, 'not_configured');
    if (!['GET', 'HEAD'].includes(request.method)) {
      if (request.headers.get('Origin') !== origin || request.headers.get('Sec-Fetch-Site') === 'cross-site') fail(403, 'origin_denied');
    }
    const path = url.pathname.replace(/\/$/, '');
    if (path === '/api/diary/login' && request.method === 'POST') return await login(request, env);
    const auth = await session(request, env.DIARY_DB);
    if (!auth) fail(401, 'unauthorized');
    if (path === '/api/diary/logout' && request.method === 'POST') {
      await env.DIARY_DB.prepare('DELETE FROM diary_sessions WHERE token_hash = ?').bind(auth).run();
      return json({ ok: true }, 200, { 'Set-Cookie': cookie('', 0) });
    }
    if (path === '/api/diary/session' && request.method === 'GET') return json({ authenticated: true });
    if (path === '/api/diary/entries' && request.method === 'GET') {
      const result = await listEntries(url, env.DIARY_DB);
      if (result.backup.pending && ctx.waitUntil) ctx.waitUntil(syncBackup(env).catch(() => {}));
      return json(result);
    }
    if (path === '/api/diary/backup' && request.method === 'POST') {
      await syncBackup(env, { manual: true });
      return json(await backupStatus(env.DIARY_DB));
    }
    const imageMatch = path.match(/^\/api\/diary\/images\/([a-f0-9-]+)$/);
    if (imageMatch && request.method === 'GET' && UUID.test(imageMatch[1])) {
      const image = await env.DIARY_DB.prepare('SELECT mime, data FROM diary_images WHERE id = ? AND EXISTS (SELECT 1 FROM diary_entries WHERE id = diary_images.entry_id AND deleted = 0)').bind(imageMatch[1]).first();
      if (!image) fail(404, 'not_found');
      return new Response(new Uint8Array(image.data), { headers: { ...headers, 'Content-Type': image.mime, 'Content-Disposition': 'inline', 'Cross-Origin-Resource-Policy': 'same-origin', 'Content-Security-Policy': "default-src 'none'; sandbox" } });
    }
    const entryMatch = path.match(/^\/api\/diary\/entries\/([a-f0-9-]+)$/);
    if (entryMatch && UUID.test(entryMatch[1])) {
      const id = entryMatch[1];
      if (request.method === 'GET') return json(await entryData(env.DIARY_DB, id));
      if (request.method === 'PUT') {
        const saved = await saveEntry(request, env.DIARY_DB, id);
        // Primary persistence is complete before contacting the backup provider.
        try { await syncBackup(env, { entryId: id }); } catch { /* Durable queue survives. */ }
        return json({ ...saved, saved: true, backup: await backupStatus(env.DIARY_DB) });
      }
      if (request.method === 'DELETE') {
        await deleteEntry(request, env.DIARY_DB, id);
        try { await syncBackup(env, { entryId: id }); } catch { /* Durable queue survives. */ }
        return json({ deleted: true, backup: await backupStatus(env.DIARY_DB) });
      }
    }
    fail(404, 'not_found');
  } catch (error) {
    if (error instanceof ApiError) return json({ error: error.message }, error.status, error.status === 429 ? { 'Retry-After': '900' } : {});
    console.error('Diary request failed'); // Never log request bodies, credentials, or diary content.
    return json({ error: 'server_error' }, 500);
  }
}

import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { diaryDB, fakeGitHub } from './helpers/diary-db.mjs';
import { handleDiary, passwordHash, sha256, validateDate, imageType, syncBackup } from '../server/diary.mjs';

const origin = 'https://aiolus.io';
const testPassword = 'Test-only-strong-passphrase';
const salt = 'test-only-salt-not-a-production-credential';
const hash = await passwordHash(testPassword, salt);
const png = Uint8Array.from(Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=', 'base64'));

async function fixture(t, options = {}) {
  const db = diaryDB(options.filename);
  t.after(() => db.sqlite.close());
  const github = fakeGitHub(options);
  const env = { DIARY_DB: db, DIARY_PASSWORD_HASH: hash, DIARY_PASSWORD_SALT: salt, DIARY_ORIGIN: origin, DIARY_GITHUB_TOKEN: 'test-token', GITHUB_FETCH: github.fetcher };
  const token = 'a'.repeat(64);
  await db.prepare('INSERT INTO diary_sessions VALUES (?, ?)').bind(await sha256(token), Math.floor(Date.now() / 1000) + 3600).run();
  const cookie = `__Host-aiolus_diary=${token}`;
  const send = (endpoint, { method = 'GET', body, auth = true, requestOrigin = origin, ip = '192.0.2.1', headers = {} } = {}) => handleDiary(new Request(`${origin}/api/diary${endpoint}`, { method, headers: { Origin: requestOrigin, 'CF-Connecting-IP': ip, ...(auth ? { Cookie: cookie } : {}), ...(body && !(body instanceof FormData) ? { 'Content-Type': 'application/json' } : {}), ...headers }, ...(body ? { body: body instanceof FormData ? body : JSON.stringify(body) } : {}) }), env);
  return { db, env, github, send, cookie };
}
function entryForm({ date = '2026-11-13', content = 'A private thought. 私人日记。', version = 0, retain = [], images = [], mutationId = crypto.randomUUID() } = {}) {
  const data = new FormData(); data.set('date', date); data.set('content', content); data.set('version', version); data.set('mutationId', mutationId); data.set('retain', JSON.stringify(retain));
  for (const image of images) data.append('images', new Blob([image.bytes || png], { type: image.type || 'image/png' }), image.name || 'photo.png');
  return data;
}

test('diary date validation includes leap days and rejects malformed dates', () => {
  assert.ok(validateDate('2024-02-29')); assert.ok(!validateDate('2025-02-29')); assert.ok(!validateDate('2026-13-01')); assert.ok(!validateDate('../2026-01-01')); assert.ok(!validateDate('0000-01-01'));
});
test('server recognizes only safe raster types, not SVG or HTML disguised by a MIME type', () => {
  assert.equal(imageType(png), 'image/png'); assert.equal(imageType(new TextEncoder().encode('<svg onload="alert(1)">')), null);
});
test('every data and image endpoint requires a session and is never publicly cached', async t => {
  const { send } = await fixture(t);
  for (const endpoint of ['/session', '/entries', `/entries/${crypto.randomUUID()}`, `/images/${crypto.randomUUID()}`]) {
    const response = await send(endpoint, { auth: false }); assert.equal(response.status, 401); assert.match(response.headers.get('Cache-Control'), /no-store/); assert.equal(response.headers.get('Access-Control-Allow-Origin'), null);
  }
});
test('login verifies a salted hash, issues a secure HttpOnly cookie, and logout revokes it', async t => {
  const { send, env } = await fixture(t);
  assert.equal((await send('/login', { method: 'POST', auth: false, body: { password: 'wrong' } })).status, 401);
  const response = await send('/login', { method: 'POST', auth: false, body: { password: testPassword } });
  assert.equal(response.status, 200);
  const cookie = response.headers.get('Set-Cookie');
  assert.match(cookie, /HttpOnly/); assert.match(cookie, /Secure/); assert.match(cookie, /SameSite=Strict/); assert.ok(!cookie.includes(testPassword));
  const sessionCookie = cookie.split(';')[0];
  assert.equal((await handleDiary(new Request(`${origin}/api/diary/session`, { headers: { Cookie: sessionCookie } }), env)).status, 200);
  assert.equal((await handleDiary(new Request(`${origin}/api/diary/logout`, { method: 'POST', headers: { Cookie: sessionCookie, Origin: origin } }), env)).status, 200);
  assert.equal((await handleDiary(new Request(`${origin}/api/diary/session`, { headers: { Cookie: sessionCookie } }), env)).status, 401);
});
test('cross-origin writes and preview-host access are refused', async t => {
  const { send, env } = await fixture(t);
  assert.equal((await send('/login', { method: 'POST', auth: false, requestOrigin: 'https://attacker.test', body: { password: testPassword } })).status, 403);
  assert.equal((await send(`/entries/${crypto.randomUUID()}`, { method: 'PUT', requestOrigin: 'null', body: entryForm() })).status, 403);
  assert.equal((await handleDiary(new Request('https://preview.pages.dev/api/diary/session'), env)).status, 403);
});
test('failed login attempts are persistently rate limited', async t => {
  const { send } = await fixture(t);
  for (let i = 0; i < 8; i++) assert.equal((await send('/login', { method: 'POST', auth: false, body: { password: 'wrong' } })).status, 401);
  const response = await send('/login', { method: 'POST', auth: false, body: { password: testPassword } });
  assert.equal(response.status, 429); assert.equal(response.headers.get('Retry-After'), '900');
});
test('create, read, image retrieval, edit date, and delete are durable and mirrored to private GitHub', async t => {
  const { send, github, db } = await fixture(t);
  const id = crypto.randomUUID();
  const created = await send(`/entries/${id}`, { method: 'PUT', body: entryForm({ images: [{}] }) });
  assert.equal(created.status, 200); assert.equal((await created.json()).backup.pending, 0);
  const entry = await (await send(`/entries/${id}`)).json();
  assert.equal(entry.version, 1); assert.equal(entry.images.length, 1); assert.equal(entry.backed_version, 1);
  const imageResponse = await send(`/images/${entry.images[0].id}`);
  assert.equal(imageResponse.headers.get('Content-Type'), 'image/png'); assert.deepEqual(new Uint8Array(await imageResponse.arrayBuffer()), png);
  const oldPath = `2026-11-13/${id}/2026-11-13.txt`;
  assert.equal(github.state.tree.get(oldPath).content, entry.content);
  const updated = await send(`/entries/${id}`, { method: 'PUT', body: entryForm({ date: '2020-02-29', content: 'Edited text', version: 1, retain: entry.images.map(i => i.id) }) });
  assert.equal(updated.status, 200); assert.equal(github.state.tree.has(oldPath), false);
  assert.equal(github.state.tree.get(`2020-02-29/${id}/2020-02-29.txt`).content, 'Edited text');
  assert.equal((await send(`/entries/${id}`, { method: 'DELETE', body: { version: 2 } })).status, 200);
  assert.equal((await send(`/entries/${id}`)).status, 404); assert.equal((await send(`/images/${entry.images[0].id}`)).status, 404);
  assert.equal(github.state.tree.size, 0); assert.equal(db.sqlite.prepare('SELECT COUNT(*) n FROM diary_backup_jobs').get().n, 0);
});
test('GitHub outage cannot lose primary saves, and queued backups survive retry', async t => {
  const { send, db, github, env } = await fixture(t, { failure: 503 });
  const id = crypto.randomUUID(); const result = await (await send(`/entries/${id}`, { method: 'PUT', body: entryForm() })).json();
  assert.equal(result.saved, true); assert.equal(result.backup.pending, 1); assert.equal((await send(`/entries/${id}`)).status, 200);
  assert.equal(db.sqlite.prepare('SELECT attempts FROM diary_backup_jobs').get().attempts, 1);
  github.state.failure = null; await syncBackup(env, { manual: true });
  assert.equal(db.sqlite.prepare('SELECT COUNT(*) n FROM diary_backup_jobs').get().n, 0);
  assert.ok(github.state.tree.has(`2026-11-13/${id}/2026-11-13.txt`));
});
test('backup refuses a public repository before uploading any diary data', async t => {
  const { send, github } = await fixture(t, { privateRepo: false });
  const result = await (await send(`/entries/${crypto.randomUUID()}`, { method: 'PUT', body: entryForm({ images: [{}] }) })).json();
  assert.equal(result.saved, true); assert.equal(result.backup.error, 'repository_not_private');
  assert.deepEqual(github.state.calls.map(c => c.method), ['GET']);
});
test('same-day entries get distinct backup directories; retries are idempotent and stale edits cannot overwrite', async t => {
  const { send } = await fixture(t);
  const first = crypto.randomUUID(), second = crypto.randomUUID(), mutationId = crypto.randomUUID();
  assert.equal((await send(`/entries/${first}`, { method: 'PUT', body: entryForm({ mutationId }) })).status, 200);
  assert.equal((await send(`/entries/${first}`, { method: 'PUT', body: entryForm({ mutationId }) })).status, 200);
  assert.equal((await (await send(`/entries/${first}`)).json()).version, 1);
  assert.equal((await send(`/entries/${first}`, { method: 'PUT', body: entryForm({ version: 0 }) })).status, 409);
  assert.equal((await send(`/entries/${second}`, { method: 'PUT', body: entryForm() })).status, 200);
  const list = await (await send('/entries')).json(); assert.equal(list.entries.length, 2);
});
test('unsupported/oversize images, invalid retention, and empty text are rejected without writes', async t => {
  const { send, db } = await fixture(t);
  for (const [body, status] of [
    [entryForm({ date: '2025-02-29' }), 400],
    [entryForm({ content: '' }), 400],
    [entryForm({ retain: [crypto.randomUUID()] }), 400],
    [entryForm({ images: [{ bytes: new Uint8Array(1024 * 1024 + 1) }] }), 413],
    [entryForm({ images: [{ bytes: new TextEncoder().encode('<svg/>'), type: 'image/png' }] }), 415],
    [entryForm({ images: Array(10).fill({}) }), 400],
  ]) assert.equal((await send(`/entries/${crypto.randomUUID()}`, { method: 'PUT', body })).status, status);
  assert.equal(db.sqlite.prepare('SELECT COUNT(*) n FROM diary_entries').get().n, 0);
});
test('another entry cannot steal or delete existing image identifiers', async t => {
  const { send } = await fixture(t);
  const first = crypto.randomUUID();
  await send(`/entries/${first}`, { method: 'PUT', body: entryForm({ images: [{}] }) });
  const entry = await (await send(`/entries/${first}`)).json();
  assert.equal((await send(`/entries/${crypto.randomUUID()}`, { method: 'PUT', body: entryForm({ retain: entry.images.map(i => i.id) }) })).status, 400);
  assert.equal((await send(`/images/${entry.images[0].id}`)).status, 200);
});
test('backup retries non-fast-forward refs without force-pushing', async t => {
  const { send, github } = await fixture(t, { conflict: true });
  const response = await send(`/entries/${crypto.randomUUID()}`, { method: 'PUT', body: entryForm() });
  assert.equal((await response.json()).backup.pending, 0);
  assert.equal(github.state.calls.filter(c => c.path.startsWith('/git/refs/')).length, 2);
});

test('backup retry cleans old date paths after a crash before local bookkeeping', async t => {
  const { send, db, github } = await fixture(t);
  const id = crypto.randomUUID();
  await send(`/entries/${id}`, { method: 'PUT', body: entryForm() });
  db.sqlite.prepare('DELETE FROM diary_backup_files WHERE entry_id = ?').run(id);
  await send(`/entries/${id}`, { method: 'PUT', body: entryForm({ version: 1, date: '2026-11-14' }) });
  assert.equal(github.state.tree.has(`2026-11-13/${id}/2026-11-13.txt`), false);
  assert.equal(github.state.tree.has(`2026-11-14/${id}/2026-11-14.txt`), true);
});

test('global login limit bounds IP rows and resists IP rotation', async t => {
  const { send, db } = await fixture(t);
  const future = Math.floor(Date.now() / 1000) + 900;
  db.sqlite.prepare('INSERT INTO diary_login_limits VALUES (?, ?, ?)').run('global', 40, future);
  for (let i = 0; i < 3; i++) assert.equal((await send('/login', { method: 'POST', auth: false, ip: `198.51.100.${i}`, body: { password: testPassword } })).status, 429);
  assert.equal(db.sqlite.prepare('SELECT COUNT(*) n FROM diary_login_limits').get().n, 1);
});
test('publication ordering uses user-supplied dates and pagination has no duplicates', async t => {
  const { send, db } = await fixture(t);
  for (let i = 0; i < 35; i++) db.sqlite.prepare('INSERT INTO diary_entries(id,diary_date,content,version,created_at,updated_at,write_nonce) VALUES (?,?,?,1,?,?,?)').run(crypto.randomUUID(), i < 2 ? '2030-12-31' : '2020-01-01', 'text', String(i).padStart(3, '0'), '', crypto.randomUUID());
  const first = await (await send('/entries')).json(); const second = await (await send(`/entries?cursor=${encodeURIComponent(first.cursor)}`)).json();
  assert.equal(first.entries[0].date, '2030-12-31'); assert.equal(first.entries.length, 30); assert.equal(second.entries.length, 5); assert.equal(new Set([...first.entries, ...second.entries].map(e => e.id)).size, 35);
});
test('entries and images survive a process/database reopen', async t => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'aiolus-diary-test-'));
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  const filename = path.join(directory, 'persistent.sqlite');
  const { send, db } = await fixture(t, { filename }); const id = crypto.randomUUID();
  await send(`/entries/${id}`, { method: 'PUT', body: entryForm({ images: [{}] }) });
  const reopened = diaryDB(filename);
  assert.equal(reopened.sqlite.prepare('SELECT content FROM diary_entries WHERE id = ?').get(id).content, 'A private thought. 私人日记。');
  assert.equal(reopened.sqlite.prepare('SELECT COUNT(*) n FROM diary_images').get().n, 1); reopened.sqlite.close();
});

test('saving a newer revision while an older backup is in flight keeps the new job queued', async t => {
  const { send, db, env, github } = await fixture(t);
  const id = crypto.randomUUID();
  const original = env.GITHUB_FETCH;
  let injected = false;
  env.GITHUB_FETCH = async (url, options) => {
    const response = await original(url, options);
    if (!injected && options.method === 'PATCH' && url.includes('/git/refs/')) {
      injected = true;
      const newer = await send(`/entries/${id}`, { method: 'PUT', body: entryForm({ version: 1, content: 'newer revision' }) });
      assert.equal(newer.status, 200);
    }
    return response;
  };
  await send(`/entries/${id}`, { method: 'PUT', body: entryForm() });
  assert.equal(db.sqlite.prepare('SELECT version FROM diary_backup_jobs').get().version, 2);
  assert.equal((await (await send(`/entries/${id}`)).json()).content, 'newer revision');
  await syncBackup(env, { manual: true });
  assert.equal(github.state.tree.get(`2026-11-13/${id}/2026-11-13.txt`).content, 'newer revision');
});

test('failed atomic image write rolls back the diary and backup queue together', async t => {
  const { send, db } = await fixture(t);
  db.sqlite.exec("CREATE TRIGGER reject_test_image BEFORE INSERT ON diary_images BEGIN SELECT RAISE(ABORT, 'test-only failure'); END");
  const response = await send(`/entries/${crypto.randomUUID()}`, { method: 'PUT', body: entryForm({ images: [{}] }) });
  assert.equal(response.status, 500);
  assert.equal(db.sqlite.prepare('SELECT COUNT(*) n FROM diary_entries').get().n, 0);
  assert.equal(db.sqlite.prepare('SELECT COUNT(*) n FROM diary_backup_jobs').get().n, 0);
});

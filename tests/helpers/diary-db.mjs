import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';

export function diaryDB(filename = ':memory:') {
  const sqlite = new DatabaseSync(filename);
  sqlite.exec('PRAGMA foreign_keys = ON');
  sqlite.exec(fs.readFileSync(new URL('../../migrations/0001_diary.sql', import.meta.url), 'utf8'));
  const normalize = value => value instanceof Uint8Array ? [...value] : typeof value === 'bigint' ? Number(value) : value;
  const row = value => value ? Object.fromEntries(Object.entries(value).map(([k, v]) => [k, normalize(v)])) : null;
  const db = {
    sqlite,
    prepare(sql) {
      let args = [];
      const query = {
        bind(...values) { args = values.map(v => v instanceof ArrayBuffer ? new Uint8Array(v) : v); return query; },
        async first() { return row(sqlite.prepare(sql).get(...args)); },
        async all() { return { success: true, results: sqlite.prepare(sql).all(...args).map(row) }; },
        async run() {
          const statement = sqlite.prepare(sql);
          if (/\bRETURNING\b/i.test(sql)) { const results = statement.all(...args).map(row); return { success: true, results, meta: { changes: results.length } }; }
          if (/^\s*SELECT/i.test(sql)) return query.all();
          const result = statement.run(...args); return { success: true, results: [], meta: { changes: Number(result.changes) } };
        },
      };
      return query;
    },
    async batch(statements) {
      sqlite.exec('BEGIN IMMEDIATE');
      try { const results = []; for (const statement of statements) results.push(await statement.run()); sqlite.exec('COMMIT'); return results; }
      catch (error) { sqlite.exec('ROLLBACK'); throw error; }
    },
  };
  return db;
}

export function fakeGitHub({ privateRepo = true, failure = null, conflict = false } = {}) {
  const state = { privateRepo, failure, conflict, calls: [], tree: new Map(), blobs: new Map(), head: 'head0', trees: new Map(), commits: new Map([['head0', { tree: { sha: 'tree0' } }]]) };
  state.trees.set('tree0', new Map());
  const respond = (data, status = 200) => Response.json(data, { status });
  let counter = 0;
  const fetcher = async (url, options) => {
    const pathname = new URL(url).pathname.replace('/repos/Aiolus-X/Daily', '');
    state.calls.push({ path: pathname, method: options.method });
    if (state.failure) return respond({ message: 'unavailable' }, state.failure);
    const body = options.body ? JSON.parse(options.body) : null;
    if (pathname === '') return respond({ private: state.privateRepo, default_branch: 'main' });
    if (pathname.startsWith('/git/ref/heads/')) return respond({ object: { sha: state.head } });
    if (pathname.startsWith('/git/commits/')) return respond(state.commits.get(pathname.split('/').at(-1)));
    if (pathname.startsWith('/git/trees/')) return respond({ truncated: false, tree: [...state.trees.get(pathname.split('/').at(-1))].map(([path, item]) => ({ path, ...item })) });
    if (pathname === '/git/blobs') { const sha = `blob${++counter}`; state.blobs.set(sha, body); return respond({ sha }); }
    if (pathname === '/git/trees') {
      const sha = `tree${++counter}`, tree = new Map(state.trees.get(body.base_tree));
      for (const item of body.tree) { if (item.sha === null) tree.delete(item.path); else tree.set(item.path, item); }
      state.trees.set(sha, tree); return respond({ sha });
    }
    if (pathname === '/git/commits') { const sha = `commit${++counter}`; state.commits.set(sha, { tree: { sha: body.tree } }); return respond({ sha }); }
    if (pathname.startsWith('/git/refs/heads/')) {
      if (state.conflict) { state.conflict = false; return respond({}, 422); }
      if (body.force !== false) throw new Error('Backup must not force push');
      state.head = body.sha; state.tree = state.trees.get(state.commits.get(body.sha).tree.sha); return respond({ object: { sha: state.head } });
    }
    throw new Error(`Unexpected GitHub mock request ${pathname}`);
  };
  return { state, fetcher };
}

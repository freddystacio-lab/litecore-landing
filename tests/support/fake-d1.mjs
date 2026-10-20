// Minimal in-memory stand-in for a D1 binding: records every statement and
// answers `count(*)` selects with a configurable number.
export function fakeD1({ count = 0 } = {}) {
  const statements = [];
  const db = {
    count,
    statements,
    prepare(sql) {
      const entry = { sql, params: [] };
      const stmt = {
        bind(...params) { entry.params = params; return stmt; },
        async run() { statements.push(entry); return { success: true, meta: {}, results: [] }; },
        async all() { statements.push(entry); return { success: true, meta: {}, results: [] }; },
        async raw() { statements.push(entry); return /count\(/i.test(sql) ? [[db.count]] : []; },
        async first() { statements.push(entry); return null; },
      };
      return stmt;
    },
    async batch(list) { return Promise.all(list.map((s) => s.run())); },
  };
  return db;
}

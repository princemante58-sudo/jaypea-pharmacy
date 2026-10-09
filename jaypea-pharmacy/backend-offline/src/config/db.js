const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

const baseDir = process.pkg
  ? path.dirname(process.execPath)
  : path.join(__dirname, '..', '..');
const dbPath = path.join(baseDir, 'data', 'jaypea.db');
let sqlite = null;

function getDb() {
  if (!sqlite) {
    if (!fs.existsSync(dbPath)) {
      throw new Error('Database not found. Setup has not been completed.');
    }
    sqlite = new Database(dbPath);
    sqlite.pragma('foreign_keys = ON');
  }
  return sqlite;
}

function translate(sql) {
  let out = sql.replace(/\bFOR UPDATE\b/gi, '');
  out = out.replace(/CURRENT_DATE \+ INTERVAL '(\d+) days?'/gi, "date('now', '+$1 days')");
  out = out.replace(/date\('now'\) \+ INTERVAL '(\d+) days?'/gi, "date('now', '+$1 days')");
  out = out.replace(/\bILIKE\b/gi, 'LIKE');
  out = out.replace(/CURRENT_DATE/gi, "date('now')");
  out = out.replace(/([a-zA-Z_][\w.]*)::date/gi, 'date(\)');
  out = out.replace(/\bNOW\(\)/gi, "datetime('now')");
  return out;
}

function expandParams(sql, params) {
  const order = [];
  const expanded = sql.replace(/\$(\d+)/g, (_, n) => {
    order.push(Number(n) - 1);
    return '?';
  });
  const newParams = order.map((i) => params[i]);
  return { sql: expanded, params: newParams };
}

function hasReturning(sql) {
  return /RETURNING/i.test(sql);
}

function stripReturning(sql) {
  return sql.replace(/RETURNING[\s\S]*$/i, '').trim();
}

function toSqliteParam(p) {
  if (p === undefined) return null;
  if (typeof p === 'boolean') return p ? 1 : 0;
  if (p instanceof Date) return p.toISOString();
  return p;
}

async function query(sql, rawParams = []) {
  const cleanParams = rawParams.map(toSqliteParam);
  const { sql: expandedSql, params } = expandParams(sql, cleanParams);
  const translated = translate(expandedSql);

  try {
    const isSelect = /^\s*(SELECT|WITH)/i.test(translated);

    if (isSelect) {
      const stmt = getDb().prepare(translated);
      const rows = stmt.all(...params);
      return { rows };
    }

    if (hasReturning(translated)) {
      const withoutReturning = stripReturning(translated);
      const stmt = getDb().prepare(withoutReturning);
      const info = stmt.run(...params);
      const table = withoutReturning.match(/^\s*(INSERT INTO|UPDATE)\s+(\w+)/i)?.[2];
      if (table && /^\s*INSERT/i.test(withoutReturning)) {
        const row = getDb().prepare(`SELECT * FROM ${table} WHERE rowid = ?`).get(info.lastInsertRowid);
        return { rows: row ? [row] : [] };
      }
      return { rows: [] };
    }

    const stmt = getDb().prepare(translated);
    const info = stmt.run(...params);
    return { rows: [], rowCount: info.changes };
  } catch (err) {
    console.error('SQL FAILED:', translated);
    console.error('PARAM COUNT:', params.length, params);
    throw err;
  }
}

const pool = {
  connect: async () => ({
    query,
    release: () => {},
  }),
};

module.exports = { query, pool };

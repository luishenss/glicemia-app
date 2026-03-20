const DATABASE_URL = process.env.DATABASE_URL;

let adapter;

// --- Adapter PostgreSQL ---
function pgAdapter() {
  const { Pool } = require('pg');
  const pool = new Pool({
    connectionString: DATABASE_URL,
    ssl: { rejectUnauthorized: false },
  });

  return {
    async init() {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS medicoes (
          id SERIAL PRIMARY KEY,
          valor INTEGER NOT NULL,
          momento TEXT NOT NULL,
          data_hora TEXT NOT NULL,
          criado_em TIMESTAMP DEFAULT NOW()
        )
      `);
    },

    async all(sql, params = []) {
      const res = await pool.query(sql, params);
      return res.rows;
    },

    async run(sql, params = []) {
      const res = await pool.query(sql, params);
      return res;
    },

    async get(sql, params = []) {
      const res = await pool.query(sql, params);
      return res.rows[0] || null;
    },
  };
}

// --- Adapter SQLite (local) ---
function sqliteAdapter() {
  const initSqlJs = require('sql.js');
  const fs = require('fs');
  const path = require('path');
  const DB_PATH = path.join(__dirname, 'glicemia.db');

  let db;

  function salvar() {
    if (!db) return;
    fs.writeFileSync(DB_PATH, Buffer.from(db.export()));
  }

  return {
    async init() {
      const SQL = await initSqlJs();
      if (fs.existsSync(DB_PATH)) {
        db = new SQL.Database(fs.readFileSync(DB_PATH));
      } else {
        db = new SQL.Database();
      }
      db.run(`
        CREATE TABLE IF NOT EXISTS medicoes (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          valor INTEGER NOT NULL,
          momento TEXT NOT NULL,
          data_hora TEXT NOT NULL,
          criado_em TEXT DEFAULT (datetime('now', 'localtime'))
        )
      `);
      salvar();
    },

    async all(sql, params = []) {
      const stmt = db.prepare(sql);
      if (params.length > 0) stmt.bind(params);
      const rows = [];
      while (stmt.step()) rows.push(stmt.getAsObject());
      stmt.free();
      return rows;
    },

    async run(sql, params = []) {
      db.run(sql, params);
      salvar();
    },

    async get(sql, params = []) {
      const stmt = db.prepare(sql);
      if (params.length > 0) stmt.bind(params);
      const row = stmt.step() ? stmt.getAsObject() : null;
      stmt.free();
      return row;
    },
  };
}

async function getDb() {
  if (adapter) return adapter;
  adapter = DATABASE_URL ? pgAdapter() : sqliteAdapter();
  await adapter.init();
  return adapter;
}

module.exports = { getDb };

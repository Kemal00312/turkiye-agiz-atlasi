'use strict';

const fs = require('node:fs');
const path = require('node:path');

function loadLocalEnv() {
  const envPath = path.join(__dirname, '..', '.env');
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    let val = trimmed.slice(eqIdx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (key && process.env[key] === undefined) {
      process.env[key] = val;
    }
  }
}

let cachedDb = null;

function getDatabase() {
  if (cachedDb) return cachedDb;

  loadLocalEnv();

  const dbUrl = (process.env.DATABASE_URL || '').trim();
  if (dbUrl) {
    const { PostgresAtlasDatabase } = require('./db-pg');
    cachedDb = new PostgresAtlasDatabase(dbUrl);
    return cachedDb;
  }

  if (process.env.VERCEL === '1') {
    throw new Error(
      'Canlı ortamda (Vercel) DATABASE_URL ortam değişkeni eksik. Lütfen Vercel Project Settings -> Environment Variables kısmına Supabase DATABASE_URL değerini ekleyin.'
    );
  }

  // Local offline fallback: built-in Node.js SQLite in database/agiz_atlasi.db
  const { AtlasDatabase } = require('./db');
  cachedDb = new AtlasDatabase();
  return cachedDb;
}

module.exports = { getDatabase };

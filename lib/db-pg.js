'use strict';

const { Pool } = require('pg');
const SEED_WORDS = require('./seed-words');

function trLower(str) {
  return String(str || '').toLocaleLowerCase('tr-TR').trim();
}

function slugify(str) {
  const map = {
    ç: 'c', ğ: 'g', ı: 'i', i: 'i', ö: 'o', ş: 's', ü: 'u',
    Ç: 'c', Ğ: 'g', I: 'i', İ: 'i', Ö: 'o', Ş: 's', Ü: 'u'
  };
  return String(str || '')
    .split('')
    .map((ch) => map[ch] || ch)
    .join('')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'kelime';
}

function loadSeedWords() {
  return SEED_WORDS || [];
}

function formatTimestampTr(val) {
  if (!val) return '';
  if (typeof val === 'string') return val;
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return '';
  // Format as YYYY-MM-DD HH:MM:SS in Europe/Istanbul (UTC+3)
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Istanbul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  }).formatToParts(d);
  const get = (t) => (parts.find((p) => p.type === t) || {}).value || '00';
  return `${get('year')}-${get('month')}-${get('day')} ${get('hour')}:${get('minute')}:${get('second')}`;
}

function formatDbRow(row) {
  if (!row) return null;
  return {
    id: String(row.id),
    slug: row.slug,
    word: row.word,
    category: row.category,
    source: row.source,
    isCustom: row.source !== 'seed',
    isEdited: Boolean(row.is_edited),
    createdAt: formatTimestampTr(row.created_at),
    updatedAt: formatTimestampTr(row.updated_at),
    regions: {
      marmara: row.marmara || '',
      ege: row.ege || '',
      akdeniz: row.akdeniz || '',
      ic_anadolu: row.ic_anadolu || '',
      karadeniz: row.karadeniz || '',
      guneydogu_anadolu: row.guneydogu_anadolu || '',
      dogu_anadolu: row.dogu_anadolu || ''
    }
  };
}

class PostgresAtlasDatabase {
  constructor(connectionString) {
    if (!connectionString) {
      throw new Error('DATABASE_URL ortam değişkeni tanımlı değil.');
    }

    if (!globalThis.__atlasPgPool) {
      globalThis.__atlasPgPool = new Pool({
        connectionString,
        ssl: { rejectUnauthorized: false },
        max: 3,
        idleTimeoutMillis: 15000,
        connectionTimeoutMillis: 12000
      });
    }

    this.pool = globalThis.__atlasPgPool;
    this.readyPromise = null;
  }

  async ensureReady() {
    if (!this.readyPromise) {
      this.readyPromise = this._initAndSeed().catch((err) => {
        this.readyPromise = null;
        throw err;
      });
    }
    return this.readyPromise;
  }

  async _initAndSeed() {
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS words (
        id SERIAL PRIMARY KEY,
        slug TEXT UNIQUE NOT NULL,
        word TEXT NOT NULL,
        normalized_word TEXT NOT NULL,
        category TEXT NOT NULL DEFAULT 'anlam',
        marmara TEXT NOT NULL DEFAULT '',
        ege TEXT NOT NULL DEFAULT '',
        akdeniz TEXT NOT NULL DEFAULT '',
        ic_anadolu TEXT NOT NULL DEFAULT '',
        karadeniz TEXT NOT NULL DEFAULT '',
        guneydogu_anadolu TEXT NOT NULL DEFAULT '',
        dogu_anadolu TEXT NOT NULL DEFAULT '',
        source TEXT NOT NULL DEFAULT 'seed',
        is_edited BOOLEAN NOT NULL DEFAULT FALSE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
      CREATE INDEX IF NOT EXISTS idx_words_normalized ON words(normalized_word);
      CREATE INDEX IF NOT EXISTS idx_words_source_id ON words(source, id DESC);
    `);

    const countRes = await this.pool.query('SELECT COUNT(*)::int AS cnt FROM words');
    if (countRes.rows[0].cnt > 0) return;

    const seeds = loadSeedWords();
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      for (const item of seeds) {
        await client.query(
          `INSERT INTO words (
            slug, word, normalized_word, category,
            marmara, ege, akdeniz, ic_anadolu, karadeniz, guneydogu_anadolu, dogu_anadolu,
            source, is_edited
          ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,'seed',FALSE)
          ON CONFLICT (slug) DO NOTHING`,
          [
            item.id || slugify(item.word),
            item.word,
            trLower(item.word),
            item.category || 'anlam',
            item.regions.marmara || '',
            item.regions.ege || '',
            item.regions.akdeniz || '',
            item.regions.ic_anadolu || '',
            item.regions.karadeniz || '',
            item.regions.guneydogu_anadolu || '',
            item.regions.dogu_anadolu || ''
          ]
        );
      }
      await client.query('COMMIT');
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  async generateUniqueSlug(client, baseWord) {
    const base = slugify(baseWord);
    const check = await client.query('SELECT 1 FROM words WHERE slug = $1', [base]);
    if (check.rowCount === 0) return base;
    let suffix = 2;
    while (true) {
      const candidate = `${base}-${suffix}`;
      const r = await client.query('SELECT 1 FROM words WHERE slug = $1', [candidate]);
      if (r.rowCount === 0) return candidate;
      suffix++;
    }
  }

  async getAllWords() {
    await this.ensureReady();
    const res = await this.pool.query(`
      SELECT * FROM words
      ORDER BY
        CASE WHEN source = 'seed' THEN 1 ELSE 0 END ASC,
        CASE WHEN source = 'seed' THEN id ELSE -id END ASC
    `);
    return res.rows.map(formatDbRow);
  }

  async getRecentAddedWords(limit = 10) {
    await this.ensureReady();
    const res = await this.pool.query(
      `SELECT * FROM words
       WHERE source != 'seed'
       ORDER BY id DESC
       LIMIT $1`,
      [limit]
    );
    return res.rows.map(formatDbRow);
  }

  async getStats() {
    await this.ensureReady();
    const res = await this.pool.query(`
      SELECT
        COUNT(*)::int AS total,
        COUNT(*) FILTER (WHERE source = 'seed')::int AS "seedCount",
        COUNT(*) FILTER (WHERE source != 'seed')::int AS "addedCount"
      FROM words
    `);
    const row = res.rows[0] || {};
    return {
      total: Number(row.total || 0),
      seedCount: Number(row.seedCount || 0),
      addedCount: Number(row.addedCount || 0),
      dbFile: 'Supabase PostgreSQL (Bulut)'
    };
  }

  async getWordById(id) {
    await this.ensureReady();
    const res = await this.pool.query('SELECT * FROM words WHERE id = $1', [Number(id)]);
    return formatDbRow(res.rows[0]);
  }

  async createWord({ word, category = 'anlam', regions = {}, source = 'manual' }) {
    await this.ensureReady();
    const cleanWord = String(word || '').trim();
    if (!cleanWord) throw new Error('Kelime adı boş olamaz.');
    const cleanCategory = category === 'soylenis' ? 'soylenis' : 'anlam';

    const client = await this.pool.connect();
    try {
      const slug = await this.generateUniqueSlug(client, cleanWord);
      const res = await client.query(
        `INSERT INTO words (
          slug, word, normalized_word, category,
          marmara, ege, akdeniz, ic_anadolu, karadeniz, guneydogu_anadolu, dogu_anadolu,
          source, is_edited, created_at, updated_at
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,FALSE,NOW(),NOW())
        RETURNING *`,
        [
          slug,
          cleanWord,
          trLower(cleanWord),
          cleanCategory,
          String(regions.marmara || '').trim(),
          String(regions.ege || '').trim(),
          String(regions.akdeniz || '').trim(),
          String(regions.ic_anadolu || '').trim(),
          String(regions.karadeniz || '').trim(),
          String(regions.guneydogu_anadolu || '').trim(),
          String(regions.dogu_anadolu || '').trim(),
          source
        ]
      );
      return formatDbRow(res.rows[0]);
    } finally {
      client.release();
    }
  }

  async updateWord(id, { word, category, regions = {} }) {
    await this.ensureReady();
    const existing = await this.getWordById(id);
    if (!existing) throw new Error('Güncellenecek kelime bulunamadı.');

    const cleanWord = String(word || existing.word).trim();
    const cleanCategory = category === 'soylenis' ? 'soylenis' : 'anlam';

    const res = await this.pool.query(
      `UPDATE words
       SET
         word = $1,
         normalized_word = $2,
         category = $3,
         marmara = $4,
         ege = $5,
         akdeniz = $6,
         ic_anadolu = $7,
         karadeniz = $8,
         guneydogu_anadolu = $9,
         dogu_anadolu = $10,
         is_edited = TRUE,
         updated_at = NOW()
       WHERE id = $11
       RETURNING *`,
      [
        cleanWord,
        trLower(cleanWord),
        cleanCategory,
        String(regions.marmara ?? existing.regions.marmara).trim(),
        String(regions.ege ?? existing.regions.ege).trim(),
        String(regions.akdeniz ?? existing.regions.akdeniz).trim(),
        String(regions.ic_anadolu ?? existing.regions.ic_anadolu).trim(),
        String(regions.karadeniz ?? existing.regions.karadeniz).trim(),
        String(regions.guneydogu_anadolu ?? existing.regions.guneydogu_anadolu).trim(),
        String(regions.dogu_anadolu ?? existing.regions.dogu_anadolu).trim(),
        Number(id)
      ]
    );
    return formatDbRow(res.rows[0]);
  }

  async deleteWord(id) {
    await this.ensureReady();
    const res = await this.pool.query('DELETE FROM words WHERE id = $1 RETURNING *', [Number(id)]);
    if (res.rowCount === 0) throw new Error('Silinecek kelime bulunamadı.');
    return formatDbRow(res.rows[0]);
  }

  async previewExcelRows(parsedRows) {
    await this.ensureReady();
    const res = await this.pool.query('SELECT normalized_word FROM words');
    const existingSet = new Set(res.rows.map((r) => r.normalized_word));
    const seenInFile = new Set();

    let newCount = 0;
    let duplicateCount = 0;

    const items = parsedRows.map((item) => {
      const norm = trLower(item.word);
      const isDuplicate = existingSet.has(norm) || seenInFile.has(norm);
      seenInFile.add(norm);
      if (isDuplicate) duplicateCount++;
      else newCount++;

      const regionCount = Object.values(item.regions).filter((v) => v && v.trim()).length;
      return {
        rowNumber: item.rowNumber,
        word: item.word,
        category: item.category,
        regionCount,
        isDuplicate,
        regions: item.regions
      };
    });

    return { totalRows: items.length, newCount, duplicateCount, items };
  }

  async bulkImportExcelRows(parsedRows, duplicateMode = 'skip') {
    await this.ensureReady();
    let inserted = 0;
    let updated = 0;
    let skipped = 0;
    const insertedWords = [];

    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      for (const item of parsedRows) {
        const norm = trLower(item.word);
        const existingRes = await client.query('SELECT * FROM words WHERE normalized_word = $1 LIMIT 1', [norm]);
        if (existingRes.rowCount > 0) {
          if (duplicateMode === 'update') {
            const existing = existingRes.rows[0];
            await client.query(
              `UPDATE words
               SET word=$1, normalized_word=$2, category=$3,
                   marmara=$4, ege=$5, akdeniz=$6, ic_anadolu=$7,
                   karadeniz=$8, guneydogu_anadolu=$9, dogu_anadolu=$10,
                   is_edited=TRUE, updated_at=NOW()
               WHERE id=$11`,
              [
                item.word,
                norm,
                item.category,
                item.regions.marmara || '',
                item.regions.ege || '',
                item.regions.akdeniz || '',
                item.regions.ic_anadolu || '',
                item.regions.karadeniz || '',
                item.regions.guneydogu_anadolu || '',
                item.regions.dogu_anadolu || '',
                existing.id
              ]
            );
            updated++;
          } else {
            skipped++;
          }
        } else {
          const slug = await this.generateUniqueSlug(client, item.word);
          const insRes = await client.query(
            `INSERT INTO words (
              slug, word, normalized_word, category,
              marmara, ege, akdeniz, ic_anadolu, karadeniz, guneydogu_anadolu, dogu_anadolu,
              source, is_edited, created_at, updated_at
            ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,'excel',FALSE,NOW(),NOW())
            RETURNING *`,
            [
              slug,
              item.word,
              norm,
              item.category,
              item.regions.marmara || '',
              item.regions.ege || '',
              item.regions.akdeniz || '',
              item.regions.ic_anadolu || '',
              item.regions.karadeniz || '',
              item.regions.guneydogu_anadolu || '',
              item.regions.dogu_anadolu || ''
            ]
          );
          inserted++;
          insertedWords.push(formatDbRow(insRes.rows[0]));
        }
      }
      await client.query('COMMIT');
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }

    return { totalRows: parsedRows.length, inserted, updated, skipped, insertedWords };
  }
}

module.exports = { PostgresAtlasDatabase };

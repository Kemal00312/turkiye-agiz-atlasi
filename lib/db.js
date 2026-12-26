'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const SEED_WORDS = require('./seed-words');

const DB_DIR = path.join(__dirname, '..', 'database');
const DB_PATH = path.join(DB_DIR, 'agiz_atlasi.db');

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

function formatDbRow(row) {
  if (!row) return null;
  return {
    id: String(row.id),
    slug: row.slug,
    word: row.word,
    category: row.category,
    source: row.source, // 'seed' | 'manual' | 'excel'
    isCustom: row.source !== 'seed',
    isEdited: Boolean(row.is_edited),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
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

class AtlasDatabase {
  constructor(dbPath = DB_PATH) {
    this.dbPath = dbPath;
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
    this.db = new DatabaseSync(dbPath);
    this.initSchema();
    this.seedIfEmpty();
  }

  initSchema() {
    this.db.exec(`
      PRAGMA journal_mode = WAL;
      CREATE TABLE IF NOT EXISTS words (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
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
        is_edited INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
      );
      CREATE INDEX IF NOT EXISTS idx_words_normalized ON words(normalized_word);
      CREATE INDEX IF NOT EXISTS idx_words_source_created ON words(source, id DESC);
    `);
  }

  seedIfEmpty() {
    const row = this.db.prepare('SELECT COUNT(*) AS cnt FROM words').get();
    if (row && row.cnt > 0) return;

    const seeds = loadSeedWords();
    const insertStmt = this.db.prepare(`
      INSERT INTO words (
        slug, word, normalized_word, category,
        marmara, ege, akdeniz, ic_anadolu, karadeniz, guneydogu_anadolu, dogu_anadolu,
        source, is_edited
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'seed', 0)
    `);

    this.db.exec('BEGIN');
    try {
      for (const item of seeds) {
        insertStmt.run(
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
        );
      }
      this.db.exec('COMMIT');
    } catch (err) {
      this.db.exec('ROLLBACK');
      throw err;
    }
  }

  generateUniqueSlug(baseWord) {
    const base = slugify(baseWord);
    const exists = this.db.prepare('SELECT 1 FROM words WHERE slug = ?');
    if (!exists.get(base)) return base;
    let suffix = 2;
    while (exists.get(`${base}-${suffix}`)) {
      suffix++;
    }
    return `${base}-${suffix}`;
  }

  getAllWords() {
    // Newly added words first (newest first), followed by original 68 seed words in project order
    const rows = this.db.prepare(`
      SELECT * FROM words
      ORDER BY
        CASE WHEN source = 'seed' THEN 1 ELSE 0 END ASC,
        CASE WHEN source = 'seed' THEN id ELSE -id END ASC
    `).all();
    return rows.map(formatDbRow);
  }

  getRecentAddedWords(limit = 10) {
    const rows = this.db.prepare(`
      SELECT * FROM words
      WHERE source != 'seed'
      ORDER BY id DESC
      LIMIT ?
    `).all(limit);
    return rows.map(formatDbRow);
  }

  getStats() {
    const row = this.db.prepare(`
      SELECT
        COUNT(*) AS total,
        SUM(CASE WHEN source = 'seed' THEN 1 ELSE 0 END) AS seedCount,
        SUM(CASE WHEN source != 'seed' THEN 1 ELSE 0 END) AS addedCount
      FROM words
    `).get();
    return {
      total: Number(row.total || 0),
      seedCount: Number(row.seedCount || 0),
      addedCount: Number(row.addedCount || 0),
      dbFile: path.relative(path.join(__dirname, '..'), this.dbPath).replace(/\\/g, '/')
    };
  }

  getWordById(id) {
    const row = this.db.prepare('SELECT * FROM words WHERE id = ?').get(Number(id));
    return formatDbRow(row);
  }

  findByNormalizedWord(word) {
    const row = this.db.prepare('SELECT * FROM words WHERE normalized_word = ?').get(trLower(word));
    return formatDbRow(row);
  }

  createWord({ word, category = 'anlam', regions = {}, source = 'manual' }) {
    const cleanWord = String(word || '').trim();
    if (!cleanWord) {
      throw new Error('Kelime adı boş olamaz.');
    }
    const cleanCategory = category === 'soylenis' ? 'soylenis' : 'anlam';
    const slug = this.generateUniqueSlug(cleanWord);

    const stmt = this.db.prepare(`
      INSERT INTO words (
        slug, word, normalized_word, category,
        marmara, ege, akdeniz, ic_anadolu, karadeniz, guneydogu_anadolu, dogu_anadolu,
        source, is_edited, created_at, updated_at
      ) VALUES (
        ?, ?, ?, ?,
        ?, ?, ?, ?, ?, ?, ?,
        ?, 0, datetime('now', 'localtime'), datetime('now', 'localtime')
      )
    `);

    const info = stmt.run(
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
    );

    return this.getWordById(info.lastInsertRowid);
  }

  updateWord(id, { word, category, regions = {} }) {
    const existing = this.getWordById(id);
    if (!existing) {
      throw new Error('Güncellenecek kelime bulunamadı.');
    }
    const cleanWord = String(word || existing.word).trim();
    const cleanCategory = category === 'soylenis' ? 'soylenis' : 'anlam';

    this.db.prepare(`
      UPDATE words
      SET
        word = ?,
        normalized_word = ?,
        category = ?,
        marmara = ?,
        ege = ?,
        akdeniz = ?,
        ic_anadolu = ?,
        karadeniz = ?,
        guneydogu_anadolu = ?,
        dogu_anadolu = ?,
        is_edited = 1,
        updated_at = datetime('now', 'localtime')
      WHERE id = ?
    `).run(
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
    );

    return this.getWordById(id);
  }

  deleteWord(id) {
    const existing = this.getWordById(id);
    if (!existing) {
      throw new Error('Silinecek kelime bulunamadı.');
    }
    this.db.prepare('DELETE FROM words WHERE id = ?').run(Number(id));
    return existing;
  }

  previewExcelRows(parsedRows) {
    const existingSet = new Set(
      this.db.prepare('SELECT normalized_word FROM words').all().map((r) => r.normalized_word)
    );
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

    return {
      totalRows: items.length,
      newCount,
      duplicateCount,
      items
    };
  }

  bulkImportExcelRows(parsedRows, duplicateMode = 'skip') {
    let inserted = 0;
    let updated = 0;
    let skipped = 0;
    const insertedWords = [];

    this.db.exec('BEGIN');
    try {
      for (const item of parsedRows) {
        const existing = this.findByNormalizedWord(item.word);
        if (existing) {
          if (duplicateMode === 'update') {
            this.updateWord(existing.id, {
              word: item.word,
              category: item.category,
              regions: item.regions
            });
            updated++;
          } else {
            skipped++;
          }
        } else {
          const created = this.createWord({
            word: item.word,
            category: item.category,
            regions: item.regions,
            source: 'excel'
          });
          inserted++;
          insertedWords.push(created);
        }
      }
      this.db.exec('COMMIT');
    } catch (err) {
      this.db.exec('ROLLBACK');
      throw err;
    }

    return {
      totalRows: parsedRows.length,
      inserted,
      updated,
      skipped,
      insertedWords
    };
  }
}

module.exports = {
  AtlasDatabase,
  DB_PATH
};

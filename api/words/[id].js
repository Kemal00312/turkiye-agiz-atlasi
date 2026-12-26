'use strict';

const { getDatabase } = require('../../lib/db-factory');
const { sendJson, readJsonBody } = require('../../lib/http-helpers');

module.exports = async function handler(req, res) {
  const method = (req.method || 'GET').toUpperCase();
  const id = Number(req.query && req.query.id);

  if (!Number.isInteger(id) || id <= 0) {
    return sendJson(res, 400, { error: 'Geçersiz kelime kimliği.' });
  }

  try {
    const db = getDatabase();

    if (method === 'PUT') {
      const body = await readJsonBody(req);
      const updated = await db.updateWord(id, {
        word: body.word,
        category: body.category,
        regions: body.regions || {}
      });
      const [words, recentWords, stats] = await Promise.all([
        db.getAllWords(),
        db.getRecentAddedWords(10),
        db.getStats()
      ]);
      return sendJson(res, 200, { word: updated, words, recentWords, stats });
    }

    if (method === 'DELETE') {
      const deleted = await db.deleteWord(id);
      const [words, recentWords, stats] = await Promise.all([
        db.getAllWords(),
        db.getRecentAddedWords(10),
        db.getStats()
      ]);
      return sendJson(res, 200, { deleted, words, recentWords, stats });
    }

    return sendJson(res, 405, { error: 'Desteklenmeyen HTTP metodu.' });
  } catch (err) {
    return sendJson(res, 400, { error: err.message || 'İşlem başarısız.' });
  }
};

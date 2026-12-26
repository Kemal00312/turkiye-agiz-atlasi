'use strict';

const { getDatabase } = require('../lib/db-factory');
const { sendJson, readJsonBody } = require('../lib/http-helpers');

module.exports = async function handler(req, res) {
  const method = (req.method || 'GET').toUpperCase();

  try {
    const db = getDatabase();

    if (method === 'GET') {
      const [words, recentWords, stats] = await Promise.all([
        db.getAllWords(),
        db.getRecentAddedWords(10),
        db.getStats()
      ]);
      return sendJson(res, 200, { words, recentWords, stats });
    }

    if (method === 'POST') {
      const body = await readJsonBody(req);
      const created = await db.createWord({
        word: body.word,
        category: body.category,
        regions: body.regions || {},
        source: 'manual'
      });
      const [words, recentWords, stats] = await Promise.all([
        db.getAllWords(),
        db.getRecentAddedWords(10),
        db.getStats()
      ]);
      return sendJson(res, 201, { word: created, words, recentWords, stats });
    }

    return sendJson(res, 405, { error: 'Desteklenmeyen HTTP metodu.' });
  } catch (err) {
    return sendJson(res, 500, { error: err.message || 'Sunucu hatası.' });
  }
};

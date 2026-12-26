'use strict';

const { getDatabase } = require('../../lib/db-factory');
const { parseExcelWords } = require('../../lib/xlsx-parser');
const { sendJson, readRawBody } = require('../../lib/http-helpers');

module.exports = async function handler(req, res) {
  if ((req.method || '').toUpperCase() !== 'POST') {
    return sendJson(res, 405, { error: 'Sadece POST isteği desteklenir.' });
  }

  try {
    const db = getDatabase();
    const defaultCategory = (req.query && req.query.category) || 'auto';
    const duplicateMode = (req.query && req.query.duplicateMode) || 'skip';
    const rawBuf = await readRawBody(req);
    if (!rawBuf.length) {
      return sendJson(res, 400, { error: 'Excel dosyası boş.' });
    }
    const parsedRows = parseExcelWords(rawBuf, defaultCategory);
    const result = await db.bulkImportExcelRows(parsedRows, duplicateMode);
    const [words, recentWords, stats] = await Promise.all([
      db.getAllWords(),
      db.getRecentAddedWords(10),
      db.getStats()
    ]);
    return sendJson(res, 200, { ...result, words, recentWords, stats });
  } catch (err) {
    return sendJson(res, 400, { error: err.message || 'Excel toplu aktarım başarısız.' });
  }
};

module.exports.config = {
  api: {
    bodyParser: false
  }
};

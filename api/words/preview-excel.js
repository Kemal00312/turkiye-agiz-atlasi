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
    const rawBuf = await readRawBody(req);
    if (!rawBuf.length) {
      return sendJson(res, 400, { error: 'Excel dosyası boş.' });
    }
    const parsedRows = parseExcelWords(rawBuf, defaultCategory);
    const preview = await db.previewExcelRows(parsedRows);
    return sendJson(res, 200, preview);
  } catch (err) {
    return sendJson(res, 400, { error: err.message || 'Excel dosyası okunamadı.' });
  }
};

module.exports.config = {
  api: {
    bodyParser: false
  }
};

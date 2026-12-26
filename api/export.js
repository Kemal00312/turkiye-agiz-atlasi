'use strict';

const { getDatabase } = require('../lib/db-factory');
const { buildXlsxFromRows } = require('../lib/xlsx-parser');
const { sendJson } = require('../lib/http-helpers');

module.exports = async function handler(req, res) {
  try {
    const db = getDatabase();
    const allWords = await db.getAllWords();
    const rows = [
      ['KELİMELER', 'MARMARA', 'EGE', 'AKDENİZ', 'İÇ ANADOLU', 'KARADENİZ', 'GÜNEYDOĞU ANADOLU', 'DOĞU ANADOLU']
    ];
    allWords.forEach((w) => {
      rows.push([
        w.word,
        w.regions.marmara,
        w.regions.ege,
        w.regions.akdeniz,
        w.regions.ic_anadolu,
        w.regions.karadeniz,
        w.regions.guneydogu_anadolu,
        w.regions.dogu_anadolu
      ]);
    });
    const xlsxBuf = buildXlsxFromRows(rows);
    res.writeHead(200, {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': 'attachment; filename="Turkiye_Agiz_Atlasi_Veritabani.xlsx"',
      'Content-Length': xlsxBuf.length
    });
    res.end(xlsxBuf);
  } catch (err) {
    return sendJson(res, 500, { error: err.message || 'Excel dışa aktarma başarısız.' });
  }
};

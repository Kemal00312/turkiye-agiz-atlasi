'use strict';

const { buildTemplateXlsx } = require('../lib/xlsx-parser');

module.exports = async function handler(req, res) {
  const xlsxBuf = buildTemplateXlsx();
  res.writeHead(200, {
    'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'Content-Disposition': 'attachment; filename="Turkiye_Agiz_Atlasi_Sablon.xlsx"',
    'Content-Length': xlsxBuf.length
  });
  res.end(xlsxBuf);
};

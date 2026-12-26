'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { URL } = require('node:url');

const { getDatabase } = require('./lib/db-factory');
const { parseExcelWords, buildXlsxFromRows, buildTemplateXlsx } = require('./lib/xlsx-parser');
const { sendJson, readRawBody, readJsonBody } = require('./lib/http-helpers');

const PORT = Number(process.env.PORT || 3000);

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
};

function resolvePublicFile(reqPath) {
  let relPath = '/';
  try {
    relPath = decodeURIComponent(reqPath || '/');
  } catch {
    relPath = '/';
  }
  if (relPath === '/' || relPath === '') relPath = '/index.html';

  const safeRel = path.normalize(relPath).replace(/^(\.\.[/\\])+/, '').replace(/^[/\\]+/, '');
  const candidateDirs = [
    path.join(__dirname, 'public'),
    path.join(process.cwd(), 'public')
  ];

  for (const dir of candidateDirs) {
    const full = path.join(dir, safeRel);
    if (full.startsWith(dir) && fs.existsSync(full) && fs.statSync(full).isFile()) {
      return full;
    }
  }
  return null;
}

function serveStaticFile(reqPath, res) {
  const fullPath = resolvePublicFile(reqPath);
  if (!fullPath) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Dosya bulunamadı');
    return;
  }

  const ext = path.extname(fullPath).toLowerCase();
  const mime = MIME_TYPES[ext] || 'application/octet-stream';
  res.writeHead(200, {
    'Content-Type': mime,
    'Cache-Control': 'no-cache'
  });
  fs.createReadStream(fullPath).pipe(res);
}

async function handleApi(req, res, parsedUrl) {
  const pathname = parsedUrl.pathname;
  const method = (req.method || 'GET').toUpperCase();

  try {
    if (method === 'GET' && (pathname === '/api/template.xlsx' || pathname === '/api/template')) {
      const xlsxBuf = buildTemplateXlsx();
      res.writeHead(200, {
        'Content-Type': MIME_TYPES['.xlsx'],
        'Content-Disposition': 'attachment; filename="Turkiye_Agiz_Atlasi_Sablon.xlsx"',
        'Content-Length': xlsxBuf.length
      });
      res.end(xlsxBuf);
      return;
    }

    const db = getDatabase();

    if (method === 'GET' && pathname === '/api/words') {
      const [words, recentWords, stats] = await Promise.all([
        db.getAllWords(),
        db.getRecentAddedWords(10),
        db.getStats()
      ]);
      return sendJson(res, 200, { words, recentWords, stats });
    }

    if (method === 'POST' && pathname === '/api/words') {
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

    if (method === 'POST' && pathname === '/api/words/preview-excel') {
      const defaultCategory = parsedUrl.searchParams.get('category') || 'auto';
      const rawBuf = await readRawBody(req);
      if (!rawBuf.length) return sendJson(res, 400, { error: 'Excel dosyası boş.' });
      const parsedRows = parseExcelWords(rawBuf, defaultCategory);
      const preview = await db.previewExcelRows(parsedRows);
      return sendJson(res, 200, preview);
    }

    if (method === 'POST' && pathname === '/api/words/import-excel') {
      const defaultCategory = parsedUrl.searchParams.get('category') || 'auto';
      const duplicateMode = parsedUrl.searchParams.get('duplicateMode') || 'skip';
      const rawBuf = await readRawBody(req);
      if (!rawBuf.length) return sendJson(res, 400, { error: 'Excel dosyası boş.' });
      const parsedRows = parseExcelWords(rawBuf, defaultCategory);
      const result = await db.bulkImportExcelRows(parsedRows, duplicateMode);
      const [words, recentWords, stats] = await Promise.all([
        db.getAllWords(),
        db.getRecentAddedWords(10),
        db.getStats()
      ]);
      return sendJson(res, 200, { ...result, words, recentWords, stats });
    }

    if (method === 'GET' && (pathname === '/api/export.xlsx' || pathname === '/api/export')) {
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
        'Content-Type': MIME_TYPES['.xlsx'],
        'Content-Disposition': 'attachment; filename="Turkiye_Agiz_Atlasi_Veritabani.xlsx"',
        'Content-Length': xlsxBuf.length
      });
      res.end(xlsxBuf);
      return;
    }

    const wordIdMatch = /^\/api\/words\/(\d+)$/.exec(pathname);
    if (wordIdMatch) {
      const id = Number(wordIdMatch[1]);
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
    }

    return sendJson(res, 404, { error: 'API uç noktası bulunamadı.' });
  } catch (err) {
    return sendJson(res, 500, { error: err.message || 'İşlem sırasında bir hata oluştu.' });
  }
}

function requestHandler(req, res) {
  const parsedUrl = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);

  if (parsedUrl.pathname.startsWith('/api/')) {
    handleApi(req, res, parsedUrl);
    return;
  }

  serveStaticFile(parsedUrl.pathname, res);
}

const server = http.createServer(requestHandler);

server.listen(PORT, async () => {
  if (process.env.VERCEL) return;
  try {
    const db = getDatabase();
    const stats = await db.getStats();
    console.log('');
    console.log('==============================================================');
    console.log('  Türkiye Ağız Atlası — TÜBİTAK Araştırma Projesi Sunucusu');
    console.log('==============================================================');
    console.log(`  Uygulama Adresi : http://localhost:${PORT}`);
    console.log(`  Veritabanı      : ${stats.dbFile} (${stats.total} kelime kayıtlı)`);
    console.log('  Kapatmak için   : Ctrl + C');
    console.log('==============================================================');
    console.log('');
  } catch (err) {
    console.error('Veritabanı başlatma hatası:', err.message);
  }
});

module.exports = requestHandler;

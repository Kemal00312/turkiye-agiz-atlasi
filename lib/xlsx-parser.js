'use strict';

const zlib = require('node:zlib');

// =========================================================================
// MINIMAL, ROBUST PURE-NODE .XLSX PARSER & GENERATOR (ZERO DEPENDENCIES)
// =========================================================================

function decodeXmlEntities(str) {
  if (!str) return '';
  return str
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(parseInt(dec, 10)))
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
}

function escapeXml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function unzipEntries(buffer) {
  const buf = Buffer.isBuffer(buffer) ? buffer : Buffer.from(buffer);
  // Locate End of Central Directory (PK\x05\x06)
  let eocdOffset = -1;
  const minOffset = Math.max(0, buf.length - 65557);
  for (let i = buf.length - 22; i >= minOffset; i--) {
    if (
      buf[i] === 0x50 &&
      buf[i + 1] === 0x4b &&
      buf[i + 2] === 0x05 &&
      buf[i + 3] === 0x06
    ) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset === -1) {
    throw new Error('Geçersiz .xlsx dosyası (ZIP arşivi bulunamadı).');
  }

  const cdEntries = buf.readUInt16LE(eocdOffset + 10);
  const cdOffset = buf.readUInt32LE(eocdOffset + 16);

  const files = new Map();
  let ptr = cdOffset;

  for (let i = 0; i < cdEntries; i++) {
    if (buf.readUInt32LE(ptr) !== 0x02014b50) {
      throw new Error('ZIP merkez dizini bozuk.');
    }
    const method = buf.readUInt16LE(ptr + 10);
    const compSize = buf.readUInt32LE(ptr + 20);
    const nameLen = buf.readUInt16LE(ptr + 28);
    const extraLen = buf.readUInt16LE(ptr + 30);
    const commentLen = buf.readUInt16LE(ptr + 32);
    const localHeaderOffset = buf.readUInt32LE(ptr + 42);

    const fileName = buf.toString('utf8', ptr + 46, ptr + 46 + nameLen).replace(/\\/g, '/');
    ptr += 46 + nameLen + extraLen + commentLen;

    // Read local file header to find actual data start
    if (buf.readUInt32LE(localHeaderOffset) !== 0x04034b50) continue;
    const localNameLen = buf.readUInt16LE(localHeaderOffset + 26);
    const localExtraLen = buf.readUInt16LE(localHeaderOffset + 28);
    const dataStart = localHeaderOffset + 30 + localNameLen + localExtraLen;
    const compressed = buf.subarray(dataStart, dataStart + compSize);

    let content;
    if (method === 0) {
      content = compressed;
    } else if (method === 8) {
      content = zlib.inflateRawSync(compressed);
    } else {
      continue;
    }
    files.set(fileName, content);
  }

  return files;
}

function colRefToIndex(ref) {
  const match = /^([A-Z]+)/i.exec(ref || '');
  if (!match) return -1;
  const letters = match[1].toUpperCase();
  let col = 0;
  for (let i = 0; i < letters.length; i++) {
    col = col * 26 + (letters.charCodeAt(i) - 64);
  }
  return col - 1;
}

function indexToColLetters(idx) {
  let n = idx + 1;
  let s = '';
  while (n > 0) {
    const rem = (n - 1) % 26;
    s = String.fromCharCode(65 + rem) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
}

function parseSharedStrings(xml) {
  const strings = [];
  if (!xml) return strings;
  const siRegex = /<si\b[^>]*>([\s\S]*?)<\/si>/g;
  let siMatch;
  while ((siMatch = siRegex.exec(xml)) !== null) {
    const inner = siMatch[1];
    // Strip phonetic runs (<rPh>...</rPh>) if present
    const cleaned = inner.replace(/<rPh\b[^>]*>[\s\S]*?<\/rPh>/g, '');
    const tRegex = /<t\b[^>]*>([\s\S]*?)<\/t>/g;
    let tMatch;
    let combined = '';
    while ((tMatch = tRegex.exec(cleaned)) !== null) {
      combined += decodeXmlEntities(tMatch[1]);
    }
    strings.push(combined);
  }
  return strings;
}

function resolveFirstSheetPath(files) {
  if (files.has('xl/workbook.xml') && files.has('xl/_rels/workbook.xml.rels')) {
    const wbXml = files.get('xl/workbook.xml').toString('utf8');
    const relsXml = files.get('xl/_rels/workbook.xml.rels').toString('utf8');
    const sheetMatch = /<sheet\b[^>]*r:id="([^"]+)"/i.exec(wbXml);
    if (sheetMatch) {
      const rId = sheetMatch[1];
      const relRegex = new RegExp(`<Relationship\\b[^>]*Id="${rId}"[^>]*Target="([^"]+)"`, 'i');
      const relRegexAlt = new RegExp(`<Relationship\\b[^>]*Target="([^"]+)"[^>]*Id="${rId}"`, 'i');
      const relMatch = relRegex.exec(relsXml) || relRegexAlt.exec(relsXml);
      if (relMatch) {
        let target = relMatch[1].replace(/^\/+/, '');
        if (!target.startsWith('xl/')) target = 'xl/' + target;
        if (files.has(target)) return target;
      }
    }
  }
  if (files.has('xl/worksheets/sheet1.xml')) return 'xl/worksheets/sheet1.xml';
  for (const key of files.keys()) {
    if (key.startsWith('xl/worksheets/sheet') && key.endsWith('.xml')) return key;
  }
  throw new Error('Excel dosyasında çalışma sayfası bulunamadı.');
}

function parseWorksheetRows(sheetXml, sharedStrings) {
  const rows = [];
  const rowRegex = /<row\b[^>]*>([\s\S]*?)<\/row>/g;
  let rowMatch;

  while ((rowMatch = rowRegex.exec(sheetXml)) !== null) {
    const rowInner = rowMatch[1];
    const cells = [];
    const cellRegex = /<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g;
    let cellMatch;
    let sequentialIdx = 0;

    while ((cellMatch = cellRegex.exec(rowInner)) !== null) {
      const attrs = cellMatch[1] || '';
      const body = cellMatch[2] || '';

      const rAttr = /\br="([^"]+)"/.exec(attrs);
      const tAttr = /\bt="([^"]+)"/.exec(attrs);
      const colIdx = rAttr ? colRefToIndex(rAttr[1]) : sequentialIdx;
      sequentialIdx = colIdx + 1;

      const cellType = tAttr ? tAttr[1] : '';
      let value = '';

      if (cellType === 's') {
        const vMatch = /<v[^>]*>([\s\S]*?)<\/v>/.exec(body);
        if (vMatch) {
          const idx = parseInt(vMatch[1].trim(), 10);
          value = sharedStrings[idx] !== undefined ? sharedStrings[idx] : '';
        }
      } else if (cellType === 'inlineStr') {
        const tRegex = /<t\b[^>]*>([\s\S]*?)<\/t>/g;
        let tm;
        while ((tm = tRegex.exec(body)) !== null) {
          value += decodeXmlEntities(tm[1]);
        }
      } else {
        const vMatch = /<v[^>]*>([\s\S]*?)<\/v>/.exec(body);
        if (vMatch) {
          value = decodeXmlEntities(vMatch[1]);
        }
      }

      if (colIdx >= 0) {
        cells[colIdx] = value;
      }
    }

    if (cells.some((c) => String(c || '').trim() !== '')) {
      rows.push(cells);
    }
  }

  return rows;
}

function trUpper(str) {
  return String(str || '').toLocaleUpperCase('tr-TR');
}

function trLower(str) {
  return String(str || '').toLocaleLowerCase('tr-TR');
}

function normalizeHeader(h) {
  return trUpper(String(h || ''))
    .replace(/\s+/g, ' ')
    .replace(/[^A-ZÇĞİÖŞÜ0-9 ]/g, '')
    .trim();
}

function cleanCellText(text) {
  if (!text) return '';
  let s = String(text)
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .trim();

  // If multiple lines exist, check if each line looks like a separate short word
  if (s.includes('\n')) {
    const lines = s.split('\n').map((l) => l.trim()).filter(Boolean);
    const allShortSingleWords =
      lines.length >= 2 &&
      lines.every((l) => l.split(/\s+/).length === 1 && !/[.,;:]/.test(l));
    s = allShortSingleWords ? lines.join(', ') : lines.join(' ');
  }

  s = s
    .replace(/\s+/g, ' ')
    .replace(/,\s*,+/g, ',')
    .replace(/,([^\s])/g, ', $1')
    .replace(/,\s*$/, '')
    .trim();

  if (s.length > 0) {
    s = trUpper(s.charAt(0)) + s.slice(1);
  }
  return s;
}

function formatWordTitle(raw) {
  const cleaned = String(raw || '')
    .replace(/\r?\n/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return '';

  // If the entire string is ALL CAPS (as in TÜBİTAK.xlsx), convert to crisp Turkish Title Case
  const isAllUpper = cleaned === trUpper(cleaned) && cleaned !== trLower(cleaned);
  if (!isAllUpper) return cleaned;

  const lowerWords = new Set(['ya', 'da', 've', 'ile', 'veya']);
  return cleaned
    .split(' ')
    .map((token, idx) => {
      if (!token) return '';
      if (token.startsWith('(') && token.length > 1) {
        const inner = token.slice(1);
        return '(' + trUpper(inner.charAt(0)) + trLower(inner.slice(1));
      }
      const lower = trLower(token);
      if (idx > 0 && lowerWords.has(lower)) return lower;
      return trUpper(lower.charAt(0)) + lower.slice(1);
    })
    .join(' ');
}

function detectCategory(wordTitle, regions) {
  const vals = Object.values(regions).filter((v) => v && v.trim());
  if (vals.length === 0) return 'anlam';

  // If word contains parenthesis like "Yanıç (Yengeç)" or "Delegeç (Ağaçkakan)"
  if (/\([^)]+\)/.test(wordTitle)) return 'soylenis';

  // If almost all region values are 1-2 short words without punctuation
  const shortCount = vals.filter((v) => v.split(/\s+/).length <= 2 && v.length <= 22 && !/[.;:]/.test(v)).length;
  const wordCount = wordTitle.split(/\s+/).length;
  if (shortCount === vals.length && (wordCount >= 2 || vals.every((v) => v.split(/\s+/).length === 1))) {
    // Check if the meanings look like phonetic variants (share starting letter across >=3 regions)
    const firstLetters = {};
    vals.forEach((v) => {
      const ch = trLower(v.charAt(0));
      firstLetters[ch] = (firstLetters[ch] || 0) + 1;
    });
    const maxSameStart = Math.max(...Object.values(firstLetters));
    if (maxSameStart >= 3) return 'soylenis';
  }
  return 'anlam';
}

function mapHeaders(headerRow) {
  const map = {
    word: -1,
    category: -1,
    marmara: -1,
    ege: -1,
    akdeniz: -1,
    ic_anadolu: -1,
    karadeniz: -1,
    guneydogu_anadolu: -1,
    dogu_anadolu: -1
  };

  headerRow.forEach((raw, idx) => {
    const h = normalizeHeader(raw);
    if (!h) return;
    if (h.includes('KELİME') || h.includes('KELIME') || h.includes('KAVRAM') || h.includes('SÖZCÜK')) {
      map.word = idx;
    } else if (h.includes('KATEGOR') || h === 'TÜR' || h === 'TUR') {
      map.category = idx;
    } else if (h.includes('MARMARA')) {
      map.marmara = idx;
    } else if (h === 'EGE' || h.includes('EGE BÖLGE') || h.includes('EGE BOLGE')) {
      map.ege = idx;
    } else if (h.includes('AKDENİZ') || h.includes('AKDENIZ')) {
      map.akdeniz = idx;
    } else if (h.includes('İÇ ANADOLU') || h.includes('IC ANADOLU')) {
      map.ic_anadolu = idx;
    } else if (h.includes('KARADENİZ') || h.includes('KARADENIZ')) {
      map.karadeniz = idx;
    } else if (h.includes('GÜNEYDOĞU') || h.includes('GUNEYDOGU')) {
      map.guneydogu_anadolu = idx;
    } else if (h.includes('DOĞU ANADOLU') || h.includes('DOGU ANADOLU')) {
      map.dogu_anadolu = idx;
    }
  });

  // Fallback to exact TÜBİTAK.xlsx column order if header row matches length 8 and word wasn't found
  const matchedRegions = [
    map.marmara,
    map.ege,
    map.akdeniz,
    map.ic_anadolu,
    map.karadeniz,
    map.guneydogu_anadolu,
    map.dogu_anadolu
  ].filter((i) => i >= 0).length;

  if (map.word === -1 || matchedRegions < 3) {
    throw new Error(
      'Excel başlık satırı tanınamadı. Beklenen sütunlar: KELİMELER, MARMARA, EGE, AKDENİZ, İÇ ANADOLU, KARADENİZ, GÜNEYDOĞU ANADOLU, DOĞU ANADOLU.'
    );
  }

  return map;
}

function parseExcelWords(buffer, defaultCategory = 'auto') {
  const files = unzipEntries(buffer);
  const sharedStrings = files.has('xl/sharedStrings.xml')
    ? parseSharedStrings(files.get('xl/sharedStrings.xml').toString('utf8'))
    : [];
  const sheetPath = resolveFirstSheetPath(files);
  const sheetXml = files.get(sheetPath).toString('utf8');
  const rawRows = parseWorksheetRows(sheetXml, sharedStrings);

  if (rawRows.length < 2) {
    throw new Error('Excel dosyasında aktarılacak kelime satırı bulunamadı.');
  }

  const colMap = mapHeaders(rawRows[0]);
  const parsedWords = [];

  for (let i = 1; i < rawRows.length; i++) {
    const row = rawRows[i];
    const rawWord = row[colMap.word];
    const wordTitle = formatWordTitle(rawWord);
    if (!wordTitle) continue;

    const regions = {
      marmara: colMap.marmara >= 0 ? cleanCellText(row[colMap.marmara]) : '',
      ege: colMap.ege >= 0 ? cleanCellText(row[colMap.ege]) : '',
      akdeniz: colMap.akdeniz >= 0 ? cleanCellText(row[colMap.akdeniz]) : '',
      ic_anadolu: colMap.ic_anadolu >= 0 ? cleanCellText(row[colMap.ic_anadolu]) : '',
      karadeniz: colMap.karadeniz >= 0 ? cleanCellText(row[colMap.karadeniz]) : '',
      guneydogu_anadolu: colMap.guneydogu_anadolu >= 0 ? cleanCellText(row[colMap.guneydogu_anadolu]) : '',
      dogu_anadolu: colMap.dogu_anadolu >= 0 ? cleanCellText(row[colMap.dogu_anadolu]) : ''
    };

    let category = 'anlam';
    if (colMap.category >= 0 && row[colMap.category]) {
      const cVal = trLower(row[colMap.category]);
      category = cVal.includes('söyle') || cVal.includes('soyle') ? 'soylenis' : 'anlam';
    } else if (defaultCategory === 'anlam' || defaultCategory === 'soylenis') {
      category = defaultCategory;
    } else {
      category = detectCategory(wordTitle, regions);
    }

    parsedWords.push({
      rowNumber: i + 1,
      word: wordTitle,
      category,
      regions
    });
  }

  if (parsedWords.length === 0) {
    throw new Error('Excel dosyasında geçerli bir kelime bulunamadı.');
  }

  return parsedWords;
}

// =========================================================================
// MINIMAL PURE-NODE .XLSX WRITER (FOR TEMPLATE DOWNLOAD & FULL DB EXPORT)
// =========================================================================

const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC32_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function buildZipBuffer(entries) {
  const localParts = [];
  const cdParts = [];
  let offset = 0;

  for (const { name, content } of entries) {
    const nameBuf = Buffer.from(name, 'utf8');
    const rawBuf = Buffer.isBuffer(content) ? content : Buffer.from(content, 'utf8');
    const compBuf = zlib.deflateRawSync(rawBuf);
    const crc = crc32(rawBuf);

    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0);
    localHeader.writeUInt16LE(20, 4);
    localHeader.writeUInt16LE(0x0800, 6); // UTF-8
    localHeader.writeUInt16LE(8, 8);      // DEFLATE
    localHeader.writeUInt16LE(0, 10);
    localHeader.writeUInt16LE(0, 12);
    localHeader.writeUInt32LE(crc, 14);
    localHeader.writeUInt32LE(compBuf.length, 18);
    localHeader.writeUInt32LE(rawBuf.length, 22);
    localHeader.writeUInt16LE(nameBuf.length, 26);
    localHeader.writeUInt16LE(0, 28);

    localParts.push(localHeader, nameBuf, compBuf);

    const cdHeader = Buffer.alloc(46);
    cdHeader.writeUInt32LE(0x02014b50, 0);
    cdHeader.writeUInt16LE(20, 4);
    cdHeader.writeUInt16LE(20, 6);
    cdHeader.writeUInt16LE(0x0800, 8);
    cdHeader.writeUInt16LE(8, 10);
    cdHeader.writeUInt16LE(0, 12);
    cdHeader.writeUInt16LE(0, 14);
    cdHeader.writeUInt32LE(crc, 16);
    cdHeader.writeUInt32LE(compBuf.length, 20);
    cdHeader.writeUInt32LE(rawBuf.length, 24);
    cdHeader.writeUInt16LE(nameBuf.length, 28);
    cdHeader.writeUInt16LE(0, 30);
    cdHeader.writeUInt16LE(0, 32);
    cdHeader.writeUInt16LE(0, 34);
    cdHeader.writeUInt16LE(0, 36);
    cdHeader.writeUInt32LE(0, 38);
    cdHeader.writeUInt32LE(offset, 42);

    cdParts.push(cdHeader, nameBuf);
    offset += localHeader.length + nameBuf.length + compBuf.length;
  }

  const cdBuf = Buffer.concat(cdParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(cdBuf.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, cdBuf, eocd]);
}

function buildXlsxFromRows(rows) {
  const rowsXml = rows
    .map((cells, rIdx) => {
      const rNum = rIdx + 1;
      const cellsXml = cells
        .map((val, cIdx) => {
          const text = String(val || '');
          if (!text) return '';
          const ref = `${indexToColLetters(cIdx)}${rNum}`;
          return `<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${escapeXml(text)}</t></is></c>`;
        })
        .join('');
      return `<row r="${rNum}">${cellsXml}</row>`;
    })
    .join('');

  const sheetXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <cols>
    <col min="1" max="1" width="24" customWidth="1"/>
    <col min="2" max="8" width="26" customWidth="1"/>
  </cols>
  <sheetData>${rowsXml}</sheetData>
</worksheet>`;

  const contentTypes = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
</Types>`;

  const rootRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`;

  const workbookXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>
    <sheet name="Sayfa1" sheetId="1" r:id="rId1"/>
  </sheets>
</workbook>`;

  const workbookRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
</Relationships>`;

  return buildZipBuffer([
    { name: '[Content_Types].xml', content: contentTypes },
    { name: '_rels/.rels', content: rootRels },
    { name: 'xl/workbook.xml', content: workbookXml },
    { name: 'xl/_rels/workbook.xml.rels', content: workbookRels },
    { name: 'xl/worksheets/sheet1.xml', content: sheetXml }
  ]);
}

function buildTemplateXlsx() {
  return buildXlsxFromRows([
    ['KELİMELER', 'MARMARA', 'EGE', 'AKDENİZ', 'İÇ ANADOLU', 'KARADENİZ', 'GÜNEYDOĞU ANADOLU', 'DOĞU ANADOLU'],
    ['ÖRNEK KELİME', 'Marmara anlamı veya söylenişi', 'Ege anlamı', 'Akdeniz anlamı', 'İç Anadolu anlamı', 'Karadeniz anlamı', 'Güneydoğu anlamı', 'Doğu Anadolu anlamı']
  ]);
}

module.exports = {
  parseExcelWords,
  buildXlsxFromRows,
  buildTemplateXlsx
};

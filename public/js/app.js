(() => {
  'use strict';

  const STORAGE_KEY_OPENED = 'turkiye_agiz_atlasi_opened_v2';

  const TR_ALPHABET = [
    'Tümü', 'A', 'B', 'C', 'Ç', 'D', 'E', 'F', 'G', 'H', 'I', 'İ',
    'J', 'K', 'L', 'M', 'N', 'O', 'Ö', 'P', 'R', 'S', 'Ş', 'T', 'U', 'Ü', 'V', 'Y', 'Z'
  ];

  // ===========================
  // STATE
  // ===========================
  const state = {
    backendOnline: false,
    words: [],
    recentWords: [],
    stats: { total: 0, seedCount: 0, addedCount: 0, dbFile: 'database/agiz_atlasi.db' },
    filteredWords: [],
    searchQuery: '',
    categoryFilter: 'all',
    letterFilter: 'Tümü',
    sortBy: 'default',
    currentWordId: null,
    activeRegionId: null,
    openedByWord: {},
    pendingExcelFile: null,
    pendingExcelPreview: null,
    pendingDeleteWord: null
  };

  // ===========================
  // DOM REFERENCES
  // ===========================
  const dom = {
    brandHomeBtn: document.getElementById('brandHomeBtn'),
    dbStatusPill: document.getElementById('dbStatusPill'),
    dbStatusDot: document.getElementById('dbStatusDot'),
    headerWordCount: document.getElementById('headerWordCount'),
    exportExcelBtn: document.getElementById('exportExcelBtn'),
    openAddWordBtn: document.getElementById('openAddWordBtn'),
    serverNotice: document.getElementById('serverNotice'),
    footerDbInfo: document.getElementById('footerDbInfo'),

    homeView: document.getElementById('homeView'),
    detailView: document.getElementById('detailView'),

    searchInput: document.getElementById('searchInput'),
    clearSearchBtn: document.getElementById('clearSearchBtn'),
    randomWordBtn: document.getElementById('randomWordBtn'),

    recentCountPill: document.getElementById('recentCountPill'),
    recentSubtitle: document.getElementById('recentSubtitle'),
    recentWordsContainer: document.getElementById('recentWordsContainer'),
    quickExcelUploadBtn: document.getElementById('quickExcelUploadBtn'),

    filterTabs: document.querySelectorAll('.filter-tab'),
    countAll: document.getElementById('countAll'),
    countAnlam: document.getElementById('countAnlam'),
    countSoylenis: document.getElementById('countSoylenis'),
    resultSummary: document.getElementById('resultSummary'),
    sortSelect: document.getElementById('sortSelect'),
    alphabetBar: document.getElementById('alphabetBar'),
    wordsGrid: document.getElementById('wordsGrid'),
    emptySearch: document.getElementById('emptySearch'),
    resetFiltersBtn: document.getElementById('resetFiltersBtn'),

    backToListBtn: document.getElementById('backToListBtn'),
    detailCategoryChip: document.getElementById('detailCategoryChip'),
    detailSourceChip: document.getElementById('detailSourceChip'),
    detailWordTitle: document.getElementById('detailWordTitle'),
    prevWordBtn: document.getElementById('prevWordBtn'),
    nextWordBtn: document.getElementById('nextWordBtn'),
    wordIndexLabel: document.getElementById('wordIndexLabel'),
    openedCountText: document.getElementById('openedCountText'),
    revealAllBtn: document.getElementById('revealAllBtn'),
    hideAllBtn: document.getElementById('hideAllBtn'),
    detailDeleteWordBtn: document.getElementById('detailDeleteWordBtn'),

    mapCanvasWrap: document.getElementById('mapCanvasWrap'),
    turkeyMapSvg: document.getElementById('turkeyMapSvg'),
    mapTooltip: document.getElementById('mapTooltip'),
    regionDetailCard: document.getElementById('regionDetailCard'),
    openedSectionBadge: document.getElementById('openedSectionBadge'),
    openedRegionsContainer: document.getElementById('openedRegionsContainer'),

    wordModalBackdrop: document.getElementById('wordModalBackdrop'),
    wordModalTitle: document.getElementById('wordModalTitle'),
    wordModalSubtitle: document.getElementById('wordModalSubtitle'),
    closeWordModalBtn: document.getElementById('closeWordModalBtn'),
    modalTabs: document.getElementById('modalTabs'),
    modalTabButtons: document.querySelectorAll('.modal-tab'),

    wordForm: document.getElementById('wordForm'),
    editWordId: document.getElementById('editWordId'),
    inputWordName: document.getElementById('inputWordName'),
    inputWordCategory: document.getElementById('inputWordCategory'),
    deleteWordBtn: document.getElementById('deleteWordBtn'),
    cancelWordModalBtn: document.getElementById('cancelWordModalBtn'),
    saveWordBtn: document.getElementById('saveWordBtn'),

    excelUploadPanel: document.getElementById('excelUploadPanel'),
    excelCategorySelect: document.getElementById('excelCategorySelect'),
    excelDuplicateSelect: document.getElementById('excelDuplicateSelect'),
    excelDropzone: document.getElementById('excelDropzone'),
    excelFileInput: document.getElementById('excelFileInput'),
    excelDropzoneText: document.getElementById('excelDropzoneText'),
    excelErrorBox: document.getElementById('excelErrorBox'),
    excelPreviewBox: document.getElementById('excelPreviewBox'),
    excelPreviewStats: document.getElementById('excelPreviewStats'),
    excelPreviewTbody: document.getElementById('excelPreviewTbody'),
    excelFooterNote: document.getElementById('excelFooterNote'),
    cancelExcelModalBtn: document.getElementById('cancelExcelModalBtn'),
    confirmExcelImportBtn: document.getElementById('confirmExcelImportBtn'),

    deleteConfirmBackdrop: document.getElementById('deleteConfirmBackdrop'),
    deleteConfirmTitle: document.getElementById('deleteConfirmTitle'),
    deleteConfirmDesc: document.getElementById('deleteConfirmDesc'),
    cancelDeleteConfirmBtn: document.getElementById('cancelDeleteConfirmBtn'),
    confirmDeleteWordBtn: document.getElementById('confirmDeleteWordBtn'),

    toast: document.getElementById('toast')
  };

  // ===========================
  // HELPERS
  // ===========================
  function trLower(str) {
    return (str || '').toLocaleLowerCase('tr-TR');
  }

  function trUpper(str) {
    return (str || '').toLocaleUpperCase('tr-TR');
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function countRecordedRegions(word) {
    return window.TURKEY_REGIONS.reduce((sum, reg) => {
      const val = (word.regions[reg.id] || '').trim();
      return sum + (val ? 1 : 0);
    }, 0);
  }

  function getRegionMeta(regionId) {
    return window.TURKEY_REGIONS.find((r) => r.id === regionId);
  }

  function getCurrentWord() {
    return state.words.find((w) => String(w.id) === String(state.currentWordId)) || null;
  }

  function getOpenedRegions(wordId) {
    const key = String(wordId);
    if (!state.openedByWord[key]) {
      state.openedByWord[key] = [];
    }
    return state.openedByWord[key];
  }

  function formatDateTr(sqliteDateStr) {
    if (!sqliteDateStr) return '';
    // sqliteDateStr format: "YYYY-MM-DD HH:MM:SS"
    const match = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/.exec(sqliteDateStr);
    if (!match) return sqliteDateStr;
    return `${match[3]}.${match[2]}.${match[1]} • ${match[4]}:${match[5]}`;
  }

  let toastTimer = null;
  function showToast(message) {
    dom.toast.textContent = message;
    dom.toast.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      dom.toast.classList.add('hidden');
    }, 3200);
  }

  function loadOpenedState() {
    try {
      state.openedByWord = JSON.parse(localStorage.getItem(STORAGE_KEY_OPENED) || '{}');
    } catch {
      state.openedByWord = {};
    }
  }

  function saveOpenedState() {
    try {
      localStorage.setItem(STORAGE_KEY_OPENED, JSON.stringify(state.openedByWord));
    } catch {
      // ignore
    }
  }

  // ===========================
  // API LAYER (SQLITE BACKEND)
  // ===========================
  function applyApiPayload(data) {
    state.words = data.words || [];
    state.recentWords = data.recentWords || [];
    state.stats = data.stats || {
      total: state.words.length,
      seedCount: state.words.length,
      addedCount: state.recentWords.length,
      dbFile: 'database/agiz_atlasi.db'
    };
  }

  async function fetchWordsFromDb() {
    if (window.location.protocol === 'file:') {
      enableOfflineFallback();
      return;
    }

    try {
      const res = await fetch('/api/words', { cache: 'no-store' });
      if (!res.ok) throw new Error('Sunucu yanıt vermedi');
      const data = await res.json();
      state.backendOnline = true;
      dom.serverNotice.classList.add('hidden');
      dom.dbStatusDot.classList.remove('offline');
      dom.exportExcelBtn.classList.remove('hidden');
      applyApiPayload(data);
    } catch {
      enableOfflineFallback();
    }
  }

  function enableOfflineFallback() {
    state.backendOnline = false;
    dom.serverNotice.classList.remove('hidden');
    dom.dbStatusDot.classList.add('offline');
    dom.exportExcelBtn.classList.add('hidden');
    state.words = (window.INITIAL_WORDS || []).map((w) => ({
      ...w,
      source: 'seed',
      isCustom: false,
      isEdited: false
    }));
    state.recentWords = [];
    state.stats = {
      total: state.words.length,
      seedCount: state.words.length,
      addedCount: 0,
      dbFile: 'Çevrimdışı'
    };
  }

  async function apiRequest(url, options = {}) {
    if (!state.backendOnline) {
      throw new Error('Veritabanı sunucusu çalışmıyor. Lütfen Uygulamayi_Baslat.bat dosyasını başlatın.');
    }
    const res = await fetch(url, options);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || 'İşlem tamamlanamadı.');
    }
    return data;
  }

  // ===========================
  // SVG MAP INITIALIZATION
  // ===========================
  function buildTurkeyMapSvg() {
    const svgNS = 'http://www.w3.org/2000/svg';
    dom.turkeyMapSvg.innerHTML = '';

    const defs = document.createElementNS(svgNS, 'defs');
    defs.innerHTML = `
      <filter id="mapDropShadow" x="-4%" y="-6%" width="108%" height="114%">
        <feDropShadow dx="0" dy="3" stdDeviation="4" flood-color="#4e4539" flood-opacity="0.10" />
      </filter>
    `;
    dom.turkeyMapSvg.appendChild(defs);

    const regionsLayer = document.createElementNS(svgNS, 'g');
    regionsLayer.setAttribute('filter', 'url(#mapDropShadow)');

    window.TURKEY_REGIONS.forEach((region) => {
      const group = document.createElementNS(svgNS, 'g');
      group.classList.add('region-group');
      group.setAttribute('data-region', region.id);
      group.setAttribute('tabindex', '0');
      group.setAttribute('role', 'button');
      group.setAttribute('aria-label', `${region.name} — kaydı görmek için tıklayın`);

      region.paths.forEach((d) => {
        const path = document.createElementNS(svgNS, 'path');
        path.setAttribute('d', d);
        path.classList.add('region-shape');
        group.appendChild(path);
      });

      const [lx, ly] = region.label;

      const nameText = document.createElementNS(svgNS, 'text');
      nameText.setAttribute('x', lx);
      nameText.setAttribute('y', ly);
      nameText.classList.add('region-label-name');
      nameText.textContent = region.shortName;
      group.appendChild(nameText);

      const statusText = document.createElementNS(svgNS, 'text');
      statusText.setAttribute('x', lx);
      statusText.setAttribute('y', ly + 17);
      statusText.classList.add('region-label-status');
      statusText.setAttribute('data-status-label', region.id);
      statusText.textContent = '?';
      group.appendChild(statusText);

      group.addEventListener('click', () => handleRegionClick(region.id));
      group.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleRegionClick(region.id);
        }
      });

      group.addEventListener('mouseenter', (e) => showMapTooltip(region, e));
      group.addEventListener('mousemove', (e) => positionMapTooltip(e));
      group.addEventListener('mouseleave', hideMapTooltip);

      regionsLayer.appendChild(group);
    });

    dom.turkeyMapSvg.appendChild(regionsLayer);

    const lakesLayer = document.createElementNS(svgNS, 'g');
    lakesLayer.setAttribute('aria-hidden', 'true');
    window.TURKEY_LAKES.forEach((lake) => {
      const path = document.createElementNS(svgNS, 'path');
      path.setAttribute('d', lake.path);
      path.classList.add('turkey-lake');
      lakesLayer.appendChild(path);
    });
    dom.turkeyMapSvg.appendChild(lakesLayer);
  }

  function showMapTooltip(region, event) {
    const word = getCurrentWord();
    if (!word) return;
    const opened = getOpenedRegions(word.id).includes(region.id);
    const value = (word.regions[region.id] || '').trim();

    if (!opened) {
      dom.mapTooltip.textContent = `${region.name} • Açmak için tıklayın`;
    } else if (value) {
      dom.mapTooltip.textContent = `${region.name} • Açık (Detay için tıklayın)`;
    } else {
      dom.mapTooltip.textContent = `${region.name} • Veri eklenmedi`;
    }
    dom.mapTooltip.classList.remove('hidden');
    positionMapTooltip(event);
  }

  function positionMapTooltip(event) {
    const rect = dom.mapCanvasWrap.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    dom.mapTooltip.style.left = `${Math.max(90, Math.min(rect.width - 90, x))}px`;
    dom.mapTooltip.style.top = `${Math.max(40, y)}px`;
  }

  function hideMapTooltip() {
    dom.mapTooltip.classList.add('hidden');
  }

  // ===========================
  // HOME VIEW RENDERING
  // ===========================
  function updateCounts() {
    const total = state.words.length;
    const anlamCount = state.words.filter((w) => w.category === 'anlam').length;
    const soylenisCount = state.words.filter((w) => w.category === 'soylenis').length;

    dom.headerWordCount.textContent = state.backendOnline
      ? `Veritabanı Bağlı • ${total} Kelime`
      : `Salt-Okunur • ${total} Kelime`;

    dom.countAll.textContent = total;
    dom.countAnlam.textContent = anlamCount;
    dom.countSoylenis.textContent = soylenisCount;

    if (dom.footerDbInfo) {
      dom.footerDbInfo.textContent = `Kaynak: Türkçe Derleme Sözlüğü • Veritabanı: ${state.stats.dbFile} (${total} kelime)`;
    }
  }

  function renderRecentWordsSection() {
    const recent = state.recentWords.slice(0, 10);
    const totalAdded = state.stats.addedCount || recent.length;

    dom.recentCountPill.textContent = `${recent.length} / 10`;
    if (totalAdded > 10) {
      dom.recentSubtitle.textContent = `Toplam ${totalAdded} yeni kelimeden en son eklenen ilk 10 kelime gösteriliyor (tümü aşağıda listelenir).`;
    } else {
      dom.recentSubtitle.textContent = 'Veritabanına son eklenen en fazla 10 kelime burada öne çıkarılır.';
    }

    if (recent.length === 0) {
      dom.recentWordsContainer.innerHTML = `
        <div class="recent-empty">
          <span>Henüz yeni kelime eklenmedi. Tek tek veya Excel dosyasıyla toplu kelime eklediğinizde en yeni 10 kelime burada görünür ve veritabanına kalıcı olarak kaydedilir.</span>
          <button type="button" class="btn btn-outline btn-sm" id="emptyRecentAddBtn">+ İlk Kelimeyi Ekle</button>
        </div>
      `;
      const btn = document.getElementById('emptyRecentAddBtn');
      if (btn) btn.addEventListener('click', () => openWordModal(null, null, 'single'));
      return;
    }

    const grid = document.createElement('div');
    grid.className = 'recent-grid';

    recent.forEach((word) => {
      const recorded = countRecordedRegions(word);
      const sourceText = word.source === 'excel' ? 'Excel' : 'Manuel';
      const card = document.createElement('div');
      card.className = 'recent-card';
      card.setAttribute('role', 'button');
      card.setAttribute('tabindex', '0');
      card.innerHTML = `
        <div>
          <div class="recent-card-top">
            <div class="recent-card-top-right">
              <span class="badge-new">YENİ</span>
              <span class="badge-source">${sourceText}</span>
            </div>
            <button type="button" class="card-delete-btn" data-delete-id="${escapeHtml(word.id)}" title="Kelimeyi sil" aria-label="${escapeHtml(word.word)} kelimesini sil">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <polyline points="3 6 5 6 21 6"></polyline>
                <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path>
                <path d="M10 11v6"></path>
                <path d="M14 11v6"></path>
                <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"></path>
              </svg>
            </button>
          </div>
          <h3 class="recent-card-title">${escapeHtml(word.word)}</h3>
        </div>
        <div class="recent-card-meta">
          <span class="recent-card-regions">${recorded} / 7 Bölge</span>
          <span>${escapeHtml(formatDateTr(word.createdAt))}</span>
        </div>
      `;
      card.addEventListener('click', () => openWordDetail(word.id));
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openWordDetail(word.id);
        }
      });
      const delBtn = card.querySelector('.card-delete-btn');
      if (delBtn) {
        delBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          openDeleteConfirmModal(word);
        });
      }
      grid.appendChild(card);
    });

    dom.recentWordsContainer.innerHTML = '';
    dom.recentWordsContainer.appendChild(grid);
  }

  function renderAlphabetBar() {
    const availableLetters = new Set();
    state.words.forEach((w) => {
      if (state.categoryFilter !== 'all' && w.category !== state.categoryFilter) return;
      const first = trUpper(w.word.trim().charAt(0));
      availableLetters.add(first);
    });

    dom.alphabetBar.innerHTML = '';
    TR_ALPHABET.forEach((letter) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'alpha-btn';
      btn.textContent = letter;

      if (letter === state.letterFilter) {
        btn.classList.add('active');
      }

      if (letter !== 'Tümü' && !availableLetters.has(letter)) {
        btn.disabled = true;
      }

      btn.addEventListener('click', () => {
        state.letterFilter = letter;
        renderHome();
      });

      dom.alphabetBar.appendChild(btn);
    });
  }

  function computeFilteredWords() {
    const query = trLower(state.searchQuery.trim());

    let list = state.words.map((word) => {
      let matchedInRegion = false;
      let matches = true;

      if (state.categoryFilter !== 'all' && word.category !== state.categoryFilter) {
        matches = false;
      }

      if (matches && state.letterFilter !== 'Tümü') {
        const firstLetter = trUpper(word.word.trim().charAt(0));
        if (firstLetter !== state.letterFilter) {
          matches = false;
        }
      }

      if (matches && query) {
        const inTitle = trLower(word.word).includes(query);
        if (!inTitle) {
          const inRegion = window.TURKEY_REGIONS.some((reg) =>
            trLower(word.regions[reg.id] || '').includes(query)
          );
          if (inRegion) {
            matchedInRegion = true;
          } else {
            matches = false;
          }
        }
      }

      return { word, matches, matchedInRegion };
    }).filter((item) => item.matches);

    if (state.sortBy === 'newest') {
      list.sort((a, b) => Number(b.word.id) - Number(a.word.id));
    } else if (state.sortBy === 'az') {
      list.sort((a, b) => a.word.word.localeCompare(b.word.word, 'tr-TR'));
    } else if (state.sortBy === 'za') {
      list.sort((a, b) => b.word.word.localeCompare(a.word.word, 'tr-TR'));
    } else if (state.sortBy === 'regions') {
      list.sort((a, b) => countRecordedRegions(b.word) - countRecordedRegions(a.word));
    }

    state.filteredWords = list;
  }

  function renderHome() {
    updateCounts();
    renderRecentWordsSection();
    renderAlphabetBar();
    computeFilteredWords();

    const count = state.filteredWords.length;
    dom.resultSummary.textContent =
      count === state.words.length
        ? `${count} kelime listeleniyor`
        : `${state.words.length} kelimeden ${count} sonuç gösteriliyor`;

    dom.clearSearchBtn.classList.toggle('hidden', state.searchQuery.trim() === '');

    if (count === 0) {
      dom.wordsGrid.innerHTML = '';
      dom.emptySearch.classList.remove('hidden');
      return;
    }

    dom.emptySearch.classList.add('hidden');
    const frag = document.createDocumentFragment();

    state.filteredWords.forEach(({ word, matchedInRegion }) => {
      const recordedCount = countRecordedRegions(word);
      const openedCount = getOpenedRegions(word.id).length;
      const isSoylenis = word.category === 'soylenis';

      const card = document.createElement('div');
      card.className = 'word-card';
      card.setAttribute('role', 'button');
      card.setAttribute('tabindex', '0');
      card.setAttribute('data-word-id', word.id);

      const descText = isSoylenis
        ? `Türkiye'nin ${recordedCount} bölgesindeki farklı yöresel söylenişlerini haritada keşfedin.`
        : `Türkiye'nin ${recordedCount} bölgesinde kazandığı farklı yöresel anlamları haritada keşfedin.`;

      card.innerHTML = `
        <div>
          <div class="word-card-top">
            <div class="word-card-badges">
              <span class="region-count-badge">${recordedCount} / 7 Bölge Kayıtlı</span>
              <span class="card-type-badge ${isSoylenis ? 'soylenis' : 'anlam'}">
                ${isSoylenis ? 'Söyleniş' : 'Anlam'}
              </span>
              ${word.isCustom ? '<span class="badge-new">YENİ</span>' : ''}
            </div>
            <div class="word-card-actions-top">
              <button type="button" class="card-delete-btn" data-delete-id="${escapeHtml(word.id)}" title="Kelimeyi sil" aria-label="${escapeHtml(word.word)} kelimesini sil">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <polyline points="3 6 5 6 21 6"></polyline>
                  <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path>
                  <path d="M10 11v6"></path>
                  <path d="M14 11v6"></path>
                  <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"></path>
                </svg>
              </button>
              <span class="card-chevron" aria-hidden="true">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
                  <polyline points="9 18 15 12 9 6"></polyline>
                </svg>
              </span>
            </div>
          </div>
          <h3 class="word-card-title">${escapeHtml(word.word)}</h3>
          <p class="word-card-desc">${escapeHtml(descText)}</p>
          ${matchedInRegion ? '<div class="word-card-match-note">Bölge kaydında eşleşme bulundu</div>' : ''}
        </div>
        <div class="word-card-footer">
          <span class="card-cta">
            Haritada İncele
            <span class="card-cta-arrow" aria-hidden="true">&rarr;</span>
          </span>
          ${openedCount > 0 ? `<span class="card-progress-pill">${openedCount}/7 açıldı</span>` : ''}
        </div>
      `;

      card.addEventListener('click', () => openWordDetail(word.id));
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openWordDetail(word.id);
        }
      });
      const delBtn = card.querySelector('.card-delete-btn');
      if (delBtn) {
        delBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          openDeleteConfirmModal(word);
        });
      }
      frag.appendChild(card);
    });

    dom.wordsGrid.innerHTML = '';
    dom.wordsGrid.appendChild(frag);
  }

  // ===========================
  // DETAIL VIEW RENDERING
  // ===========================
  function openWordDetail(wordId) {
    state.currentWordId = String(wordId);
    const opened = getOpenedRegions(wordId);
    state.activeRegionId = opened.length > 0 ? opened[opened.length - 1] : null;

    dom.homeView.classList.add('hidden');
    dom.detailView.classList.remove('hidden');
    window.scrollTo({ top: 0, behavior: 'smooth' });

    renderDetailView();
  }

  function returnToHome() {
    state.currentWordId = null;
    state.activeRegionId = null;
    hideMapTooltip();

    dom.detailView.classList.add('hidden');
    dom.homeView.classList.remove('hidden');
    renderHome();
  }

  function handleRegionClick(regionId) {
    const word = getCurrentWord();
    if (!word) return;

    const opened = getOpenedRegions(word.id);
    if (!opened.includes(regionId)) {
      opened.push(regionId);
      saveOpenedState();
    }
    state.activeRegionId = regionId;
    renderDetailView();
  }

  function revealAllRegions() {
    const word = getCurrentWord();
    if (!word) return;

    const opened = getOpenedRegions(word.id);
    window.TURKEY_REGIONS.forEach((reg) => {
      if (!opened.includes(reg.id)) {
        opened.push(reg.id);
      }
    });
    saveOpenedState();

    if (!state.activeRegionId) {
      const firstWithData = window.TURKEY_REGIONS.find((r) => (word.regions[r.id] || '').trim());
      state.activeRegionId = firstWithData ? firstWithData.id : window.TURKEY_REGIONS[0].id;
    }

    renderDetailView();
  }

  function hideAllRegions() {
    const word = getCurrentWord();
    if (!word) return;

    state.openedByWord[String(word.id)] = [];
    state.activeRegionId = null;
    saveOpenedState();
    renderDetailView();
  }

  function navigateWord(delta) {
    const navList = state.filteredWords.length > 0
      ? state.filteredWords.map((x) => x.word)
      : state.words;
    if (navList.length === 0) return;

    const idx = navList.findIndex((w) => String(w.id) === String(state.currentWordId));
    const nextIdx = (idx + delta + navList.length) % navList.length;
    openWordDetail(navList[nextIdx].id);
  }

  function renderDetailView() {
    const word = getCurrentWord();
    if (!word) return;

    const opened = getOpenedRegions(word.id);
    const isSoylenis = word.category === 'soylenis';

    dom.detailWordTitle.textContent = word.word;
    dom.detailCategoryChip.textContent = isSoylenis ? 'Yöresel Söyleniş Farkı' : 'Yöresel Anlam Farkı';
    dom.detailCategoryChip.classList.toggle('soylenis', isSoylenis);

    if (word.isCustom) {
      dom.detailSourceChip.textContent = word.source === 'excel' ? 'Excel ile Eklendi' : 'Yeni Kayıt';
      dom.detailSourceChip.classList.remove('hidden');
    } else {
      dom.detailSourceChip.classList.add('hidden');
    }

    dom.openedCountText.textContent = `${opened.length} / 7`;
    dom.openedSectionBadge.textContent = opened.length;

    const navList = state.filteredWords.length > 0
      ? state.filteredWords.map((x) => x.word)
      : state.words;
    const currentIdx = Math.max(0, navList.findIndex((w) => String(w.id) === String(word.id)));
    dom.wordIndexLabel.textContent = `${currentIdx + 1} / ${navList.length}`;

    window.TURKEY_REGIONS.forEach((region) => {
      const group = dom.turkeyMapSvg.querySelector(`.region-group[data-region="${region.id}"]`);
      const statusLabel = dom.turkeyMapSvg.querySelector(`[data-status-label="${region.id}"]`);
      if (!group || !statusLabel) return;

      const isOpened = opened.includes(region.id);
      const isActive = state.activeRegionId === region.id;
      const hasValue = Boolean((word.regions[region.id] || '').trim());

      group.classList.remove('state-opened', 'state-active', 'state-empty', 'state-empty-active');

      if (!isOpened) {
        statusLabel.textContent = '?';
      } else if (hasValue) {
        statusLabel.textContent = '✓';
        group.classList.add(isActive ? 'state-active' : 'state-opened');
      } else {
        statusLabel.textContent = '—';
        group.classList.add(isActive ? 'state-empty-active' : 'state-empty');
      }
    });

    if (state.activeRegionId) {
      const activeGroup = dom.turkeyMapSvg.querySelector(`.region-group[data-region="${state.activeRegionId}"]`);
      if (activeGroup && activeGroup.parentNode) {
        activeGroup.parentNode.appendChild(activeGroup);
      }
    }

    renderRightDetailPanel(word);
    renderOpenedRegionsList(word, opened);
  }

  function renderRightDetailPanel(word) {
    if (!state.activeRegionId) {
      dom.regionDetailCard.innerHTML = `
        <div class="detail-empty-state">
          <div class="detail-empty-icon" aria-hidden="true">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M4 4l7.07 17 2.51-7.39L21 11.07z"></path>
              <path d="M13.5 13.5L20 20"></path>
            </svg>
          </div>
          <h3>Bir Bölge Seçin</h3>
          <p>Harita üzerindeki kapalı bölgelerden herhangi birine tıklayarak o yöredeki anlamı veya söylenişi keşfedebilirsiniz.</p>
        </div>
      `;
      return;
    }

    const region = getRegionMeta(state.activeRegionId);
    const value = (word.regions[region.id] || '').trim();
    const isSoylenis = word.category === 'soylenis';
    const eyebrowSuffix = isSoylenis ? 'YÖRESEL SÖYLENİŞİ' : 'YÖRESEL ANLAMI';
    const eyebrowText = `"${trUpper(word.word)}" KELİMESİNİN ${eyebrowSuffix}`;

    let sizeClass = 'size-lg';
    if (value.length > 42) {
      sizeClass = 'size-sm';
    } else if (value.length > 18) {
      sizeClass = 'size-md';
    }

    let sourceLabel = 'Türkçe Derleme Sözlüğü kaydı (Veritabanı)';
    if (word.source === 'excel') sourceLabel = 'Excel ile veritabanına eklendi';
    else if (word.source === 'manual') sourceLabel = 'Manuel olarak veritabanına eklendi';
    else if (word.isEdited) sourceLabel = 'Araştırma kaydı veritabanında güncellendi';

    dom.regionDetailCard.innerHTML = `
      <div class="detail-active-content">
        <div class="detail-active-head">
          <span class="region-pill-badge ${value ? '' : 'no-data'}">${escapeHtml(region.name)}</span>
          <button type="button" class="btn-edit-subtle" id="editCurrentWordBtn" title="Bu kelimeyi düzenle">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
              <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
            </svg>
            Düzenle
          </button>
        </div>

        <p class="detail-eyebrow">${escapeHtml(eyebrowText)}</p>

        ${
          value
            ? `<div class="detail-meaning ${sizeClass}">${escapeHtml(value)}</div>`
            : `
              <div class="detail-no-data-box">
                <p>Bu bölge için henüz derleme kaydı eklenmemiş.</p>
                <button type="button" class="btn btn-secondary" id="addMissingRegionBtn">+ Bu Bölgeye Kayıt Ekle</button>
              </div>
            `
        }

        <div class="detail-divider"></div>

        <div class="detail-verified">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <polyline points="20 6 9 17 4 12"></polyline>
          </svg>
          <span>${value ? escapeHtml(sourceLabel) : 'Kayıt bekleniyor'}</span>
        </div>
      </div>
    `;

    const editBtn = document.getElementById('editCurrentWordBtn');
    if (editBtn) {
      editBtn.addEventListener('click', () => openWordModal(word, region.id, 'single'));
    }

    const addMissingBtn = document.getElementById('addMissingRegionBtn');
    if (addMissingBtn) {
      addMissingBtn.addEventListener('click', () => openWordModal(word, region.id, 'single'));
    }
  }

  function renderOpenedRegionsList(word, opened) {
    if (opened.length === 0) {
      dom.openedRegionsContainer.innerHTML = `
        <div class="opened-empty">
          Henüz hiçbir bölge açılmadı. Başlamak için haritadan bir bölgeye tıklayın.
        </div>
      `;
      return;
    }

    const grid = document.createElement('div');
    grid.className = 'opened-grid';

    opened.forEach((regionId) => {
      const region = getRegionMeta(regionId);
      if (!region) return;

      const value = (word.regions[regionId] || '').trim();
      const isActive = state.activeRegionId === regionId;

      const card = document.createElement('button');
      card.type = 'button';
      card.className = `opened-card ${isActive ? 'active' : ''} ${value ? '' : 'no-data'}`;
      card.innerHTML = `
        <div class="opened-card-head">
          <span class="opened-card-dot"></span>
          <span class="opened-card-region">${escapeHtml(region.name)}</span>
        </div>
        <div class="opened-card-value">${value ? escapeHtml(value) : 'Veri eklenmedi'}</div>
      `;

      card.addEventListener('click', () => {
        state.activeRegionId = regionId;
        renderDetailView();
      });

      grid.appendChild(card);
    });

    dom.openedRegionsContainer.innerHTML = '';
    dom.openedRegionsContainer.appendChild(grid);
  }

  // ===========================
  // MODAL: SINGLE WORD & EXCEL BULK UPLOAD
  // ===========================
  function switchModalTab(tabName) {
    dom.modalTabButtons.forEach((btn) => {
      const isMatch = btn.dataset.tab === tabName;
      btn.classList.toggle('active', isMatch);
      btn.setAttribute('aria-selected', isMatch ? 'true' : 'false');
    });
    dom.wordForm.classList.toggle('hidden', tabName !== 'single');
    dom.excelUploadPanel.classList.toggle('hidden', tabName !== 'excel');
  }

  function resetExcelUploadUI() {
    state.pendingExcelFile = null;
    state.pendingExcelPreview = null;
    dom.excelFileInput.value = '';
    dom.excelDropzoneText.innerHTML = '<strong>.xlsx dosyasını buraya sürükleyin</strong> veya seçmek için tıklayın';
    dom.excelErrorBox.classList.add('hidden');
    dom.excelErrorBox.textContent = '';
    dom.excelPreviewBox.classList.add('hidden');
    dom.excelPreviewStats.innerHTML = '';
    dom.excelPreviewTbody.innerHTML = '';
    dom.excelFooterNote.textContent = 'Henüz dosya seçilmedi';
    dom.confirmExcelImportBtn.disabled = true;
  }

  function openWordModal(wordToEdit = null, focusRegionId = null, initialTab = 'single') {
    dom.wordForm.reset();
    resetExcelUploadUI();

    if (wordToEdit) {
      dom.wordModalTitle.textContent = 'Kelimeyi Düzenle';
      dom.wordModalSubtitle.textContent = 'Değişiklikler doğrudan SQLite veritabanına kaydedilir.';
      dom.modalTabs.classList.add('hidden');
      switchModalTab('single');

      dom.editWordId.value = wordToEdit.id;
      dom.inputWordName.value = wordToEdit.word;
      dom.inputWordCategory.value = wordToEdit.category;
      window.TURKEY_REGIONS.forEach((reg) => {
        const input = document.getElementById(`reg_${reg.id}`);
        if (input) input.value = wordToEdit.regions[reg.id] || '';
      });
      dom.deleteWordBtn.classList.remove('hidden');
      dom.saveWordBtn.textContent = 'Değişiklikleri Kaydet';
    } else {
      dom.wordModalTitle.textContent = 'Yeni Kelime Ekle';
      dom.wordModalSubtitle.textContent = 'Tek tek kelime girebilir veya Excel dosyasıyla toplu kelime yükleyebilirsiniz.';
      dom.modalTabs.classList.remove('hidden');
      switchModalTab(initialTab);

      dom.editWordId.value = '';
      dom.inputWordCategory.value = 'anlam';
      dom.deleteWordBtn.classList.add('hidden');
      dom.saveWordBtn.textContent = 'Veritabanına Kaydet';
    }

    dom.wordModalBackdrop.classList.remove('hidden');

    if (initialTab === 'single') {
      setTimeout(() => {
        if (focusRegionId) {
          const regInput = document.getElementById(`reg_${focusRegionId}`);
          if (regInput) {
            regInput.focus();
            return;
          }
        }
        dom.inputWordName.focus();
      }, 50);
    }
  }

  function closeWordModal() {
    dom.wordModalBackdrop.classList.add('hidden');
  }

  async function handleWordFormSubmit(e) {
    e.preventDefault();
    const wordName = dom.inputWordName.value.trim();
    if (!wordName) return;

    const category = dom.inputWordCategory.value;
    const regions = {};
    window.TURKEY_REGIONS.forEach((reg) => {
      const input = document.getElementById(`reg_${reg.id}`);
      regions[reg.id] = input ? input.value.trim() : '';
    });

    const editId = dom.editWordId.value;
    dom.saveWordBtn.disabled = true;

    try {
      if (editId) {
        const data = await apiRequest(`/api/words/${editId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ word: wordName, category, regions })
        });
        applyApiPayload(data);
        closeWordModal();
        showToast(`"${wordName}" veritabanında güncellendi.`);
        if (String(state.currentWordId) === String(editId)) {
          renderDetailView();
        } else {
          renderHome();
        }
      } else {
        const data = await apiRequest('/api/words', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ word: wordName, category, regions })
        });
        applyApiPayload(data);
        closeWordModal();
        showToast(`"${wordName}" veritabanına kalıcı olarak eklendi.`);
        if (state.currentWordId) {
          openWordDetail(data.word.id);
        } else {
          renderHome();
        }
      }
    } catch (err) {
      showToast(err.message);
    } finally {
      dom.saveWordBtn.disabled = false;
    }
  }

  function openDeleteConfirmModal(word) {
    if (!word) return;
    state.pendingDeleteWord = word;
    dom.deleteConfirmTitle.textContent = `"${word.word}" Silinsin mi?`;
    dom.deleteConfirmDesc.textContent = `"${word.word}" kelimesi ve tüm bölgelerdeki kayıtları veritabanından kalıcı olarak silinecektir. Bu işlem geri alınamaz.`;
    dom.confirmDeleteWordBtn.disabled = false;
    dom.confirmDeleteWordBtn.textContent = 'Evet, Kalıcı Olarak Sil';
    dom.deleteConfirmBackdrop.classList.remove('hidden');
  }

  function closeDeleteConfirmModal() {
    state.pendingDeleteWord = null;
    dom.deleteConfirmBackdrop.classList.add('hidden');
  }

  async function executeDeleteWord() {
    const word = state.pendingDeleteWord;
    if (!word) return;

    dom.confirmDeleteWordBtn.disabled = true;
    dom.confirmDeleteWordBtn.textContent = 'Siliniyor...';

    try {
      const data = await apiRequest(`/api/words/${word.id}`, { method: 'DELETE' });
      applyApiPayload(data);
      delete state.openedByWord[String(word.id)];
      saveOpenedState();
      closeDeleteConfirmModal();
      closeWordModal();
      showToast(`"${word.word}" veritabanından kalıcı olarak silindi.`);

      if (String(state.currentWordId) === String(word.id)) {
        returnToHome();
      } else {
        renderHome();
      }
    } catch (err) {
      showToast(err.message);
      dom.confirmDeleteWordBtn.disabled = false;
      dom.confirmDeleteWordBtn.textContent = 'Evet, Kalıcı Olarak Sil';
    }
  }

  function handleDeleteWord() {
    const editId = dom.editWordId.value;
    if (!editId) return;
    const word = state.words.find((w) => String(w.id) === String(editId));
    if (word) openDeleteConfirmModal(word);
  }

  async function handleExcelFileSelected(file) {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.xlsx')) {
      dom.excelErrorBox.textContent = 'Lütfen .xlsx uzantılı geçerli bir Excel dosyası seçin.';
      dom.excelErrorBox.classList.remove('hidden');
      dom.excelPreviewBox.classList.add('hidden');
      dom.confirmExcelImportBtn.disabled = true;
      return;
    }

    state.pendingExcelFile = file;
    dom.excelDropzoneText.innerHTML = `Seçilen dosya: <strong>${escapeHtml(file.name)}</strong>`;
    dom.excelErrorBox.classList.add('hidden');
    dom.excelFooterNote.textContent = 'Excel dosyası okunuyor...';
    dom.confirmExcelImportBtn.disabled = true;

    try {
      const category = dom.excelCategorySelect.value;
      const arrayBuffer = await file.arrayBuffer();
      const preview = await apiRequest(`/api/words/preview-excel?category=${encodeURIComponent(category)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/octet-stream' },
        body: arrayBuffer
      });

      state.pendingExcelPreview = preview;
      renderExcelPreview(preview);
    } catch (err) {
      state.pendingExcelPreview = null;
      dom.excelPreviewBox.classList.add('hidden');
      dom.excelErrorBox.textContent = err.message;
      dom.excelErrorBox.classList.remove('hidden');
      dom.excelFooterNote.textContent = 'Dosya okunamadı';
      dom.confirmExcelImportBtn.disabled = true;
    }
  }

  function renderExcelPreview(preview) {
    const dupMode = dom.excelDuplicateSelect.value;
    const willProcess = dupMode === 'update' ? preview.totalRows : preview.newCount;

    dom.excelPreviewStats.innerHTML = `
      <span class="preview-stat-chip">Toplam Satır: ${preview.totalRows}</span>
      <span class="preview-stat-chip new">Yeni Kelime: ${preview.newCount}</span>
      ${preview.duplicateCount > 0 ? `<span class="preview-stat-chip dup">Zaten Kayıtlı: ${preview.duplicateCount}</span>` : ''}
    `;

    const shownItems = preview.items.slice(0, 30);
    dom.excelPreviewTbody.innerHTML = shownItems.map((item) => `
      <tr>
        <td>${item.rowNumber}</td>
        <td><strong>${escapeHtml(item.word)}</strong></td>
        <td>${item.category === 'soylenis' ? 'Söyleniş' : 'Anlam'}</td>
        <td>${item.regionCount} / 7</td>
        <td>
          ${
            item.isDuplicate
              ? `<span class="status-pill-dup">${dupMode === 'update' ? 'Güncellenecek' : 'Atlanacak'}</span>`
              : '<span class="status-pill-new">Yeni Eklenecek</span>'
          }
        </td>
      </tr>
    `).join('');

    if (preview.items.length > 30) {
      dom.excelPreviewTbody.innerHTML += `
        <tr>
          <td colspan="5" style="text-align:center; color:#8a8f98;">
            ... ve ${preview.items.length - 30} satır daha
          </td>
        </tr>
      `;
    }

    dom.excelPreviewBox.classList.remove('hidden');
    dom.excelFooterNote.textContent =
      willProcess > 0
        ? `${willProcess} kelime veritabanına işlenecek`
        : 'Eklenecek yeni kelime yok (tümü zaten kayıtlı)';
    dom.confirmExcelImportBtn.disabled = willProcess === 0;
  }

  async function handleConfirmExcelImport() {
    if (!state.pendingExcelFile) return;

    dom.confirmExcelImportBtn.disabled = true;
    dom.confirmExcelImportBtn.textContent = 'Kaydediliyor...';

    try {
      const category = dom.excelCategorySelect.value;
      const duplicateMode = dom.excelDuplicateSelect.value;
      const arrayBuffer = await state.pendingExcelFile.arrayBuffer();

      const result = await apiRequest(
        `/api/words/import-excel?category=${encodeURIComponent(category)}&duplicateMode=${encodeURIComponent(duplicateMode)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/octet-stream' },
          body: arrayBuffer
        }
      );

      applyApiPayload(result);
      closeWordModal();

      const parts = [];
      if (result.inserted > 0) parts.push(`${result.inserted} yeni kelime eklendi`);
      if (result.updated > 0) parts.push(`${result.updated} kelime güncellendi`);
      if (result.skipped > 0) parts.push(`${result.skipped} mevcut kelime atlandı`);
      showToast(parts.join(', ') + '.');

      if (state.currentWordId) {
        returnToHome();
      } else {
        renderHome();
      }
    } catch (err) {
      dom.excelErrorBox.textContent = err.message;
      dom.excelErrorBox.classList.remove('hidden');
    } finally {
      dom.confirmExcelImportBtn.textContent = 'Veritabanına Toplu Kaydet';
      dom.confirmExcelImportBtn.disabled = false;
    }
  }

  // ===========================
  // EVENTS & INIT
  // ===========================
  function bindEvents() {
    dom.brandHomeBtn.addEventListener('click', () => {
      if (state.currentWordId) returnToHome();
    });

    dom.openAddWordBtn.addEventListener('click', () => openWordModal(null, null, 'single'));
    dom.quickExcelUploadBtn.addEventListener('click', () => openWordModal(null, null, 'excel'));

    dom.searchInput.addEventListener('input', (e) => {
      state.searchQuery = e.target.value;
      renderHome();
    });

    dom.clearSearchBtn.addEventListener('click', () => {
      state.searchQuery = '';
      dom.searchInput.value = '';
      dom.searchInput.focus();
      renderHome();
    });

    dom.randomWordBtn.addEventListener('click', () => {
      const pool = state.filteredWords.length > 0
        ? state.filteredWords.map((x) => x.word)
        : state.words;
      if (pool.length === 0) return;
      const randomItem = pool[Math.floor(Math.random() * pool.length)];
      openWordDetail(randomItem.id);
    });

    dom.filterTabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        dom.filterTabs.forEach((t) => {
          t.classList.remove('active');
          t.setAttribute('aria-selected', 'false');
        });
        tab.classList.add('active');
        tab.setAttribute('aria-selected', 'true');
        state.categoryFilter = tab.dataset.category;
        state.letterFilter = 'Tümü';
        renderHome();
      });
    });

    dom.sortSelect.addEventListener('change', (e) => {
      state.sortBy = e.target.value;
      renderHome();
    });

    dom.resetFiltersBtn.addEventListener('click', () => {
      state.searchQuery = '';
      state.categoryFilter = 'all';
      state.letterFilter = 'Tümü';
      dom.searchInput.value = '';
      dom.filterTabs.forEach((t) => {
        const isAll = t.dataset.category === 'all';
        t.classList.toggle('active', isAll);
        t.setAttribute('aria-selected', isAll ? 'true' : 'false');
      });
      renderHome();
    });

    dom.backToListBtn.addEventListener('click', returnToHome);
    dom.prevWordBtn.addEventListener('click', () => navigateWord(-1));
    dom.nextWordBtn.addEventListener('click', () => navigateWord(1));
    dom.revealAllBtn.addEventListener('click', revealAllRegions);
    dom.hideAllBtn.addEventListener('click', hideAllRegions);
    dom.detailDeleteWordBtn.addEventListener('click', () => {
      const current = getCurrentWord();
      if (current) openDeleteConfirmModal(current);
    });

    dom.cancelDeleteConfirmBtn.addEventListener('click', closeDeleteConfirmModal);
    dom.confirmDeleteWordBtn.addEventListener('click', executeDeleteWord);
    dom.deleteConfirmBackdrop.addEventListener('click', (e) => {
      if (e.target === dom.deleteConfirmBackdrop) closeDeleteConfirmModal();
    });

    // Modal tabs & controls
    dom.modalTabButtons.forEach((btn) => {
      btn.addEventListener('click', () => switchModalTab(btn.dataset.tab));
    });

    dom.closeWordModalBtn.addEventListener('click', closeWordModal);
    dom.cancelWordModalBtn.addEventListener('click', closeWordModal);
    dom.cancelExcelModalBtn.addEventListener('click', closeWordModal);
    dom.wordModalBackdrop.addEventListener('click', (e) => {
      if (e.target === dom.wordModalBackdrop) closeWordModal();
    });
    dom.wordForm.addEventListener('submit', handleWordFormSubmit);
    dom.deleteWordBtn.addEventListener('click', handleDeleteWord);

    // Excel dropzone
    dom.excelDropzone.addEventListener('click', () => dom.excelFileInput.click());
    dom.excelDropzone.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        dom.excelFileInput.click();
      }
    });
    dom.excelFileInput.addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (file) handleExcelFileSelected(file);
    });
    dom.excelDropzone.addEventListener('dragover', (e) => {
      e.preventDefault();
      dom.excelDropzone.classList.add('dragover');
    });
    dom.excelDropzone.addEventListener('dragleave', () => {
      dom.excelDropzone.classList.remove('dragover');
    });
    dom.excelDropzone.addEventListener('drop', (e) => {
      e.preventDefault();
      dom.excelDropzone.classList.remove('dragover');
      const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (file) handleExcelFileSelected(file);
    });

    dom.excelCategorySelect.addEventListener('change', () => {
      if (state.pendingExcelFile) handleExcelFileSelected(state.pendingExcelFile);
    });
    dom.excelDuplicateSelect.addEventListener('change', () => {
      if (state.pendingExcelPreview) renderExcelPreview(state.pendingExcelPreview);
    });
    dom.confirmExcelImportBtn.addEventListener('click', handleConfirmExcelImport);

    document.addEventListener('keydown', (e) => {
      const isDeleteOpen = !dom.deleteConfirmBackdrop.classList.contains('hidden');
      const isModalOpen = !dom.wordModalBackdrop.classList.contains('hidden');
      const isTyping = ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName);

      if (e.key === 'Escape') {
        if (isDeleteOpen) {
          closeDeleteConfirmModal();
        } else if (isModalOpen) {
          closeWordModal();
        } else if (state.currentWordId) {
          returnToHome();
        }
        return;
      }

      if (!isDeleteOpen && !isModalOpen && !isTyping && state.currentWordId) {
        if (e.key === 'ArrowRight') navigateWord(1);
        if (e.key === 'ArrowLeft') navigateWord(-1);
      }
    });
  }

  async function init() {
    loadOpenedState();
    buildTurkeyMapSvg();
    bindEvents();
    await fetchWordsFromDb();
    renderHome();
  }

  init();
})();

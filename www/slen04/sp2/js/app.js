/* Hlavní logika SPA aplikace Book Journal */
'use strict';

document.addEventListener('DOMContentLoaded', () => {
  const FALLBACK_COVER = 'assets/no-cover.svg';

  const STATUS_META = {
    reading: { label: 'Právě čtu', className: 'badge-reading' },
    finished: { label: 'Přečteno', className: 'badge-finished' },
    want_to_read: { label: 'Chci přečíst', className: 'badge-want' }
  };

  const state = {
    activeView: 'library',
    libraryStatus: 'all',
    librarySearch: '',
    libraryGenre: 'all',
    librarySort: 'added_desc',
    searchQuery: '',
    searchResults: [],
    modalMode: null, // 'add-api' | 'add-manual' | 'edit'
    modalBookBase: null,
    modalRating: 0
  };

  // Odkazy na DOM elementy
  const views = {
    library: document.getElementById('view-library'),
    search: document.getElementById('view-search'),
    stats: document.getElementById('view-stats')
  };

  const navLinks = document.querySelectorAll('.nav-link');
  const statusTabs = document.querySelectorAll('.tab-btn');

  const libraryGrid = document.getElementById('library-grid');
  const libraryEmpty = document.getElementById('library-empty');
  const librarySearchInput = document.getElementById('library-search');
  const libraryGenreSelect = document.getElementById('library-genre');
  const librarySortSelect = document.getElementById('library-sort');

  const searchForm = document.getElementById('search-form');
  const searchInput = document.getElementById('search-input');
  const searchStatus = document.getElementById('search-status');
  const searchResultsEl = document.getElementById('search-results');

  const goalForm = document.getElementById('goal-form');
  const goalInput = document.getElementById('goal-input');

  const modal = document.getElementById('book-modal');
  const modalTitle = document.getElementById('modal-title');
  const modalCover = document.getElementById('modal-cover');
  const modalExtraInfo = document.getElementById('modal-extra-info');
  const modalError = document.getElementById('modal-error');
  const modalDeleteBtn = document.getElementById('modal-delete');
  const bookForm = document.getElementById('book-form');
  const starButtons = document.querySelectorAll('.star-btn');

  const fields = {
    title: document.getElementById('field-title'),
    authors: document.getElementById('field-authors'),
    genre: document.getElementById('field-genre'),
    year: document.getElementById('field-year'),
    status: document.getElementById('field-status'),
    pageCount: document.getElementById('field-page-count'),
    pagesRead: document.getElementById('field-pages-read'),
    startDate: document.getElementById('field-start-date'),
    finishDate: document.getElementById('field-finish-date'),
    notes: document.getElementById('field-notes')
  };

  // Pomocné funkce
  function escapeHtml(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function todayIso() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function showToast(message, type = 'success') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.textContent = message;
    container.appendChild(toast);

    window.setTimeout(() => {
      toast.remove();
    }, 3000);
  }

  function formatStars(rating) {
    const value = Math.min(5, Math.max(0, Number(rating) || 0));
    if (value === 0) {
      return '';
    }
    return '★'.repeat(value) + '☆'.repeat(5 - value);
  }

  // Fallback při selhání načtení obálky z externího zdroje
  document.addEventListener(
    'error',
    (event) => {
      const target = event.target;
      if (target && target.tagName === 'IMG' && target.dataset.fallback) {
        const fallback = target.dataset.fallback;
        delete target.dataset.fallback;
        target.src = fallback;
      }
    },
    true
  );

  // URL hash routing a historie prohlížeče
  function buildHash(view, params = {}) {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value && value !== 'all') {
        query.set(key, value);
      }
    });
    const qs = query.toString();
    return qs ? `#${view}?${qs}` : `#${view}`;
  }

  function parseHash() {
    const raw = window.location.hash.replace(/^#/, '');
    const [path, qs] = raw.split('?');
    const view = Object.prototype.hasOwnProperty.call(views, path) ? path : 'library';
    const params = new URLSearchParams(qs || '');
    return { view, params };
  }

  function navigate(view, params = {}) {
    const nextHash = buildHash(view, params);
    if (window.location.hash !== nextHash) {
      window.location.hash = nextHash;
    } else {
      applyRoute(view, params);
    }
  }

  function applyRoute(view, params) {
    state.activeView = view;

    Object.entries(views).forEach(([name, section]) => {
      section.hidden = name !== view;
    });

    navLinks.forEach((link) => {
      const isActive = link.dataset.nav === view;
      link.classList.toggle('active', isActive);
    });

    if (view === 'library') {
      const statusParam = params.get('status');
      if (statusParam && ['all', 'reading', 'finished', 'want_to_read'].includes(statusParam)) {
        state.libraryStatus = statusParam;
      } else {
        state.libraryStatus = 'all';
      }
      renderLibrary();
    } else if (view === 'search') {
      const q = (params.get('q') || '').trim();
      searchInput.value = q;
      if (q && q !== state.searchQuery) {
        executeSearch(q);
      }
    } else if (view === 'stats') {
      renderStats();
    }
  }

  window.addEventListener('hashchange', () => {
    const { view, params } = parseHash();
    applyRoute(view, params);
  });

  // Vykreslení sekce Knihovna
  function updateStatusTabs(books) {
    const counts = {
      all: books.length,
      reading: books.filter((b) => b.status === 'reading').length,
      finished: books.filter((b) => b.status === 'finished').length,
      want_to_read: books.filter((b) => b.status === 'want_to_read').length
    };

    document.getElementById('count-all').textContent = String(counts.all);
    document.getElementById('count-reading').textContent = String(counts.reading);
    document.getElementById('count-finished').textContent = String(counts.finished);
    document.getElementById('count-want').textContent = String(counts.want_to_read);

    statusTabs.forEach((tab) => {
      const active = tab.dataset.statusFilter === state.libraryStatus;
      tab.classList.toggle('active', active);
      tab.setAttribute('aria-selected', String(active));
    });
  }

  function updateGenreOptions(books) {
    const genres = Array.from(
      new Set(books.flatMap((book) => book.categories || []).filter(Boolean))
    ).sort((a, b) => a.localeCompare(b, 'cs'));

    const current = state.libraryGenre;
    libraryGenreSelect.innerHTML = '<option value="all">Všechny žánry</option>' +
      genres.map((genre) => `<option value="${escapeHtml(genre)}">${escapeHtml(genre)}</option>`).join('');

    if (genres.includes(current)) {
      libraryGenreSelect.value = current;
    } else {
      state.libraryGenre = 'all';
      libraryGenreSelect.value = 'all';
    }
  }

  function filterAndSortBooks(books) {
    const query = state.librarySearch.trim().toLowerCase();

    const filtered = books.filter((book) => {
      if (state.libraryStatus !== 'all' && book.status !== state.libraryStatus) {
        return false;
      }
      if (state.libraryGenre !== 'all' && !(book.categories || []).includes(state.libraryGenre)) {
        return false;
      }
      if (query) {
        const haystack = `${book.title} ${(book.authors || []).join(' ')}`.toLowerCase();
        if (!haystack.includes(query)) {
          return false;
        }
      }
      return true;
    });

    filtered.sort((a, b) => {
      switch (state.librarySort) {
        case 'title_asc':
          return a.title.localeCompare(b.title, 'cs');
        case 'author_asc':
          return ((a.authors || [])[0] || '').localeCompare((b.authors || [])[0] || '', 'cs');
        case 'rating_desc':
          return (b.rating || 0) - (a.rating || 0);
        case 'pages_desc':
          return (b.pageCount || 0) - (a.pageCount || 0);
        case 'added_desc':
        default:
          return String(b.addedAt || '').localeCompare(String(a.addedAt || ''));
      }
    });

    return filtered;
  }

  function renderLibrary() {
    const books = window.BookStorage.getBooks();
    updateStatusTabs(books);
    updateGenreOptions(books);

    const visibleBooks = filterAndSortBooks(books);

    if (visibleBooks.length === 0) {
      libraryGrid.innerHTML = '';
      libraryEmpty.hidden = false;

      if (books.length === 0) {
        libraryEmpty.innerHTML = `
          <h2>Vaše knihovna je zatím prázdná</h2>
          <p>Vyhledejte svou první knihu přes Google Books API, přidejte ji ručně nebo si vyzkoušejte aplikaci s ukázkovými daty.</p>
          <div class="empty-actions">
            <a href="#search" class="btn btn-primary" data-nav="search">Vyhledat knihu</a>
            <button type="button" class="btn btn-secondary" id="empty-add-manual">Přidat ručně</button>
            <button type="button" class="btn btn-secondary" id="empty-load-demo">Načíst ukázkové knihy</button>
          </div>
        `;
        document.getElementById('empty-add-manual').addEventListener('click', openManualAddModal);
        document.getElementById('empty-load-demo').addEventListener('click', () => {
          const added = window.BookStorage.loadDemoBooks();
          renderLibrary();
          showToast(`Načteno ukázkových knih: ${added}`);
        });
      } else {
        libraryEmpty.innerHTML = `
          <h2>Žádné knihy neodpovídají filtru</h2>
          <p>Zkuste upravit hledaný výraz, žánr nebo stav čtení.</p>
          <div class="empty-actions">
            <button type="button" class="btn btn-secondary" id="empty-reset-filters">Zrušit filtry</button>
          </div>
        `;
        document.getElementById('empty-reset-filters').addEventListener('click', () => {
          state.libraryStatus = 'all';
          state.librarySearch = '';
          state.libraryGenre = 'all';
          librarySearchInput.value = '';
          libraryGenreSelect.value = 'all';
          navigate('library');
        });
      }
      return;
    }

    libraryEmpty.hidden = true;
    libraryGrid.innerHTML = visibleBooks
      .map((book) => {
        const meta = STATUS_META[book.status] || STATUS_META.want_to_read;
        const coverSrc = book.cover || FALLBACK_COVER;
        const authorsText = book.authors.length ? book.authors.join(', ') : 'Neznámý autor';
        const genreBadge = book.categories.length
          ? `<span class="badge badge-genre">${escapeHtml(book.categories[0])}</span>`
          : '';
        const stars = formatStars(book.rating);

        let progressHtml = '';
        if (book.pageCount > 0 && (book.status === 'reading' || book.pagesRead > 0)) {
          const pct = Math.min(100, Math.round((book.pagesRead / book.pageCount) * 100));
          progressHtml = `
            <div class="book-progress">
              <div class="book-progress-label">
                <span>${book.pagesRead} / ${book.pageCount} stran</span>
                <span>${pct} %</span>
              </div>
              <div class="progress-track">
                <div class="progress-fill" style="width: ${pct}%;"></div>
              </div>
            </div>
          `;
        }

        return `
          <article class="book-card" data-book-id="${escapeHtml(book.id)}">
            <div class="book-card-main">
              <img src="${escapeHtml(coverSrc)}" alt="Obálka: ${escapeHtml(book.title)}" class="book-cover" data-fallback="${FALLBACK_COVER}">
              <div class="book-info">
                <h3 class="book-title">${escapeHtml(book.title)}</h3>
                <p class="book-author">${escapeHtml(authorsText)}</p>
                <div class="book-badges">
                  <span class="badge ${meta.className}">${meta.label}</span>
                  ${genreBadge}
                </div>
                ${stars ? `<div class="book-stars" aria-label="Hodnocení ${book.rating} z 5">${stars}</div>` : ''}
              </div>
            </div>
            ${progressHtml}
            <div class="book-card-actions">
              <button type="button" class="btn btn-secondary btn-sm" data-action="edit" data-id="${escapeHtml(book.id)}">Detail / Upravit</button>
              <button type="button" class="btn btn-danger-outline btn-sm" data-action="delete" data-id="${escapeHtml(book.id)}">Smazat</button>
            </div>
          </article>
        `;
      })
      .join('');
  }

  // Vyhledávání přes Google Books API
  async function executeSearch(query) {
    state.searchQuery = query;
    searchStatus.className = 'search-status';
    searchStatus.textContent = `Vyhledávám „${query}“…`;
    searchResultsEl.innerHTML = '';

    try {
      const results = await window.BookAPI.searchBooks(query);
      state.searchResults = results;

      if (results.length === 0) {
        searchStatus.textContent = `Pro dotaz „${query}“ nebyly nalezeny žádné knihy.`;
        return;
      }

      searchStatus.textContent = `Nalezeno knih: ${results.length} (dotaz: „${query}“)`;
      renderSearchResults(results);
    } catch (error) {
      searchStatus.className = 'search-status is-error';
      searchStatus.textContent = error.message || 'Nastala chyba při komunikaci s Google Books API.';
    }
  }

  function renderSearchResults(results) {
    const savedIds = new Set(window.BookStorage.getBooks().map((book) => book.id));

    searchResultsEl.innerHTML = results
      .map((book) => {
        const coverSrc = book.cover || FALLBACK_COVER;
        const authorsText = book.authors.length ? book.authors.join(', ') : 'Neznámý autor';
        const infoParts = [];
        if (book.publishedDate) infoParts.push(book.publishedDate);
        if (book.pageCount > 0) infoParts.push(`${book.pageCount} stran`);
        const isSaved = savedIds.has(book.id);

        return `
          <article class="book-card">
            <div class="book-card-main">
              <img src="${escapeHtml(coverSrc)}" alt="Obálka: ${escapeHtml(book.title)}" class="book-cover" data-fallback="${FALLBACK_COVER}">
              <div class="book-info">
                <h3 class="book-title">${escapeHtml(book.title)}</h3>
                <p class="book-author">${escapeHtml(authorsText)}</p>
                ${infoParts.length ? `<p class="book-author">${escapeHtml(infoParts.join(' · '))}</p>` : ''}
                ${isSaved ? '<div class="book-badges"><span class="badge badge-reading">Už v knihovně</span></div>' : ''}
                ${book.description ? `<p class="book-snippet">${escapeHtml(book.description)}</p>` : ''}
              </div>
            </div>
            <div class="book-card-actions">
              ${
                isSaved
                  ? `<button type="button" class="btn btn-secondary btn-sm" data-search-action="edit" data-id="${escapeHtml(book.id)}">Upravit v knihovně</button>`
                  : `<button type="button" class="btn btn-primary btn-sm" data-search-action="add" data-id="${escapeHtml(book.id)}">Detail / Přidat</button>`
              }
            </div>
          </article>
        `;
      })
      .join('');
  }

  // Statistiky
  function renderStats() {
    const books = window.BookStorage.getBooks();
    const goal = window.BookStorage.getGoal();
    const stats = window.BookStats.calculateStats(books, goal);

    document.getElementById('stat-finished').textContent = String(stats.finishedCount);
    document.getElementById('stat-reading').textContent = String(stats.readingCount);
    document.getElementById('stat-pages').textContent = stats.totalPagesRead.toLocaleString('cs-CZ');
    document.getElementById('stat-rating').textContent = stats.avgRating === '–' ? '–' : `${stats.avgRating} ★`;

    document.getElementById('goal-year').textContent = String(stats.goalYear);
    document.getElementById('goal-input').value = String(stats.goalTarget);
    document.getElementById('goal-summary').textContent =
      `${stats.finishedThisYear} z ${stats.goalTarget} knih přečteno v roce ${stats.goalYear}`;
    document.getElementById('goal-progress-fill').style.width = `${stats.goalPercent}%`;
    document.getElementById('goal-percent').textContent = `${stats.goalPercent} % splněno`;

    window.BookStats.renderCharts(stats);
  }

  // Modální okno – práce s formulářem
  function renderStarPicker(rating) {
    state.modalRating = rating;
    starButtons.forEach((btn) => {
      const btnRating = parseInt(btn.dataset.rating, 10);
      btn.classList.toggle('is-active', btnRating <= rating);
    });
  }

  function renderExtraInfo(book) {
    const parts = [];
    if (book.publisher) parts.push(`<p><strong>Nakladatelství:</strong> ${escapeHtml(book.publisher)}</p>`);
    if (book.isbn) parts.push(`<p><strong>ISBN:</strong> ${escapeHtml(book.isbn)}</p>`);
    if (book.description) {
      parts.push(`<div class="extra-desc">${escapeHtml(book.description)}</div>`);
    }

    if (parts.length === 0) {
      modalExtraInfo.hidden = true;
      modalExtraInfo.innerHTML = '';
    } else {
      modalExtraInfo.hidden = false;
      modalExtraInfo.innerHTML = parts.join('');
    }
  }

  function openModal(mode, heading, bookData) {
    state.modalMode = mode;
    state.modalBookBase = bookData;
    modalTitle.textContent = heading;
    modalError.hidden = true;
    modalError.textContent = '';

    modalCover.src = bookData.cover || FALLBACK_COVER;
    modalCover.dataset.fallback = FALLBACK_COVER;

    fields.title.value = bookData.title || '';
    fields.authors.value = (bookData.authors || []).join(', ');
    fields.genre.value = (bookData.categories || []).join(', ');
    fields.year.value = bookData.publishedDate || '';
    fields.status.value = bookData.status || 'want_to_read';
    fields.pageCount.value = bookData.pageCount || '';
    fields.pagesRead.value = bookData.pagesRead || '';
    fields.startDate.value = bookData.startDate || '';
    fields.finishDate.value = bookData.finishDate || '';
    fields.notes.value = bookData.notes || '';

    renderStarPicker(bookData.rating || 0);
    renderExtraInfo(bookData);

    modalDeleteBtn.hidden = mode !== 'edit';
    modal.hidden = false;
    fields.title.focus();
  }

  function openManualAddModal() {
    openModal('add-manual', 'Přidat knihu ručně', {
      id: '',
      title: '',
      authors: [],
      categories: [],
      publishedDate: '',
      publisher: '',
      isbn: '',
      description: '',
      cover: '',
      status: 'want_to_read',
      pageCount: 0,
      pagesRead: 0,
      startDate: '',
      finishDate: '',
      rating: 0,
      notes: ''
    });
  }

  function openEditModal(bookId) {
    const book = window.BookStorage.getBookById(bookId);
    if (!book) {
      return;
    }
    openModal('edit', 'Detail a úprava knihy', book);
  }

  async function openApiAddModal(volumeId) {
    const fallback = state.searchResults.find((item) => item.id === volumeId);
    if (!fallback) {
      return;
    }

    // Načtení podrobných informací přes druhý endpoint: GET /volumes/{volumeId}
    let fullBook = fallback;
    try {
      fullBook = await window.BookAPI.getBookById(volumeId);
    } catch (error) {
      console.warn('Nepodařilo se načíst detail knihy, použijí se data z vyhledávání:', error);
    }

    openModal('add-api', 'Přidat knihu do knihovny', {
      ...fullBook,
      status: 'want_to_read',
      pagesRead: 0,
      rating: 0,
      startDate: '',
      finishDate: '',
      notes: ''
    });
  }

  function closeModal() {
    modal.hidden = true;
    state.modalMode = null;
    state.modalBookBase = null;
  }

  function handleDeleteBook(bookId) {
    const book = window.BookStorage.getBookById(bookId);
    if (!book) {
      return;
    }
    const confirmed = window.confirm(`Opravdu chcete odstranit knihu „${book.title}“ z knihovny?`);
    if (!confirmed) {
      return;
    }

    window.BookStorage.deleteBook(bookId);
    showToast('Kniha byla odstraněna z knihovny.');
    closeModal();

    if (state.activeView === 'library') {
      renderLibrary();
    } else if (state.activeView === 'stats') {
      renderStats();
    } else if (state.activeView === 'search' && state.searchResults.length > 0) {
      renderSearchResults(state.searchResults);
    }
  }

  // Registrace událostí
  document.getElementById('btn-add-manual').addEventListener('click', openManualAddModal);

  statusTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const nextStatus = tab.dataset.statusFilter;
      state.libraryStatus = nextStatus;
      navigate('library', { status: nextStatus });
    });
  });

  librarySearchInput.addEventListener('input', (event) => {
    state.librarySearch = event.target.value;
    renderLibrary();
  });

  libraryGenreSelect.addEventListener('change', (event) => {
    state.libraryGenre = event.target.value;
    renderLibrary();
  });

  librarySortSelect.addEventListener('change', (event) => {
    state.librarySort = event.target.value;
    renderLibrary();
  });

  libraryGrid.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-action]');
    if (!button) {
      return;
    }
    const { action, id } = button.dataset;
    if (action === 'edit') {
      openEditModal(id);
    } else if (action === 'delete') {
      handleDeleteBook(id);
    }
  });

  searchForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const query = searchInput.value.trim();
    if (!query) {
      searchStatus.className = 'search-status is-error';
      searchStatus.textContent = 'Zadejte prosím název knihy nebo autora.';
      return;
    }
    navigate('search', { q: query });
    executeSearch(query);
  });

  searchResultsEl.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-search-action]');
    if (!button) {
      return;
    }
    const { searchAction, id } = button.dataset;
    if (searchAction === 'add') {
      openApiAddModal(id);
    } else if (searchAction === 'edit') {
      openEditModal(id);
    }
  });

  goalForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const target = parseInt(goalInput.value, 10);
    if (!target || target < 1) {
      showToast('Zadejte platný roční cíl (alespoň 1 kniha).', 'error');
      return;
    }
    window.BookStorage.setGoal(target);
    renderStats();
    showToast('Roční čtenářský cíl byl uložen.');
  });

  starButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const clicked = parseInt(btn.dataset.rating, 10);
      renderStarPicker(clicked === state.modalRating ? 0 : clicked);
    });
  });

  document.getElementById('star-clear').addEventListener('click', () => {
    renderStarPicker(0);
  });

  fields.status.addEventListener('change', () => {
    if (fields.status.value === 'finished') {
      if (!fields.finishDate.value) {
        fields.finishDate.value = todayIso();
      }
      const total = parseInt(fields.pageCount.value, 10) || 0;
      const read = parseInt(fields.pagesRead.value, 10) || 0;
      if (total > 0 && read < total) {
        fields.pagesRead.value = String(total);
      }
    }
  });

  bookForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const title = fields.title.value.trim();
    if (!title) {
      modalError.hidden = false;
      modalError.textContent = 'Vyplňte prosím název knihy.';
      fields.title.focus();
      return;
    }

    const pageCount = Math.max(0, parseInt(fields.pageCount.value, 10) || 0);
    const pagesRead = Math.max(0, parseInt(fields.pagesRead.value, 10) || 0);

    if (pageCount > 0 && pagesRead > pageCount) {
      modalError.hidden = false;
      modalError.textContent = 'Počet přečtených stran nemůže být větší než celkový počet stran.';
      fields.pagesRead.focus();
      return;
    }

    const base = state.modalBookBase || {};
    const payload = {
      ...base,
      title,
      authors: fields.authors.value,
      categories: fields.genre.value,
      publishedDate: fields.year.value.trim(),
      status: fields.status.value,
      pageCount,
      pagesRead,
      startDate: fields.startDate.value,
      finishDate: fields.finishDate.value,
      rating: state.modalRating,
      notes: fields.notes.value.trim()
    };

    if (state.modalMode === 'edit' && base.id) {
      window.BookStorage.updateBook(base.id, payload);
      showToast('Změny byly uloženy.');
    } else {
      const saved = window.BookStorage.addBook(payload);
      if (!saved) {
        modalError.hidden = false;
        modalError.textContent = 'Tato kniha už ve vaší knihovně existuje.';
        return;
      }
      showToast('Kniha byla přidána do knihovny.');
    }

    closeModal();

    if (state.activeView === 'library') {
      renderLibrary();
    } else if (state.activeView === 'stats') {
      renderStats();
    } else if (state.activeView === 'search' && state.searchResults.length > 0) {
      renderSearchResults(state.searchResults);
    }
  });

  modalDeleteBtn.addEventListener('click', () => {
    if (state.modalBookBase && state.modalBookBase.id) {
      handleDeleteBook(state.modalBookBase.id);
    }
  });

  document.getElementById('modal-close').addEventListener('click', closeModal);
  document.getElementById('modal-cancel').addEventListener('click', closeModal);

  modal.addEventListener('click', (event) => {
    if (event.target === modal) {
      closeModal();
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !modal.hidden) {
      closeModal();
    }
  });

  // Inicializace aplikace při načtení
  const { view, params } = parseHash();
  applyRoute(view, params);
});

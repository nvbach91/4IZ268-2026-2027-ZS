/* Správa uživatelských dat v Local Storage prohlížeče */
'use strict';

window.BookStorage = (function () {
  const BOOKS_KEY = 'bookJournal_books';
  const GOAL_KEY = 'bookJournal_goal';
  const VALID_STATUSES = ['reading', 'finished', 'want_to_read'];

  function readJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (error) {
      console.error('Chyba při čtení z Local Storage:', error);
      return fallback;
    }
  }

  function writeJson(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
      console.error('Chyba při zápisu do Local Storage:', error);
    }
  }

  function sanitizeBook(book) {
    const pageCount = Math.max(0, parseInt(book.pageCount, 10) || 0);
    let pagesRead = Math.max(0, parseInt(book.pagesRead, 10) || 0);
    if (pageCount > 0 && pagesRead > pageCount) {
      pagesRead = pageCount;
    }

    const status = VALID_STATUSES.includes(book.status) ? book.status : 'want_to_read';
    const authors = Array.isArray(book.authors)
      ? book.authors.filter(Boolean)
      : String(book.authors || '')
          .split(',')
          .map((item) => item.trim())
          .filter(Boolean);

    const categories = Array.isArray(book.categories)
      ? book.categories.filter(Boolean)
      : String(book.categories || '')
          .split(',')
          .map((item) => item.trim())
          .filter(Boolean);

    const rating = Math.min(5, Math.max(0, parseInt(book.rating, 10) || 0));

    return {
      id: String(book.id || `manual_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`),
      title: String(book.title || '').trim(),
      authors,
      description: String(book.description || '').trim(),
      cover: String(book.cover || '').trim(),
      pageCount,
      pagesRead,
      publishedDate: String(book.publishedDate || '').trim(),
      publisher: String(book.publisher || '').trim(),
      categories,
      isbn: String(book.isbn || '').trim(),
      status,
      rating,
      notes: String(book.notes || '').trim(),
      startDate: String(book.startDate || '').trim(),
      finishDate: String(book.finishDate || '').trim(),
      addedAt: book.addedAt || new Date().toISOString()
    };
  }

  function getBooks() {
    const data = readJson(BOOKS_KEY, []);
    return Array.isArray(data) ? data : [];
  }

  function saveBooks(books) {
    writeJson(BOOKS_KEY, books);
  }

  function getBookById(id) {
    return getBooks().find((book) => book.id === id) || null;
  }

  function addBook(bookData) {
    const books = getBooks();
    const book = sanitizeBook(bookData);

    if (books.some((existing) => existing.id === book.id)) {
      return null;
    }

    books.unshift(book);
    saveBooks(books);
    return book;
  }

  function updateBook(id, updates) {
    const books = getBooks();
    const index = books.findIndex((book) => book.id === id);
    if (index === -1) {
      return null;
    }

    const updated = sanitizeBook({
      ...books[index],
      ...updates,
      id: books[index].id,
      addedAt: books[index].addedAt
    });

    books[index] = updated;
    saveBooks(books);
    return updated;
  }

  function deleteBook(id) {
    const books = getBooks();
    const nextBooks = books.filter((book) => book.id !== id);
    if (nextBooks.length === books.length) {
      return false;
    }
    saveBooks(nextBooks);
    return true;
  }

  function getGoal() {
    const currentYear = new Date().getFullYear();
    const saved = readJson(GOAL_KEY, null);
    if (!saved || saved.year !== currentYear) {
      return { year: currentYear, target: 12 };
    }
    return {
      year: currentYear,
      target: Math.max(1, parseInt(saved.target, 10) || 12)
    };
  }

  function setGoal(target) {
    const currentYear = new Date().getFullYear();
    const goal = {
      year: currentYear,
      target: Math.max(1, Math.min(500, parseInt(target, 10) || 12))
    };
    writeJson(GOAL_KEY, goal);
    return goal;
  }

  function loadDemoBooks() {
    const year = new Date().getFullYear();
    const demoBooks = [
      {
        id: 'demo_dune',
        title: 'Duna',
        authors: ['Frank Herbert'],
        description: 'Kultovní sci-fi román z pouštní planety Arrakis o moci, ekologii a osudu rodu Atreidů.',
        cover: 'assets/no-cover.svg',
        pageCount: 592,
        pagesRead: 592,
        publishedDate: '1965',
        publisher: 'Baronet',
        categories: ['Sci-fi'],
        isbn: '9788026904977',
        status: 'finished',
        rating: 5,
        notes: 'Skvěle vystavěný svět a atmosféra. Určitě se pustím do pokračování.',
        startDate: `${year}-01-05`,
        finishDate: `${year}-01-24`,
        addedAt: `${year}-01-24T19:00:00.000Z`
      },
      {
        id: 'demo_1984',
        title: '1984',
        authors: ['George Orwell'],
        description: 'Dystopický román o totalitním režimu, sledování a manipulaci s jazykem i pamětí.',
        cover: 'assets/no-cover.svg',
        pageCount: 312,
        pagesRead: 312,
        publishedDate: '1949',
        publisher: 'Argo',
        categories: ['Klasika'],
        isbn: '9788025732229',
        status: 'finished',
        rating: 5,
        notes: 'Mrazivě nadčasové čtení, silný závěr.',
        startDate: `${year}-02-02`,
        finishDate: `${year}-02-16`,
        addedAt: `${year}-02-16T18:30:00.000Z`
      },
      {
        id: 'demo_little_prince',
        title: 'Malý princ',
        authors: ['Antoine de Saint-Exupéry'],
        description: 'Poetický příběh o přátelství, zodpovědnosti a tom, co je očím neviditelné.',
        cover: 'assets/no-cover.svg',
        pageCount: 96,
        pagesRead: 54,
        publishedDate: '1943',
        publisher: 'Albatros',
        categories: ['Beletrie'],
        isbn: '9788000049649',
        status: 'reading',
        rating: 4,
        notes: 'Ideální klidné čtení na večer.',
        startDate: `${year}-03-10`,
        finishDate: '',
        addedAt: `${year}-03-10T20:15:00.000Z`
      },
      {
        id: 'demo_algernon',
        title: 'Růže pro Algernon',
        authors: ['Daniel Keyes'],
        description: 'Dojemný vědeckofantastický příběh psaný formou deníkových záznamů.',
        cover: 'assets/no-cover.svg',
        pageCount: 288,
        pagesRead: 0,
        publishedDate: '1966',
        publisher: 'Knižní klub',
        categories: ['Sci-fi'],
        isbn: '9788024242804',
        status: 'want_to_read',
        rating: 0,
        notes: 'Doporučení od kamarádky.',
        startDate: '',
        finishDate: '',
        addedAt: `${year}-03-15T14:00:00.000Z`
      }
    ];

    let added = 0;
    demoBooks.forEach((book) => {
      if (addBook(book)) {
        added += 1;
      }
    });
    return added;
  }

  return {
    getBooks,
    getBookById,
    addBook,
    updateBook,
    deleteBook,
    getGoal,
    setGoal,
    loadDemoBooks
  };
})();

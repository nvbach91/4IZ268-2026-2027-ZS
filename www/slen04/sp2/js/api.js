/* Komunikace s Google Books API přes Fetch API (AJAX) */
'use strict';

window.BookAPI = (function () {
  const BASE_URL = 'https://www.googleapis.com/books/v1/volumes';

  function stripHtml(rawHtml) {
    if (!rawHtml) {
      return '';
    }
    const prepared = String(rawHtml)
      .replace(/<\s*br\s*\/?>/gi, '\n')
      .replace(/<\/\s*p\s*>/gi, '\n\n');
    const parser = new DOMParser();
    const doc = parser.parseFromString(prepared, 'text/html');
    return (doc.body.textContent || '').trim();
  }

  function normalizeCover(imageLinks) {
    if (!imageLinks) {
      return '';
    }
    const url = imageLinks.thumbnail || imageLinks.smallThumbnail || imageLinks.medium || '';
    return url.replace(/^http:\/\//i, 'https://');
  }

  function extractIsbn(identifiers) {
    if (!Array.isArray(identifiers)) {
      return '';
    }
    const isbn13 = identifiers.find((item) => item.type === 'ISBN_13');
    const isbn10 = identifiers.find((item) => item.type === 'ISBN_10');
    const match = isbn13 || isbn10 || identifiers[0];
    return match ? String(match.identifier || '') : '';
  }

  function normalizeVolume(item) {
    const info = item.volumeInfo || {};
    return {
      id: item.id || '',
      title: info.title || 'Bez názvu',
      authors: Array.isArray(info.authors) ? info.authors : [],
      description: stripHtml(info.description),
      cover: normalizeCover(info.imageLinks),
      pageCount: Number(info.pageCount) || 0,
      publishedDate: info.publishedDate ? String(info.publishedDate).slice(0, 4) : '',
      publisher: info.publisher || '',
      categories: Array.isArray(info.categories) ? info.categories : [],
      isbn: extractIsbn(info.industryIdentifiers)
    };
  }

  function buildErrorMessage(status) {
    if (status === 429) {
      return 'Google Books API dočasně omezilo počet požadavků. Zkuste to prosím za chvíli.';
    }
    if (status === 404) {
      return 'Požadovaná kniha nebyla v Google Books nalezena.';
    }
    return `Nepodařilo se načíst data z Google Books API (HTTP ${status}).`;
  }

  async function searchBooks(query, maxResults = 12) {
    const trimmed = String(query || '').trim();
    if (!trimmed) {
      return [];
    }

    const url = `${BASE_URL}?q=${encodeURIComponent(trimmed)}&maxResults=${maxResults}`;
    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(buildErrorMessage(response.status));
    }

    const data = await response.json();
    if (!Array.isArray(data.items)) {
      return [];
    }

    return data.items.map(normalizeVolume);
  }

  async function getBookById(volumeId) {
    const id = String(volumeId || '').trim();
    if (!id) {
      throw new Error('Chybí identifikátor knihy.');
    }

    const url = `${BASE_URL}/${encodeURIComponent(id)}`;
    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(buildErrorMessage(response.status));
    }

    const data = await response.json();
    return normalizeVolume(data);
  }

  return {
    searchBooks,
    getBookById
  };
})();

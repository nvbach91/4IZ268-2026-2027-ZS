'use strict';

App.data = (() => {
  const KINDS = {
    card: { label: 'Combat page', load: (force) => LOR.loadCards({ force }) },
    keypage: { label: 'Key page', load: (force) => LOR.loadKeyPages({ force }) },
  };
  const store = {};

  const normalize = (text) => String(text).trim().toLowerCase().replace(/’/g, "'");

  function buildIndex(items) {
    const docs = items.map((item) => ({ item, name: normalize(item.name) }));
    const fuse = window.Fuse ? new window.Fuse(docs, { keys: ['name'], threshold: 0.3, ignoreLocation: true }) : null;
    return { docs, fuse, byId: new Map(items.map((item) => [item.id, item])) };
  }

  function ensure(kind, force = false) {
    if (force || !store[kind]) {
      store[kind] = KINDS[kind].load(force).then(buildIndex).catch((error) => {
        delete store[kind];
        throw error;
      });
    }
    return store[kind];
  }

  async function search(kind, query, limit = 20) {
    const { docs, fuse, byId } = await ensure(kind);
    const text = normalize(query);
    const exactId = byId.get(query.trim()) ?? null;
    const found = new Map();
    const add = (item) => { if (found.size < limit) found.set(item.id, item); };

    if (exactId) add(exactId);
    docs.filter((doc) => doc.name === text).forEach((doc) => add(doc.item));
    if (/^\d+$/.test(text)) docs.filter((doc) => doc.item.id.startsWith(text)).forEach((doc) => add(doc.item));
    else if (fuse) fuse.search(text, { limit }).forEach((result) => add(result.item.item));
    else docs.filter((doc) => doc.name.includes(text)).forEach((doc) => add(doc.item));
    return { matches: [...found.values()], exactId };
  }

  function clearCache() {
    const { catalogKey, cardsKey, keyPagesKey, booksKey, receptionsKey } = LOR.config;
    [catalogKey, cardsKey, keyPagesKey, booksKey, receptionsKey].forEach((key) => localStorage.removeItem(key));
    Object.keys(store).forEach((kind) => delete store[kind]);
  }

  return { KINDS, search, clearCache };
})();

(() => {
  'use strict';

  const WIKI = 'https://libraryofruina.wiki.gg';
  const API = `${WIKI}/api.php`;

  const config = {
    catalogKey: 'lor:combatPages:v2',
    cardsKey: 'lor:cards:v1',
    keyPagesKey: 'lor:keypages:v1',
    booksKey: 'lor:books:v1',
    receptionsKey: 'lor:receptions:v1',
    tooltipSelector: null,
    excludeTiers: ['Passive Ability Pages'],
  };

  async function api(params) {
    const qs = new URLSearchParams({ format: 'json', formatversion: '2', origin: '*', ...params });
    const res = await fetch(`${API}?${qs}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (data.error) throw new Error(`${data.error.code}: ${data.error.info}`);
    return data;
  }
  const toDoc = (html) => new DOMParser().parseFromString(html, 'text/html');
  const abs = (src) => new URL(src, WIKI).href;

  async function getCharacterIndex() {
    const { parse } = await api({ action: 'parse', page: 'Characters', prop: 'text',
                                  disablelimitreport: '1', disableeditsection: '1' });
    const doc = toDoc(parse.text);
    const list = [];
    for (const tr of doc.querySelectorAll('table tr')) {
      const td = tr.querySelector('td');
      if (!td) continue;
      const a = [...td.querySelectorAll('a[href^="/wiki/"]')]
        .find(a => a.textContent.trim() && !a.querySelector('img') && !a.classList.contains('new'));
      if (!a) continue;
      const img = td.querySelector('img');
      list.push({
        label: a.textContent.trim(),
        page: a.getAttribute('title') || decodeURIComponent(a.getAttribute('href').slice(6)).replace(/_/g, ' '),
        thumb: img ? abs(img.getAttribute('src')) : null,
      });
    }
    return list;
  }

  async function findCombatInfo(page) {
    const { parse } = await api({ action: 'parse', page, prop: 'sections', redirects: '1' });
    const s = parse.sections.find(s => s.anchor === 'Combat_Info');
    if (!s) throw new Error(`"${parse.title}" nemá sekci Combat Info`);
    return { title: parse.title, index: s.index };
  }

  async function fetchSection(title, index, prop = 'text') {
    const { parse } = await api({ action: 'parse', page: title, section: index, prop,
                                  disablelimitreport: '1', disableeditsection: '1' });
    return parse[prop];
  }

  const LABELS = ['Stats', 'Passive Abilities', 'Drops', 'Combat Bookshelf', 'Combat Dialogue'];

  function splitByLabels(doc) {
    const root = doc.body;
    const marks = [...root.querySelectorAll('b, strong')].filter(el => LABELS.includes(el.textContent.trim()));
    const chunks = {};
    marks.forEach((el, i) => {
      const r = doc.createRange();
      r.setStartAfter(el);
      if (marks[i + 1]) r.setEndBefore(marks[i + 1]); else r.setEndAfter(root.lastChild);
      chunks[el.textContent.trim()] = r.cloneContents();
    });
    return chunks;
  }

  function tokenize(node, doc) {
    if (!node) return [];
    const w = doc.createTreeWalker(node, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
    const out = [];
    for (let n = w.nextNode(); n; n = w.nextNode()) {
      if (n.nodeType === Node.TEXT_NODE) {
        const text = n.textContent.replace(/\s+/g, ' ').trim();
        if (text) out.push({ text });
      } else if (n.tagName === 'IMG') {
        out.push({ img: n.getAttribute('alt') || '', src: n.getAttribute('src') || '' });
      }
    }
    return out;
  }

  function parseStats(tokens) {
    const s = { hp: null, stagger: null, speed: null, resist: { hp: {}, stagger: {} } };
    tokens.forEach((t, i) => {
      if (t.img === undefined) return;
      const next = tokens[i + 1]?.text ?? null;
      if (t.img === 'HPIcon.png') s.hp = parseInt(next, 10);
      else if (t.img === 'StaggerIcon.png') s.stagger = parseInt(next, 10);
      else if (t.img === 'SpeedIcon.png') s.speed = next;
      else {
        const m = t.img.match(/^(Slash|Pierce|Blunt)(Stg)?\w+Icon\.png$/);
        if (m) s.resist[m[2] ? 'stagger' : 'hp'][m[1].toLowerCase()] = next;
      }
    });
    return s;
  }

  function parsePassives(tokens) {
    const list = [];
    let p = null;
    for (const t of tokens) {
      if (t.img !== undefined && /^Skill\w*Icon\.png$/.test(t.img)) { p = { name: '', description: '' }; list.push(p); }
      else if (p && t.text) {
        if (!p.name) p.name = t.text;
        else p.description += (p.description ? ' ' : '') + t.text;
      }
    }
    return list;
  }

  function parseBookshelf(tokens) {
    const cards = [];
    let card = null, die = null, wantCost = false;
    for (const t of tokens) {
      if (t.img !== undefined) {
        if (/^Card.+Art\.png$/i.test(t.img)) {
          card = { name: '', copies: 1, cost: null, effect: '', dice: [], art: t.img, artUrl: abs(t.src) };
          cards.push(card); die = null; wantCost = false;
        } else if (card && /DiceIcon\.png$/i.test(t.img)) {
          die = { type: t.img.replace(/DiceIcon\.png$/i, ''), min: null, max: null, effect: '' };
          card.dice.push(die);
        } else if (card && t.img === 'LightIcon.png') wantCost = true;
        continue;
      }
      if (!card) continue;
      let text = t.text;
      const copies = text.match(/×\s*(\d+)/);
      if (copies) { card.copies = +copies[1]; text = text.replace(copies[0], '').trim(); }
      const range = die && die.min === null && text.match(/(\d+)\s*~\s*(\d+)/);
      if (range) { die.min = +range[1]; die.max = +range[2]; text = text.replace(range[0], '').trim(); }
      else if (wantCost && /^\d+/.test(text)) { card.cost = parseInt(text, 10); wantCost = false; text = ''; }
      if (!text || /\($/.test(text)) continue;
      if (!card.name) card.name = text;
      else if (die) die.effect = `${die.effect} ${text}`.trim();
      else card.effect = `${card.effect} ${text}`.trim();
    }
    return cards;
  }

  async function getCharacter(page) {
    const { title, index } = await findCombatInfo(page);
    const html = await fetchSection(title, index, 'text');
    const doc = toDoc(html);
    const chunks = splitByLabels(doc);
    const tok = (label) => tokenize(chunks[label], doc);
    return {
      name: title,
      sectionIndex: index,
      stats: parseStats(tok('Stats')),
      passives: parsePassives(tok('Passive Abilities')),
      drops: tok('Drops').filter(t => t.text).map(t => t.text).join(' '),
      cards: parseBookshelf(tok('Combat Bookshelf')),
      _raw: { html, labelsFound: Object.keys(chunks) },
    };
  }

  function parseDescription(cell) {
    const c = cell.cloneNode(true);
    if (config.tooltipSelector) c.querySelectorAll(config.tooltipSelector).forEach(n => n.remove());
    const out = { effect: '', dice: [], keywords: [] };
    let die = null;
    const w = cell.ownerDocument.createTreeWalker(c, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) {
      if (n.nodeType === Node.ELEMENT_NODE) {
        if (n.tagName !== 'IMG') continue;
        const alt = n.getAttribute('alt') || '';
        if (/DiceIcon\.png$/i.test(alt)) {
          die = { type: alt.replace(/DiceIcon\.png$/i, ''), min: null, max: null, effect: '' };
          out.dice.push(die);
        } else {
          const k = alt.replace(/Icon\.png$/i, '');

          if (k && !/^(Speed|Light|Melee|Ranged|MassAttack|Instant)$/i.test(k) && !out.keywords.includes(k)) out.keywords.push(k);
        }
        continue;
      }
      let text = n.textContent.replace(/\s+/g, ' ').trim();
      if (!text) continue;
      const m = die && die.min === null && text.match(/^(\d+)\s*~\s*(\d+)/);
      if (m) { die.min = +m[1]; die.max = +m[2]; text = text.slice(m[0].length).trim(); }
      if (!text) continue;
      if (die) die.effect = `${die.effect} ${text}`.trim();
      else out.effect = `${out.effect} ${text}`.trim();
    }
    out.singleUse = /single-use/i.test(out.effect);
    return out;
  }

  function parseRow(td, cols, tier) {
    const cell = (key) => (cols[key] !== undefined ? td[cols[key]] : undefined);
    const nameCell = cell('page');
    const art = nameCell.querySelector('img');
    const a = [...nameCell.querySelectorAll('a')].find(a => a.textContent.trim());
    const artFile = art?.getAttribute('alt') || '';
    const name = (a || nameCell).textContent.trim();
    const cost = parseInt(cell('cost')?.textContent, 10);
    const rangeCell = cell('range');
    return {
      id: artFile.replace(/^Card/, '').replace(/Art\.png$/i, '') || name,
      name,
      wikiPage: a && !a.classList.contains('new') ? a.getAttribute('title') : null,
      tier,
      cost: Number.isNaN(cost) ? null : cost,
      range: (rangeCell?.querySelector('img')?.getAttribute('alt') || rangeCell?.textContent.trim() || '').replace(/Icon\.png$/i, ''),
      art: artFile,
      artUrl: art ? abs(art.getAttribute('src')) : null,
      obtained: (cell('obtained')?.textContent || '').split(',').map(s => s.trim()).filter(Boolean),
      ...(cell('description') ? parseDescription(cell('description'))
                              : { effect: '', dice: [], keywords: [], singleUse: false }),
    };
  }

  function parseCatalogHtml(html) {
    const doc = toDoc(html);
    const pages = [];
    let tier = null, skipped = 0;
    for (const el of doc.querySelectorAll('h2, h3, table')) {
      if (el.tagName !== 'TABLE') { tier = (el.querySelector('.mw-headline') || el).textContent.trim(); continue; }
      const rows = [...el.querySelectorAll('tr')];
      const headRow = rows.find(r => {
        const t = [...r.children].map(c => c.textContent.trim().toLowerCase());
        return t.includes('page') && t.includes('cost');
      });
      if (!headRow) continue;
      const cols = {};
      [...headRow.children].forEach((c, i) => { cols[c.textContent.trim().toLowerCase()] = i; });
      const maxCol = Math.max(...Object.values(cols));
      for (const r of rows) {
        if (r === headRow || r.querySelector('th')) continue;
        const td = [...r.children];
        if (td.length <= maxCol) { skipped++; continue; }
        pages.push(parseRow(td, cols, tier));
      }
    }
    if (skipped) console.warn(`Přeskočeno řádků s jiným tvarem: ${skipped}`);
    return pages;
  }

  async function loadCatalog({ maxAgeMs = 24 * 3600 * 1000, force = false } = {}) {
    if (!force) {
      try {
        const c = JSON.parse(localStorage.getItem(config.catalogKey));
        if (c && Date.now() - c.savedAt < maxAgeMs) return c.pages;
      } catch {  }
    }
    const { parse } = await api({ action: 'parse', page: 'List_of_Combat_Pages', prop: 'text',
                                  disablelimitreport: '1', disableeditsection: '1' });
    const pages = parseCatalogHtml(parse.text).filter(p => !config.excludeTiers.includes(p.tier));
    try { localStorage.setItem(config.catalogKey, JSON.stringify({ savedAt: Date.now(), pages })); }
    catch (e) { console.warn('Cache se neuložila:', e.name); }
    return pages;
  }
  const clearCatalogCache = () => localStorage.removeItem(config.catalogKey);

  const getPage = (pages, name) => pages.filter(p => p.name.toLowerCase() === name.toLowerCase());

  function searchPages(pages, q = {}) {
    const has = (s, sub) => s.toLowerCase().includes(String(sub).toLowerCase());
    return pages.filter(p =>
      (!q.name    || has(p.name, q.name)) &&
      (!q.text    || has([p.name, p.effect, ...p.dice.map(d => d.effect)].join(' '), q.text)) &&
      (q.cost == null || p.cost === q.cost) &&
      (!q.tier    || p.tier === q.tier) &&
      (!q.range   || p.range === q.range) &&
      (!q.dieType || p.dice.some(d => d.type === q.dieType)) &&
      (!q.keyword || p.keywords.includes(q.keyword)) &&
      (!q.book    || p.obtained.some(b => has(b, q.book))) &&
      (q.minDice == null || p.dice.length >= q.minDice));
  }

  const summary = (list) => list.map(p => ({
    id: p.id, name: p.name, tier: p.tier, cost: p.cost, range: p.range,
    kostky: p.dice.map(d => `${d.type} ${d.min}~${d.max}`).join(' | '),
    keywords: p.keywords.join(','), obtained: p.obtained.join(', ').slice(0, 40),
  }));

  const toInt = (s) => { const n = parseInt(s, 10); return Number.isNaN(n) ? null : n; };
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

  async function fetchPageSource(title) {
    const d = await api({ action: 'query', prop: 'revisions', titles: title, rvprop: 'content', rvslots: 'main' });
    const page = d.query.pages[0];
    if (page.missing) throw new Error(`Stránka ${title} neexistuje`);
    return page.revisions[0].slots.main.content;
  }

  function parseLuaTable(src) {
    let i = src.indexOf('{');
    if (i < 0) throw new Error('V Lua zdroji není tabulka');
    const RE_WS = /\s+/y, RE_BLOCK = /--\[(=*)\[/y, RE_LONG = /\[(=*)\[/y, RE_IDENT = /[A-Za-z_]\w*/y;
    const RE_NUM = /-?(?:0[xX][0-9a-fA-F]+|(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?)/y;
    const m = (re) => { re.lastIndex = i; return re.exec(src); };
    const ESC = { n: '\n', t: '\t', r: '\r', a: '\x07', b: '\b', f: '\f', v: '\v' };
    const fail = (what) => { throw new Error(`Lua: ${what} na pozici ${i}: ${src.slice(i, i + 60)}`); };

    function ws() {
      for (;;) {
        const w = m(RE_WS); if (w) i += w[0].length;
        if (!src.startsWith('--', i)) return;
        const b = m(RE_BLOCK);
        if (b) { const end = src.indexOf(`]${b[1]}]`, i); i = end < 0 ? src.length : end + b[1].length + 2; }
        else { const nl = src.indexOf('\n', i); i = nl < 0 ? src.length : nl + 1; }
      }
    }
    function str() {
      const q = src[i++]; let out = '';
      while (i < src.length && src[i] !== q) {
        let c = src[i++];
        if (c === '\\') {
          c = src[i++];
          if (c in ESC) out += ESC[c];
          else if (/\d/.test(c)) { let n = c; while (n.length < 3 && /\d/.test(src[i])) n += src[i++]; out += String.fromCharCode(+n); }
          else out += c;
        } else out += c;
      }
      i++; return out;
    }
    function longStr() {
      const o = m(RE_LONG), close = `]${o[1]}]`;
      const end = src.indexOf(close, i + o[0].length);
      if (end < 0) fail('nedokončený dlouhý řetězec');
      const s = src.slice(i + o[0].length, end); i = end + close.length;
      return s.startsWith('\n') ? s.slice(1) : s;
    }
    function value() {
      ws();
      const c = src[i];
      if (c === '{') return table();
      if (c === '"' || c === "'") return str();
      if (c === '[' && m(RE_LONG)) return longStr();
      const n = m(RE_NUM); if (n) { i += n[0].length; return Number(n[0]); }
      const id = m(RE_IDENT);
      if (id && ['true', 'false', 'nil'].includes(id[0])) { i += id[0].length; return id[0] === 'true' ? true : id[0] === 'false' ? false : null; }
      return fail('nepodporovaný výraz');
    }
    function table() {
      i++;
      const obj = {}; let idx = 1, keyed = false;
      for (;;) {
        ws();
        if (i >= src.length) fail('nedokončená tabulka');
        if (src[i] === '}') { i++; return keyed ? obj : Object.values(obj); }
        let key;
        if (src[i] === '[' && !m(RE_LONG)) {
          keyed = true; i++; key = value(); ws();
          if (src[i++] !== ']') fail('očekáváno ]'); ws();
          if (src[i++] !== '=') fail('očekáváno =');
        } else {
          const id = m(RE_IDENT);
          if (id) {
            const save = i; i += id[0].length; ws();
            if (src[i] === '=' && src[i + 1] !== '=') { i++; key = id[0]; keyed = true; } else i = save;
          }
          if (key === undefined) key = idx++;
        }
        obj[key] = value();
        ws();
        if (src[i] === ',' || src[i] === ';') i++;
      }
    }
    return value();
  }

  const ICON_TEXT = { 'hp+': 'HP', 'stg+': 'Stagger' };
  const KNOWN_TPL = new Set(['yellow', 'red', 'green', 'blue', 'orange', 'purple', 'white', 'gold']);

  function cleanWikitext(text, out) {
    let prev;
    do {
      prev = text;
      text = text.replace(/\{\{([^{}|]+)((?:\|[^{}]*)?)\}\}/g, (_, name, rest) => {
        const args = rest ? rest.slice(1).split('|').map(s => s.trim()) : [];
        const n = name.trim().toLowerCase();
        if (n === 'tooltips') {
          const k = cap((args[0] || '').toLowerCase());
          if (k && !out.keywords.includes(k)) out.keywords.push(k);
          return k;
        }
        if (n === 'icons') return ICON_TEXT[(args[0] || '').toLowerCase()] ?? '';
        if (!KNOWN_TPL.has(n)) out.unknown.add(name.trim());
        return args[0] || '';
      });
    } while (text !== prev);
    return text
      .replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1')
      .replace(/'{2,}/g, '')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function parseBehavior(behavior) {
    const out = { effect: '', dice: [], keywords: [], unknown: new Set() };
    let die = null;
    for (const seg of String(behavior || '').split(/<br\s*\/?>/i)) {
      for (const part of seg.split(/(\{\{\s*Dice\s*\|[^{}]*\}\})/i)) {
        const d = part.match(/^\{\{\s*Dice\s*\|([^{}]*)\}\}$/i);
        if (d) {
          const [raw, min, max] = d[1].split('|').map(s => s.trim());
          const t = raw.match(/^(Atk|Def|Standby|Counter)?(\w+)$/i);
          const base = t ? (/^guard$/i.test(t[2]) ? 'Block' : t[2]) : raw;
          const standby = /^standby$/i.test(t?.[1] ?? '');
          die = { kind: t?.[1] ?? '', type: standby ? `${base}Counter` : base,
                  raw, min: toInt(min), max: toInt(max), effect: '' };
          out.dice.push(die);
          continue;
        }
        const text = cleanWikitext(part, out);
        if (!text) continue;
        if (die) die.effect = `${die.effect} ${text}`.trim();
        else out.effect = `${out.effect} ${text}`.trim();
      }
    }
    return out;
  }

  function parseListWikitext(wt) {
    const meta = {};
    let tier = null;
    for (const line of wt.split(/\r?\n/)) {
      const h = line.match(/^(={2,6})\s*(.*?)\s*\1\s*$/);
      if (h) { tier = h[2].replace(/\{\{[^{}]*\}\}/g, '').replace(/<[^>]+>/g, '').trim() || tier; continue; }
      const r = line.match(/\{\{\s*CardListRow\s*\|\s*(\d+)\s*(?:\|([^{}]*))?\}\}/i);
      if (r) {
        const fn = r[2]?.match(/Filename\s*=\s*([^|}]+)/i);
        meta[r[1]] = { tier, filename: fn ? fn[1].trim() : null };
      }
    }
    return meta;
  }

  const artFromName = (name) => 'Card' + name.replace(/’/g, "'").replace(/[ :;,]/g, '') + 'Art.png';

  function parseCardModule(luaSrc, meta = {}) {
    const data = parseLuaTable(luaSrc);
    const unknown = new Set();
    const cards = [];
    for (const [id, e] of Object.entries(data)) {
      if (!e || typeof e !== 'object') continue;
      const b = parseBehavior(e.behavior);
      b.unknown.forEach(u => unknown.add(u));
      const m = meta[id];
      const file = m?.filename ? `${m.filename.replace(/\.png$/i, '')}.png`
                 : e.art ? `${e.art}.png` : artFromName(String(e.name ?? ''));
      cards.push({
        id: String(id),
        name: String(e.name ?? '').trim(),
        rarity: e.rarity ?? '',
        tier: m?.tier ?? null,
        cost: toInt(e.cost),
        range: cap(String(e.range ?? '')),
        art: file,
        artUrl: `${WIKI}/wiki/Special:FilePath/${encodeURIComponent(file)}`,
        obtained: String(e.source ?? '').split(',').map(s => s.trim()).filter(Boolean),
        effect: b.effect,
        dice: b.dice,
        keywords: b.keywords,
        singleUse: /single-use/i.test(b.effect),
      });
    }
    cards.sort((a, b) => Number(a.id) - Number(b.id));
    return { cards, unknownTemplates: [...unknown] };
  }

  async function loadCards({ maxAgeMs = 24 * 3600 * 1000, force = false, onlyListed = false, includeExcluded = false } = {}) {
    let cards = null;
    if (!force) {
      try {
        const c = JSON.parse(localStorage.getItem(config.cardsKey));
        if (c && Date.now() - c.savedAt < maxAgeMs) cards = c.cards;
      } catch {  }
    }
    if (!cards) {
      const [lua, listWt] = await Promise.all([
        fetchPageSource('Module:CombatCardData/Data'),
        api({ action: 'parse', page: 'List_of_Combat_Pages', prop: 'wikitext' }).then(d => d.parse.wikitext),
      ]);
      const parsed = parseCardModule(lua, parseListWikitext(listWt));
      if (parsed.unknownTemplates.length) console.info('Neznámé šablony v behavior:', parsed.unknownTemplates);
      cards = parsed.cards;
      try { localStorage.setItem(config.cardsKey, JSON.stringify({ savedAt: Date.now(), cards })); }
      catch (e) { console.warn('Cache karet se neuložila:', e.name); }
    }
    return cards.filter(c => (includeExcluded || !config.excludeTiers.includes(c.tier)) && (!onlyListed || c.tier));
  }

  const RESIST = { N: 'Normal', W: 'Weak', F: 'Fatal' };
  const resistName = (c) => RESIST[c] ?? c ?? null;
  const asArray = (v) => (Array.isArray(v) ? v : (v === '' || v == null ? [] : [v]));
  const range2 = (s) => { const m = String(s ?? '').match(/^(\d+)\s*~\s*(\d+)$/); return m ? { min: +m[1], max: +m[2] } : null; };
  const unlink = (s) => String(s ?? '').replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1');
  const objEntries = (data) => Object.entries(data).filter(([, e]) => e && typeof e === 'object');
  const byNumericId = (a, b) => Number(a.id) - Number(b.id);

  function parseKeyPageModule(luaSrc) {
    return objEntries(parseLuaTable(luaSrc)).map(([id, e]) => ({
      id: String(id),
      name: String(e.name ?? '').trim(),
      hp: toInt(e.hp),
      stagger: toInt(e.stg),
      speed: range2(e.spd),
      light: toInt(e.light),
      resist: {
        hp:      { slash: resistName(e.sd), pierce: resistName(e.pd), blunt: resistName(e.bd) },
        stagger: { slash: resistName(e.ss), pierce: resistName(e.ps), blunt: resistName(e.bs) },
      },
      passives: [...String(e.passives ?? '').matchAll(/\{\{\s*Passive\s*\|\s*(\d+)\s*\}\}/gi)].map(m => m[1]),
      passivesRaw: String(e.passives ?? ''),
      icon: e.icon ?? '',
      rarity: e.rarity ?? '',
      chapter: toInt(e.chapter),
      reception: e.Reception ?? e.reception ?? '',
      sprite: e.sprite ?? '',
    })).sort(byNumericId);
  }

  function parseBookModule(luaSrc) {
    const pairs = (v) => asArray(v).map(p => ({ id: String(p[0]), count: p[1] ?? 1 }));
    return objEntries(parseLuaTable(luaSrc)).map(([id, e]) => ({
      id: String(id),
      name: String(e.name ?? '').trim(),
      icon: e.wikiicon ?? '',
      chapter: toInt(e.chapter),
      source: e.source ?? '',
      invites: e.invites ?? '',
      cards: pairs(e.cards),
      keypages: pairs(e.keypages),
    })).sort(byNumericId);
  }

  function parseReceptionModule(luaSrc) {
    const ids = (v) => asArray(v).map(String);
    return objEntries(parseLuaTable(luaSrc)).map(([name, e]) => ({
      name,
      icon: e.image ?? '',
      chapter: toInt(e.chapter),
      previous: unlink(e.previous),
      next: unlink(e.next),
      actsNum: toInt(e.acts_num),
      floors: toInt(e.floors),
      units: toInt(e.units),
      acts: asArray(e.acts).map(ids),
      inviteType: e.invite_type ?? '',
      invite: Array.isArray(e.invite) ? ids(e.invite) : (/^\d+$/.test(String(e.invite ?? '')) ? [String(e.invite)] : []),
      inviteText: typeof e.invite === 'string' && !/^\d+$/.test(e.invite) ? e.invite : '',
      dropsBooks: ids(e.drops_book),
      dropsKeypages: ids(e.drops_keypage),
      dropsCards: ids(e.drops_card),
    }));
  }

  async function loadModule(cacheKey, title, parser, { maxAgeMs = 24 * 3600 * 1000, force = false } = {}) {
    if (!force) {
      try {
        const c = JSON.parse(localStorage.getItem(cacheKey));
        if (c && Date.now() - c.savedAt < maxAgeMs) return c.data;
      } catch {  }
    }
    const data = parser(await fetchPageSource(title));
    try { localStorage.setItem(cacheKey, JSON.stringify({ savedAt: Date.now(), data })); }
    catch (e) { console.warn(`Cache ${cacheKey} se neuložila:`, e.name); }
    return data;
  }
  const loadKeyPages = (o) => loadModule(config.keyPagesKey, 'Module:KeyPageData/Data', parseKeyPageModule, o);
  const loadBooks = (o) => loadModule(config.booksKey, 'Module:BookData/Data', parseBookModule, o);
  const loadReceptions = (o) => loadModule(config.receptionsKey, 'Module:ReceptionData/Data', parseReceptionModule, o);

  async function loadGameData(o = {}) {
    const [cards, keypages, books, receptions] = await Promise.all([
      loadCards({ ...o, includeExcluded: true }), loadKeyPages(o), loadBooks(o), loadReceptions(o),
    ]);
    return { cards, keypages, books, receptions };
  }

  async function testCors() {
    if (location.origin === WIKI) {
      console.warn('Běžíte na doméně wiki – tenhle test CORS nepotvrdí. Spusťte ho z jiné domény.');
    }
    const d = await api({ action: 'query', meta: 'siteinfo' });
    console.log('API odpovídá, wiki:', d.query.general.sitename);
  }

  async function testCharacter(name = 'Finn') {
    const index = await getCharacterIndex();
    console.log(`Characters: ${index.length} řádků`, index.slice(0, 5));
    const entry = index.find(c => c.label === name || c.page === name);
    if (!entry) throw new Error(`"${name}" není v tabulce na stránce Characters`);
    console.log('Vybráno:', entry);

    const ch = await getCharacter(entry.page);
    console.log(ch);
    console.table(ch.cards.map(c => ({
      karta: c.name, kopie: c.copies, cost: c.cost,
      kostky: c.dice.map(d => `${d.type} ${d.min}~${d.max}`).join(' | '),
    })));
    if (ch._raw.labelsFound.length < LABELS.length) {
      console.warn('Nenalezeny všechny popisky sekce, nalezeno:', ch._raw.labelsFound, '-> viz ch._raw.html');
    }
    if (!ch.cards.length) throw new Error('Žádné karty – zkontrolujte ch._raw.html a názvy ikon');
    return ch;
  }

  async function testCatalog() {
    const pages = await loadCatalog({ force: true });
    console.log(`${pages.length} karet`, pages[0]);
    console.table(summary(pages.slice(0, 8)));
    console.table(summary(getPage(pages, 'Preparation')));
    console.table(summary(searchPages(pages, { keyword: 'Bleeding', tier: 'Canard' })));
    console.table(summary(searchPages(pages, { text: 'restore 1 light' })));
    console.table(summary(searchPages(pages, { book: 'Book of Finn' })));

    const seen = {};
    pages.forEach(p => (seen[p.id] ??= []).push(p));
    const dup = Object.values(seen).filter(a => a.length > 1);
    console.log(dup.length ? 'Duplicitní ID:' : 'ID jsou jedinečná', dup);
    if (!pages.length) throw new Error('Katalog je prázdný');
    return pages;
  }

  async function testJoin(name = 'Finn') {
    const pages = await loadCatalog();
    const ch = await getCharacter(name);
    const rows = ch.cards.map(c => ({
      karta: c.name, art: c.art,
      vKatalogu: pages.some(p => p.art === c.art),
    }));
    console.table(rows);
    return rows;
  }

  async function listNamespace(ns) {
    const out = [];
    let cont = null;
    do {
      const d = await api({ action: 'query', list: 'allpages', apnamespace: ns, aplimit: 'max', ...cont });
      out.push(...d.query.allpages.map(p => p.title));
      cont = d.continue ?? null;
    } while (cont);
    return out;
  }

  async function exploreSources() {
    const re = /card|page|combat|book|dice|keypage|char|enemy|reception/i;
    console.log('Module:',   (await listNamespace(828)).filter(t => re.test(t)));
    console.log('Template:', (await listNamespace(10)).filter(t => re.test(t)));
    const secs = (await api({ action: 'parse', page: 'List_of_Combat_Pages', prop: 'sections' })).parse.sections;
    const canard = secs.find(s => /canard/i.test(s.anchor));
    console.log(await fetchSection('List_of_Combat_Pages', canard.index, 'wikitext').then(t => t.slice(0, 3000)));

  }

  async function testFuse(query = 'prepration') {
    const pages = await loadCatalog();
    const { default: Fuse } = await import('https://cdn.jsdelivr.net/npm/fuse.js@7.3.0/dist/fuse.min.mjs');
    const docs = pages.map(p => ({ ...p, allEffects: [p.effect, ...p.dice.map(d => d.effect)].join(' ') }));
    const fuse = new Fuse(docs, { keys: [{ name: 'name', weight: 3 }, 'allEffects'], threshold: 0.3, includeScore: true });
    console.table(fuse.search(query).slice(0, 5)
      .map(r => ({ name: r.item.name, tier: r.item.tier, score: r.score.toFixed(3) })));
  }

  async function testModuleCards() {
    const cards = await loadCards({ force: true });
    console.log(`${cards.length} karet z modulu`, cards[0]);
    const byId = Object.fromEntries(cards.map(c => [c.id, c]));
    console.table(summary(['1', '100001', '100005', '101001', '102006'].map(id => byId[id]).filter(Boolean)));
    console.table(summary(searchPages(cards, { keyword: 'Bleed', tier: 'Canard' })));
    console.table(summary(searchPages(cards, { text: 'restore 1 light' }).slice(0, 10)));
    console.table(summary(searchPages(cards, { book: 'Book of Finn' })));
    console.log(`Bez tieru (není na stránce seznamu): ${cards.filter(c => !c.tier).length}`);
    if (!cards.length) throw new Error('Žádné karty z modulu');
    return cards;
  }

  async function testCompare() {
    const [html, mod] = await Promise.all([loadCatalog(), loadCards()]);
    const sig = (p) => p.dice.map(d => `${d.type} ${d.min}~${d.max}`).join('|');
    const byName = {};
    mod.forEach(c => (byName[c.name.toLowerCase()] ??= []).push(c));
    const missing = [], diff = [];
    let ok = 0;
    for (const h of html) {
      const cands = byName[h.name.toLowerCase()];
      if (!cands) { missing.push(h.name); continue; }
      if (cands.some(c => sig(c) === sig(h) && c.cost === h.cost)) ok++;
      else diff.push({ name: h.name, html: `${h.cost}: ${sig(h)}`, modul: cands.map(c => `${c.id} ${c.cost}: ${sig(c)}`).join(' ; ') });
    }
    console.log(`Shoda: ${ok}/${html.length}, chybí v modulu: ${missing.length}, rozdílné: ${diff.length}`);
    if (missing.length) console.log('Chybí v modulu:', missing);
    if (diff.length) console.table(diff.slice(0, 20));
    return { ok, total: html.length, missing, diff };
  }

  async function exploreMoreModules(titles = [
    'Module:KeyPageData/doc', 'Module:KeyPageData/Data',
    'Module:ReceptionData/doc', 'Module:ReceptionData/Data',
    'Module:BookData/doc', 'Module:BookData/Data',
    'Module:AssignmentData/doc', 'Module:AssignmentData/Data',
  ]) {
    for (const t of titles) {
      try {
        const s = await fetchPageSource(t);
        console.log(`\n===== ${t} (${s.length} znaků) =====\n${s.slice(0, 2500)}`);
      } catch (e) { console.warn(t, e.message); }
    }
  }

  async function testGameData() {
    const d = await loadGameData({ force: true });
    console.log(`karty ${d.cards.length}, keypages ${d.keypages.length}, knihy ${d.books.length}, recepce ${d.receptions.length}`);
    const index = (arr) => Object.fromEntries(arr.map(x => [x.id, x]));
    const cards = index(d.cards), kps = index(d.keypages), books = index(d.books);

    const book = d.books.find(b => b.name === 'Book of Finn');
    if (book) {
      console.log('Book of Finn:', book);
      console.table(book.cards.map(c => ({ id: c.id, karta: cards[c.id]?.name ?? '???', počet: c.count })));
      console.table(book.keypages.map(k => ({ id: k.id, keypage: kps[k.id]?.name ?? '???', hp: kps[k.id]?.hp,
        stagger: kps[k.id]?.stagger, speed: JSON.stringify(kps[k.id]?.speed), počet: k.count })));
    }
    const rec = d.receptions.find(r => r.name === 'Yun’s Office Rookie');
    if (rec) console.log('Recepce:', rec);

    const bad = { 'kniha → karta': [], 'kniha → keypage': [], 'recepce → kniha': [], 'recepce → keypage': [], 'recepce → karta': [] };
    d.books.forEach(b => {
      b.cards.forEach(c => { if (!cards[c.id]) bad['kniha → karta'].push(`${b.id}:${c.id}`); });
      b.keypages.forEach(k => { if (!kps[k.id]) bad['kniha → keypage'].push(`${b.id}:${k.id}`); });
    });
    d.receptions.forEach(r => {
      [...r.invite, ...r.dropsBooks].forEach(id => { if (!books[id]) bad['recepce → kniha'].push(`${r.name}:${id}`); });
      r.dropsKeypages.forEach(id => { if (!kps[id]) bad['recepce → keypage'].push(`${r.name}:${id}`); });
      r.dropsCards.forEach(id => { if (!cards[id]) bad['recepce → karta'].push(`${r.name}:${id}`); });
    });
    console.table(Object.entries(bad).map(([vazba, arr]) => ({ vazba, chybějících: arr.length, příklady: arr.slice(0, 5).join(', ') })));
    if (!d.keypages.length || !d.books.length || !d.receptions.length) throw new Error('Některý modul se nenačetl');
    return d;
  }

  async function exploreUnits(titles = [
    'Template:ReceptionUnitTab', 'Template:ReceptionUnit', 'Template:ReceptionUnitEnemyDeck',
    'Template:Enemydeck', 'Template:CombatCharacterInfo', 'Template:PassiveData', 'Template:KPStats',
  ]) {
    for (const t of titles) {
      try {
        const s = await fetchPageSource(t);
        console.log(`\n===== ${t} (${s.length} znaků) =====\n${s.slice(0, 3000)}`);
      } catch (e) { console.warn(t, e.message); }
    }
  }

  async function diagnoseCards() {
    const cards = await loadCards({ includeExcluded: true });
    console.table(summary(cards.filter(c => /smash|test run/i.test(c.name))));
    const src = await fetchPageSource('Module:CombatCardData/Data');
    const icons = {};
    for (const m of src.matchAll(/\{\{\s*Icons\s*\|[^{}]*\}\}/gi)) icons[m[0]] = (icons[m[0]] ?? 0) + 1;
    console.log('Použití {{Icons|…}} v modulu karet:', icons);
  }

  async function runTests() {
    const steps = [
      ['1 CORS / dostupnost API', testCors],
      ['2 Postava (Finn)', testCharacter],
      ['3 Katalog karet (HTML)', testCatalog],
      ['4 Karty z Lua modulu', testModuleCards],
      ['5 Porovnání HTML × modul', testCompare],
      ['6 Keypages, knihy, recepce', testGameData],
      ['7 Propojení postava ↔ katalog', testJoin],
    ];
    const results = [];
    for (const [label, fn] of steps) {
      console.group(label);
      try { await fn(); results.push({ test: label, výsledek: 'OK' }); }
      catch (e) { console.error(e); results.push({ test: label, výsledek: `CHYBA: ${e.message}` }); }
      console.groupEnd();
    }
    console.table(results);
    return results;
  }

  globalThis.LOR = {
    config, WIKI, API,
    api, toDoc, abs,
    getCharacterIndex, findCombatInfo, fetchSection, getCharacter,
    parseStats, parsePassives, parseBookshelf,
    parseDescription, parseRow, parseCatalogHtml, loadCatalog, clearCatalogCache,
    getPage, searchPages, summary,
    listNamespace, fetchPageSource,
    parseLuaTable, parseBehavior, parseListWikitext, parseCardModule, loadCards,
    parseKeyPageModule, parseBookModule, parseReceptionModule,
    loadModule, loadKeyPages, loadBooks, loadReceptions, loadGameData,
    testCors, testCharacter, testCatalog, testModuleCards, testCompare, testGameData, testJoin,
    exploreSources, exploreMoreModules, exploreUnits, diagnoseCards, testFuse, runTests,
  };
})();

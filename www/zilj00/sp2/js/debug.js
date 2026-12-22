'use strict';

App.screens.debug = (() => {
  const PRESETS = {
    card: [['1', 'Evade'], ['100001', 'Dodge and Strike'], ['100002', 'Thrust'], ['100003', 'Wallop'],
      ['102003', 'Struggle'], ['102006', 'Preparation'], ['101001', 'Great split']],
    keypage: [['200004', 'Finn’s Page']],
  };
  const RESIST_TYPES = ['slash', 'pierce', 'blunt'];
  const $ui = {};

  const el = (tag, className, text) => {
    const $node = $(`<${tag}>`);
    if (className) $node.addClass(className);
    if (text !== undefined && text !== null) $node.text(text);
    return $node;
  };
  const props = (pairs) => el('dl', 'props').append(...pairs.flatMap(([label, value]) =>
    [el('dt', '', label), el('dd', '', value === '' || value == null ? '–' : value)]));
  const currentKind = () => $ui.form.find('[name="kind"]:checked').val();
  const setStatus = (text, isError = false) => $ui.status.text(text).toggleClass('status--error', isError);

  function renderCard(card) {
    const dice = card.dice.map((die) => {
      const typeClass = String(die.type).toLowerCase().replace(/[^a-z]/g, '');
      return el('li', `dice dice--${typeClass}`).append(
        el('strong', '', `${die.type} ${die.min ?? '?'}~${die.max ?? '?'}`),
        el('span', '', die.effect ? ` – ${die.effect}` : ''));
    });
    const $art = el('img', 'detail__art').attr({ src: card.artUrl, alt: card.name, loading: 'lazy' })
      .on('error', (event) => $(event.currentTarget).replaceWith(el('p', 'note', `Obrázek se nenačetl: ${card.art}`)));
    return [
      el('h3', '', `${card.name} `).append(el('small', '', `#${card.id}`)),
      $art,
      props([['Tier', card.tier], ['Rarity', card.rarity], ['Cost', card.cost], ['Range', card.range],
        ['Keywords', card.keywords.join(', ')], ['Single use', card.singleUse ? 'ano' : 'ne'],
        ['Obtained', card.obtained.join(', ')]]),
      el('p', 'detail__effect', card.effect),
      el('ul', 'dice-list').append(...dice),
    ];
  }

  function renderKeyPage(page) {
    const rows = RESIST_TYPES.map((type) => el('tr').append(
      el('th', '', type), el('td', '', page.resist.hp[type]), el('td', '', page.resist.stagger[type])));
    return [
      el('h3', '', `${page.name} `).append(el('small', '', `#${page.id}`)),
      props([['HP', page.hp], ['Stagger', page.stagger], ['Speed', page.speed ? `${page.speed.min}~${page.speed.max}` : null],
        ['Light', page.light], ['Rarity', page.rarity], ['Chapter', page.chapter], ['Reception', page.reception],
        ['Icon', page.icon], ['Passive ID', page.passives.join(', ')]]),
      el('table', 'resist').append(
        el('caption', '', 'Odolnosti'),
        el('thead').append(el('tr').append(el('th'), el('th', '', 'HP'), el('th', '', 'Stagger'))),
        el('tbody').append(...rows)),
    ];
  }

  function showDetail(kind, item) {
    const parts = kind === 'card' ? renderCard(item) : renderKeyPage(item);
    const $raw = el('details', 'detail__raw').append(el('summary', '', 'Surová data (JSON)'), el('pre', '', JSON.stringify(item, null, 2)));
    $ui.detail.empty().append(...parts, $raw).prop('hidden', false);
  }

  function showList(kind, matches) {
    const items = matches.map((item) => el('li').append(
      el('button', 'btn btn--small', `#${item.id} ${item.name}`).attr('type', 'button').on('click', () => showDetail(kind, item))));
    $ui.results.empty().append(...items);
  }

  async function lookup(kind, query) {
    const text = query.trim();
    if (!text) {
      setStatus('Zadej ID nebo název.', true);
      return;
    }
    $ui.submit.prop('disabled', true);
    App.setLoading(true, `Načítám data: ${App.data.KINDS[kind].label}…`);
    const started = performance.now();
    try {
      const { matches, exactId } = await App.data.search(kind, text);
      const ms = Math.round(performance.now() - started);
      showList(kind, matches);
      $ui.detail.prop('hidden', true).empty();
      if (!matches.length) {
        setStatus(`Nic nenalezeno (${ms} ms).`, true);
      } else if (exactId || matches.length === 1) {
        showDetail(kind, exactId ?? matches[0]);
        setStatus(`Načteno (${ms} ms).`);
      } else {
        setStatus(`Nalezeno ${matches.length} výsledků (${ms} ms), vyber jeden.`);
      }
    } catch (error) {
      console.error(error);
      setStatus(`Načtení selhalo: ${error.message}`, true);
    } finally {
      App.setLoading(false);
      $ui.submit.prop('disabled', false);
    }
  }

  function renderPresets() {
    const chips = PRESETS[currentKind()].map(([id, label]) =>
      el('li').append(el('button', 'chip', `${label} (#${id})`).attr({ type: 'button', 'data-id': id })));
    $ui.presets.empty().append(...chips);
  }

  function init() {
    $ui.form = $('#debug-form');
    $ui.query = $('#debug-query');
    $ui.submit = $ui.form.find('[type="submit"]');
    $ui.status = $('#debug-status');
    $ui.results = $('#debug-results');
    $ui.detail = $('#debug-detail');
    $ui.presets = $('#debug-presets');

    $ui.form.on('submit', (event) => {
      event.preventDefault();
      lookup(currentKind(), $ui.query.val());
    });
    $ui.form.on('change', '[name="kind"]', () => {
      renderPresets();
      $ui.results.empty();
      $ui.detail.prop('hidden', true);
      setStatus('');
    });
    $ui.presets.on('click', '.chip', (event) => {
      const id = $(event.currentTarget).attr('data-id');
      $ui.query.val(id);
      lookup(currentKind(), id);
    });
    $('#debug-clear-cache').on('click', () => {
      App.data.clearCache();
      setStatus('Cache smazána, data se příště znovu stáhnou z wiki.');
    });
    renderPresets();
  }

  return { init };
})();

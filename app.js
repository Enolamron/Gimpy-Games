'use strict';

(() => {
  const { games, button, element, pick } = Playroom;
  const { catalog: lineup, portrait } = GimpyTheme;
  const featured = ['letterbox', 'bricks', 'wild', 'memory', 'dice', 'sudoku'];
  const catalog = [...featured.map(id => lineup.find(item => item.id === id)), ...lineup.filter(item => !featured.includes(item.id))];

  const iconPaths = {
    grid: '<rect x="3.5" y="3.5" width="6.5" height="6.5" rx="1.2"/><rect x="14" y="3.5" width="6.5" height="6.5" rx="1.2"/><rect x="3.5" y="14" width="6.5" height="6.5" rx="1.2"/><rect x="14" y="14" width="6.5" height="6.5" rx="1.2"/>',
    heart: '<path d="M20.5 5.5a4.6 4.6 0 0 0-6.5 0L12 7.4 10 5.5A4.6 4.6 0 0 0 3.5 12L12 20l8.5-8a4.6 4.6 0 0 0 0-6.5Z"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5v5l3 1.8"/>',
    search: '<circle cx="10.5" cy="10.5" r="6"/><path d="m15 15 4.5 4.5"/>',
    arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
    back: '<path d="M20 12H5m6-6-6 6 6 6"/>',
    random: '<path d="M3 7h3c4 0 7 10 11 10h4m-3-3 3 3-3 3M3 17h3c1.6 0 3-1.5 4-3m4-4c1-1.5 2.2-3 4-3h3m-3-3 3 3-3 3"/>',
    reset: '<path d="M4.5 11a7.5 7.5 0 1 1 2 6m-2-12v6h6"/>',
    help: '<circle cx="12" cy="12" r="8.5"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 .8-1 1.7m0 2.8h.01"/>',
    chevron: '<path d="m9 6 6 6-6 6"/>',
    logic: '<path d="M5 4h14v16H5zM5 10h14M10 4v16m5-10v10"/>',
    word: '<path d="m4 18 5-12 5 12M6 14h6m4-2h4m-2-2v4"/>',
    cards: '<rect x="8" y="5" width="11" height="15" rx="2" transform="rotate(12 13 12)"/><path d="M6 17 4 6a2 2 0 0 1 1.5-2.3l8-1.3"/>',
    board: '<circle cx="8" cy="8" r="3"/><circle cx="16" cy="16" r="3"/><path d="M16 5v6m-3-3h6M8 13v6m-3-3h6"/>',
    arcade: '<path d="m13 3-8 11h6l-1 7 9-11h-6l1-7z"/>',
    dice: '<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M8 8h.01M16 8h.01M12 12h.01M8 16h.01M16 16h.01" stroke-width="2.8"/>',
    trophy: '<path d="M8 4h8v6a4 4 0 0 1-8 0V4Zm0 2H4v2a4 4 0 0 0 4 4m8-6h4v2a4 4 0 0 1-4 4m-4 2v5m-4 1h8"/>',
  };

  function icon(name) {
    return `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${iconPaths[name]}</svg>`;
  }

  const categoryIcons = { All: 'grid', Arcade: 'arcade', Word: 'word', Cards: 'cards', Dice: 'dice', Logic: 'logic', Board: 'board' };
  const main = document.querySelector('#main');
  const search = document.querySelector('#search');
  const nav = document.querySelector('#main-nav');
  const announce = document.querySelector('#announcement');
  document.querySelector('#search-icon').innerHTML = icon('search');
  const storageKey = 'gimpy.games.1';
  let saved;
  try { saved = JSON.parse(localStorage.getItem(storageKey)); } catch { saved = null; }
  const state = {
    favorites: Array.isArray(saved?.favorites) ? saved.favorites : [],
    recent: Array.isArray(saved?.recent) ? saved.recent : [],
    best: saved?.best || {}, category: 'All', page: 'library', cleanup: null,
  };

  function persist() {
    try { localStorage.setItem(storageKey, JSON.stringify({ favorites: state.favorites, recent: state.recent, best: state.best })); } catch {}
  }

  function imageFor(item) {
    const frame = element('div', 'game-cover');
    const art = element('img');
    art.src = item.cover;
    art.alt = '';
    art.loading = catalog.indexOf(item) < 6 ? 'eager' : 'lazy';
    art.decoding = 'async';
    frame.append(art, element('span', 'cover-place', item.world));
    return frame;
  }

  function favoriteButton(item) {
    const control = button('', () => {
      const active = !state.favorites.includes(item.id);
      state.favorites = active ? [...state.favorites, item.id] : state.favorites.filter(id => id !== item.id);
      persist();
      update();
      announce.textContent = active ? `${item.name} added to favorites.` : `${item.name} removed from favorites.`;
      if (state.page === 'favorites') renderList();
    }, { className: 'favorite-button' });
    control.innerHTML = icon('heart');
    function update() {
      const active = state.favorites.includes(item.id);
      control.setAttribute('aria-pressed', active);
      control.setAttribute('aria-label', `${active ? 'Remove' : 'Add'} ${item.name} ${active ? 'from' : 'to'} favorites`);
      control.title = active ? 'Remove from favorites' : 'Add to favorites';
    }
    update();
    return control;
  }

  function gameCard(item) {
    const card = element('article', 'game-card');
    card.style.setProperty('--accent', item.accent);
    const link = element('a', 'game-link');
    link.href = `#game/${item.id}`;
    const body = element('div', 'game-card-body');
    const title = element('h3', '', item.name);
    const tag = element('span', 'category-tag', item.type);
    const arrow = element('span', 'card-arrow');
    arrow.innerHTML = icon('arrow');
    arrow.setAttribute('aria-hidden', 'true');
    body.append(tag, title, arrow);
    link.append(imageFor(item), body);
    card.append(link, favoriteButton(item));
    return card;
  }

  function renderList() {
    const list = document.querySelector('#game-grid');
    if (!list) return;
    const query = search.value.trim().toLowerCase();
    let items = catalog;
    if (state.page === 'favorites') items = catalog.filter(item => state.favorites.includes(item.id));
    if (state.page === 'recent') items = state.recent.map(id => catalog.find(item => item.id === id)).filter(Boolean);
    if (state.page === 'library' && state.category !== 'All') items = items.filter(item => item.category === state.category);
    if (query) items = items.filter(item => `${item.name} ${item.category} ${item.type} ${item.world} ${item.description} ${item.id === 'letterbox' ? 'wordle letterbox' : ''} ${item.id === 'tile-words' ? 'scrabble' : ''} ${item.id === 'wild' ? 'uno' : ''} ${item.id === 'dice' ? 'yahtzee yatzee' : ''}`.toLowerCase().includes(query));
    document.querySelector('#result-count').textContent = `${items.length} ${items.length === 1 ? 'game' : 'games'}`;
    if (items.length) list.replaceChildren(...items.map(gameCard));
    else {
      const empty = element('div', 'empty-state');
      const title = query ? 'No games found' : state.page === 'favorites' ? 'Your favorites will appear here' : 'Your recently played games will appear here';
      const detail = query ? 'Try another game name or category.' : state.page === 'favorites' ? 'Tap the heart on any game to save it.' : 'Pick any game from the library to get started.';
      empty.append(element('h3', '', title), element('p', '', detail));
      list.replaceChildren(empty);
    }
  }

  function renderLibrary() {
    if (state.page === 'library') {
      const hero = element('section', 'hero');
      hero.innerHTML = '<div class="hero-art" aria-hidden="true"></div><div class="hero-content"><p class="hero-label"><span aria-hidden="true">✦</span> Gimpy Realms</p><h1>Gimpy <em>Games</em></h1><p class="hero-description">Twenty games. A tavern full of monsters. Pull up a stool.</p></div>';
      const surprise = button('', () => { location.hash = `game/${pick(catalog).id}`; }, { className: 'surprise' });
      surprise.innerHTML = `${icon('dice')} Surprise me`;
      hero.querySelector('.hero-content').append(surprise);
      main.append(hero);
    }
    const section = element('section', 'library-section');
    const heading = element('div', 'section-heading');
    const title = state.page === 'library' ? 'Pick a game' : state.page === 'favorites' ? 'Favorites' : 'Recently played';
    const count = element('span', 'result-count');
    count.id = 'result-count';
    count.setAttribute('aria-live', 'polite');
    heading.append(element(state.page === 'library' ? 'h2' : 'h1', '', title), count);
    section.append(heading);
    if (state.page === 'library') {
      const filters = element('div', 'filters');
      filters.setAttribute('aria-label', 'Game categories');
      Object.entries(categoryIcons).forEach(([category, symbol]) => {
        const filter = button('', () => {
          state.category = category;
          search.value = '';
          for (const entry of filters.children) entry.setAttribute('aria-pressed', entry === filter);
          renderList();
        }, { className: 'filter', pressed: state.category === category });
        filter.innerHTML = `${icon(symbol)} ${category === 'All' ? 'All games' : category}`;
        filters.append(filter);
      });
      section.append(filters);
    }
    const list = element('div', 'game-grid');
    list.id = 'game-grid';
    section.append(list);
    main.append(section);
    renderList();
  }

  function ruleExample(example) {
    const figure = element('figure', 'rules-example');
    figure.append(element('h3', '', example.title));
    for (const [label, cells] of example.rows) {
      const row = element('div', 'rules-demo-row');
      if (label) row.append(element('span', 'rules-demo-label', label));
      const strip = element('div', 'rules-demo-strip');
      strip.style.setProperty('--demo-columns', cells.length);
      for (const cell of cells) {
        const [value, kind] = Array.isArray(cell) ? cell : [cell];
        const tile = element('span', 'rules-demo-cell', value);
        if (kind) tile.dataset.kind = kind;
        strip.append(tile);
      }
      row.append(strip);
      figure.append(row);
    }
    const caption = element('figcaption', '', example.caption);
    figure.append(caption);
    return figure;
  }

  function makeRules(item) {
    const guide = GimpyRules[item.id];
    const dialog = element('dialog', 'rules-dialog');
    dialog.setAttribute('aria-labelledby', 'rules-label rules-title');
    const header = element('header', 'rules-header');
    const heading = element('div');
    const label = element('p', 'rules-label', 'How to play');
    label.id = 'rules-label';
    const title = element('h2', '', item.name);
    title.id = 'rules-title';
    heading.append(label, title);
    const close = button('×', () => dialog.close(), { className: 'control rules-close', label: 'Close rules' });
    close.autofocus = true;
    header.append(heading, close);

    const content = element('div', 'rules-content');
    content.tabIndex = 0;
    content.setAttribute('role', 'region');
    content.setAttribute('aria-label', 'Instructions');
    const goal = element('section', 'rules-goal');
    goal.append(element('h3', '', 'Goal'), element('p', '', guide.goal));
    const steps = element('ol', 'rules-steps');
    for (const [instruction, detail] of guide.steps) {
      const step = element('li');
      step.append(element('strong', '', instruction), element('p', '', detail));
      steps.append(step);
    }
    content.append(goal, element('h3', '', 'First moves'), steps);
    if (guide.example) content.append(ruleExample(guide.example));
    if (guide.notes?.length) {
      const notes = element('ul', 'rules-notes');
      notes.append(...guide.notes.map(text => element('li', '', text)));
      content.append(element('h3', '', 'Good to know'), notes);
    }
    const footer = element('footer', 'rules-footer');
    footer.append(button('Back to game', () => dialog.close(), { className: 'control primary' }));
    dialog.append(header, content, footer);
    return { dialog, content };
  }

  function renderGame(item) {
    state.recent = [item.id, ...state.recent.filter(id => id !== item.id)];
    persist();
    const game = element('section', 'game-page');
    game.dataset.game = item.id;
    game.style.setProperty('--accent', item.accent);
    game.style.setProperty('--world-art', `url('${item.cover}')`);
    const back = element('a', 'back-link');
    back.href = '#library';
    back.innerHTML = `${icon('back')} All games`;
    const heading = element('div', 'play-heading');
    const name = element('div');
    name.className = 'play-name';
    name.append(element('span', 'category-tag', `${item.world}  /  ${item.type}`), element('h1', '', item.name), element('p', '', item.description));
    const guide = element('img', 'game-guide');
    guide.src = portrait(item.portrait);
    guide.alt = '';
    heading.append(name, guide, favoriteButton(item));

    const panel = element('div', 'game-panel');
    const toolbar = element('div', 'game-toolbar');
    const status = element('p', 'game-status');
    status.setAttribute('role', 'status');
    const actions = element('div', 'game-actions');
    const reset = button('', () => start(true), { className: 'control quiet' });
    reset.innerHTML = `${icon('reset')} New game`;
    const { dialog: rules, content: rulesContent } = makeRules(item);
    const help = button('', () => {
      rules.showModal();
      rulesContent.scrollTop = 0;
      rules.dispatchEvent(new Event('rules-open'));
    }, { className: 'control quiet', label: 'How to play' });
    help.innerHTML = `${icon('help')} Rules`;
    actions.append(help, reset);
    if (GimpyOnline.canPlay(item.id)) {
      const multiplayer = element('a', 'control primary', 'Multiplayer');
      multiplayer.href = `#room/${item.id}`;
      actions.append(multiplayer);
      toolbar.classList.add('multiplayer-toolbar');
    }
    toolbar.append(status, actions);
    const body = element('div', 'game-stage');
    const best = element('div', 'best-score');
    const score = element('form', 'score-submit');
    score.hidden = true;
    function start(focus = false) {
      state.cleanup?.();
      body.replaceChildren();
      body.tabIndex = -1;
      status.classList.remove('success');
      status.textContent = '';
      score.hidden = true;
      score.replaceChildren();
      const lifetime = new AbortController();
      const timers = new Set();
      let pausedAt = null;
      let pauseDuration = 0;
      const clock = () => (pausedAt ?? performance.now()) - pauseDuration;
      function schedule(timer) {
        timer.handle = setTimeout(() => {
          timers.delete(timer);
          timer.callback();
        }, Math.max(0, timer.due - clock()));
      }
      rules.addEventListener('rules-open', () => {
        if (pausedAt !== null) return;
        pausedAt = performance.now();
        for (const timer of timers) clearTimeout(timer.handle);
      }, { signal: lifetime.signal });
      rules.addEventListener('close', () => {
        if (pausedAt === null || rules.open) return;
        pauseDuration += performance.now() - pausedAt;
        pausedAt = null;
        timers.forEach(schedule);
      }, { signal: lifetime.signal });
      const context = {
        body,
        now: clock,
        onRulesOpen(handler) {
          rules.addEventListener('rules-open', handler, { signal: lifetime.signal });
        },
        status(message, win = false) {
          status.textContent = message;
          status.classList.toggle('success', win);
        },
        score(score) {
          if (score > (state.best[item.id] || 0)) {
            state.best[item.id] = score;
            best.textContent = `Best score: ${score}`;
            persist();
          }
        },
        finishScore(points) {
          if (!GimpyOnline.scoreGames.includes(item.id)) return;
          score.hidden = false;
          GimpyOnline.scoreForm(score, item.id, points, lifetime.signal);
        },
        clearFinishedScore() {
          score.hidden = true;
          score.replaceChildren();
        },
        key(handler) {
          document.addEventListener('keydown', event => {
            if (rules.open || event.target.closest?.('input, select, textarea, [contenteditable]')) return;
            handler(event);
          }, { signal: lifetime.signal });
        },
        later(callback, time) {
          const timer = { callback, due: clock() + time };
          timers.add(timer);
          if (pausedAt === null) schedule(timer);
        },
      };
      best.textContent = state.best[item.id] ? `Best score: ${state.best[item.id]}` : '';
      const stopGame = games[item.id](context);
      state.cleanup = () => {
        lifetime.abort();
        for (const timer of timers) clearTimeout(timer.handle);
        if (rules.open) rules.close();
        stopGame?.();
      };
      if (focus) body.focus();
    }
    panel.append(toolbar, body, best, score, rules);
    game.append(back, heading, panel);
    main.append(game);
    start();
  }

  function route() {
    state.cleanup?.();
    state.cleanup = null;
    const path = location.hash.slice(1);
    const [section, id, room, extra] = path.split('/');
    const item = !extra && (section === 'game' && !room || section === 'room' && GimpyOnline.canPlay(id)) ?
      catalog.find(game => game.id === id) : null;
    state.page = item ? 'game' : section === 'scores' ? 'scores' : ['favorites', 'recent'].includes(path) ? path : 'library';
    document.body.dataset.page = state.page;
    main.replaceChildren();
    nav.replaceChildren();
    [['library', 'grid', 'Games'], ['favorites', 'heart', 'Favorites'], ['recent', 'clock', 'Recent'], ['scores', 'trophy', 'Scores']].forEach(([page, symbol, label]) => {
      const link = element('a', 'nav-link');
      link.href = `#${page}`;
      link.innerHTML = `${icon(symbol)}<span>${label}</span>`;
      if (state.page === page || (page === 'library' && item)) link.setAttribute('aria-current', 'page');
      link.addEventListener('click', () => {
        search.value = '';
        if (page === 'library') state.category = 'All';
        if (state.page === page) renderList();
        updateFilters();
      });
      nav.append(link);
    });
    document.title = item ? `${item.name} — Gimpy Games` : 'Gimpy Games — Gimpy Realms';
    if (item) {
      search.value = '';
      if (section === 'room') state.cleanup = GimpyOnline.roomPage(main, item, room);
      else renderGame(item);
    } else if (state.page === 'scores') state.cleanup = GimpyOnline.leaderboard(main, catalog, state.best);
    else renderLibrary();
  }

  search.addEventListener('input', () => {
    state.category = 'All';
    updateFilters();
    if (state.page === 'game' || state.page === 'scores') location.hash = 'library';
    else renderList();
  });
  function updateFilters() {
    document.querySelectorAll('.filter').forEach((filter, index) => {
      filter.setAttribute('aria-pressed', Object.keys(categoryIcons)[index] === state.category);
    });
  }
  document.addEventListener('keydown', event => {
    if (event.key === '/' && search.getClientRects().length && !event.target.closest?.('input, textarea, select, [contenteditable]') && !document.querySelector('dialog[open]')) {
      event.preventDefault();
      search.focus();
    }
  });
  document.querySelector('.skip-link').addEventListener('click', event => { event.preventDefault(); main.focus(); });
  window.addEventListener('hashchange', () => {
    route();
    window.scrollTo(0, 0);
    if (document.activeElement !== search) main.focus({ preventScroll: true });
  });
  route();
})();

'use strict';

window.Playroom = (() => {
  const games = {};

  function shuffle(items, random = Math.random) {
    const copy = [...items];
    for (let index = copy.length - 1; index > 0; index--) {
      const other = Math.floor(random() * (index + 1));
      [copy[index], copy[other]] = [copy[other], copy[index]];
    }
    return copy;
  }

  function pick(items, random = Math.random) {
    return items[Math.floor(random() * items.length)];
  }

  function seededRandom(seed) {
    let state = seed >>> 0;
    return () => {
      state = (state + 0x6D2B79F5) >>> 0;
      let value = Math.imul(state ^ state >>> 15, state | 1);
      value ^= value + Math.imul(value ^ value >>> 7, value | 61);
      return ((value ^ value >>> 14) >>> 0) / 4294967296;
    };
  }

  function mount(id, body, { rules, status, score = () => {}, finishScore, clearFinishedScore, seed }) {
    const lifetime = new AbortController();
    const { signal } = lifetime;
    const timers = new Set();
    let pausedAt = null;
    let pauseDuration = 0;
    const now = () => (pausedAt ?? performance.now()) - pauseDuration;

    function schedule(timer) {
      timer.handle = setTimeout(() => {
        timers.delete(timer);
        timer.callback();
      }, Math.max(0, timer.due - now()));
    }

    rules?.addEventListener('rules-open', () => {
      if (pausedAt !== null) return;
      pausedAt = performance.now();
      for (const timer of timers) clearTimeout(timer.handle);
    }, { signal });
    rules?.addEventListener('close', () => {
      if (pausedAt === null || rules.open) return;
      pauseDuration += performance.now() - pausedAt;
      pausedAt = null;
      timers.forEach(schedule);
    }, { signal });

    const stop = games[id]({
      body,
      now,
      random: seed === undefined ? Math.random : seededRandom(seed),
      challenge: seed !== undefined,
      status,
      score,
      finishScore: points => finishScore?.(points, signal),
      clearFinishedScore,
      onRulesOpen(handler) { rules?.addEventListener('rules-open', handler, { signal }); },
      key(handler) {
        document.addEventListener('keydown', event => {
          if (rules?.open || event.target.closest?.('input, select, textarea, [contenteditable]')) return;
          handler(event);
        }, { signal });
      },
      later(callback, time) {
        const timer = { callback, due: now() + time };
        timers.add(timer);
        if (pausedAt === null) schedule(timer);
      },
    });
    return () => {
      lifetime.abort();
      for (const timer of timers) clearTimeout(timer.handle);
      if (rules?.open) rules.close();
      stop?.();
    };
  }

  function grid(width, height, make) {
    return Array.from({ length: width * height }, (_, index) =>
      make(index, Math.floor(index / width), index % width));
  }

  function button(label, action, options = {}) {
    const element = document.createElement('button');
    element.type = 'button';
    element.textContent = label;
    element.className = options.className || 'control';
    element.disabled = options.disabled || false;
    if (options.label) element.setAttribute('aria-label', options.label);
    if (options.pressed !== undefined) element.setAttribute('aria-pressed', options.pressed);
    if (action) element.addEventListener('click', action);
    return element;
  }

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function surface(context, columns, className) {
    const board = element('div', `board ${className || ''}`);
    board.style.setProperty('--columns', columns);
    context.body.append(board);
    return board;
  }

  function controls(context, ...children) {
    const group = element('div', 'controls');
    group.append(...children);
    context.body.append(group);
    return group;
  }

  const arrows = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };

  function directionPad(context, action) {
    const directions = [['↑', 'ArrowUp'], ['←', 'ArrowLeft'], ['↓', 'ArrowDown'], ['→', 'ArrowRight']];
    return controls(context, ...directions.map(([symbol, key]) => button(symbol, () => action(key), {
      className: 'control direction-button', label: `Move ${key.slice(5).toLowerCase()}`,
    })));
  }

  function swipe(node, action) {
    let start;
    node.addEventListener('pointerdown', event => {
      if (event.button === 0) start = [event.clientX, event.clientY];
    });
    node.addEventListener('pointercancel', () => { start = null; });
    node.addEventListener('pointerup', event => {
      if (!start) return;
      const [x, y] = [event.clientX - start[0], event.clientY - start[1]];
      start = null;
      if (Math.max(Math.abs(x), Math.abs(y)) < 24) return;
      action(Math.abs(x) > Math.abs(y) ? (x > 0 ? 'ArrowRight' : 'ArrowLeft') : (y > 0 ? 'ArrowDown' : 'ArrowUp'));
    });
  }

  return { games, shuffle, pick, grid, button, element, surface, controls, arrows, directionPad, swipe, mount };
})();

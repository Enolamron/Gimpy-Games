'use strict';

window.Playroom = (() => {
  const games = {};

  function shuffle(items) {
    const copy = [...items];
    for (let index = copy.length - 1; index > 0; index--) {
      const other = Math.floor(Math.random() * (index + 1));
      [copy[index], copy[other]] = [copy[other], copy[index]];
    }
    return copy;
  }

  function pick(items) {
    return items[Math.floor(Math.random() * items.length)];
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

  function cardDeck() {
    return shuffle(['♠', '♥', '♣', '♦'].flatMap(suit =>
      Array.from({ length: 13 }, (_, index) => ({ suit, rank: index + 1 }))));
  }

  const cardRank = rank => ({ 1: 'A', 11: 'J', 12: 'Q', 13: 'K' })[rank] || String(rank);
  const isRed = card => card.suit === '♥' || card.suit === '♦';

  function playingCard(card, action, { hidden = false, selected = false, label } = {}) {
    const face = button('', action, {
      className: `playing-card${hidden ? ' card-back' : ''}${selected ? ' selected' : ''}${!hidden && isRed(card) ? ' red' : ''}`,
      label: label || (hidden ? 'Face-down card' : `${cardRank(card.rank)} ${card.suit}`),
    });
    if (!hidden) {
      const clan = { '♠': 'gravegob', '♥': 'emberimp', '♣': 'goozle', '♦': 'droplurk' }[card.suit];
      const illustration = element('img', 'card-portrait');
      illustration.src = GimpyTheme.portrait(clan);
      illustration.alt = '';
      illustration.draggable = false;
      face.append(illustration, element('span', 'card-corner', `${cardRank(card.rank)}${card.suit}`), element('span', 'card-suit', card.suit));
    }
    return face;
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

  return { games, shuffle, pick, grid, button, element, surface, controls, cardDeck, cardRank, isRed, playingCard, arrows, directionPad, swipe };
})();

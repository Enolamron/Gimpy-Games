'use strict';

window.GimpyDeck = (() => {
  const { button, element, shuffle } = Playroom;
  const suits = [
    { id: 'elk', name: 'Elk', faction: 'good', royalty: ['Cenari Knight', 'Cenari Queen', 'Elk King'] },
    { id: 'shield', name: 'Knot Shield', faction: 'good', royalty: ['Myrthin Prince', 'Myrthin Queen', 'Myrthin King'] },
    { id: 'skull', name: 'Engraved Skull', faction: 'evil', royalty: ['Bonkbone', 'Bone Queen', 'Gravegob'] },
    { id: 'spider', name: 'Spider', faction: 'evil', royalty: ['Silk Prince', 'Silk Queen', 'Silk King'] },
  ];
  const ranks = { 1: 'Ace', 11: 'Jack', 12: 'Queen', 13: 'King' };
  const myrthinCrowns = { 11: 'prince', 12: 'queen' };
  const pipPatterns = {
    1: [7],
    2: [1, 13],
    3: [1, 7, 13],
    4: [0, 2, 12, 14],
    5: [0, 2, 7, 12, 14],
    6: [0, 2, 6, 8, 12, 14],
    7: [0, 2, 4, 6, 8, 12, 14],
    8: [0, 2, 4, 6, 8, 10, 12, 14],
    9: [0, 2, 3, 5, 7, 9, 11, 12, 14],
    10: [0, 2, 3, 4, 5, 9, 10, 11, 12, 14],
  };

  function shuffled(random) {
    return shuffle(suits.flatMap(suit => Array.from({ length: 13 }, (_, index) => ({ suit, rank: index + 1 }))), random);
  }

  function art(path, className) {
    const image = element('img', className);
    image.src = path;
    image.alt = '';
    image.draggable = false;
    return image;
  }

  function sigil(suit, className = 'deck-sigil') {
    return art(`assets/cards/${suit.id}-sigil.webp`, className);
  }

  function front(node, { faction = 'good', illustration, title } = {}) {
    node.classList.add('deck-front');
    node.dataset.faction = faction;
    if (illustration) node.append(art(illustration, 'deck-illustration'));
    if (title) node.append(element('span', 'deck-caption', title));
  }

  function card({ suit, rank }, action, { hidden = false, selected = false, label } = {}) {
    const royal = suit.royalty[rank - 11];
    const accessibleName = label || (hidden ? 'Face-down card' : `${ranks[rank] || rank} of ${suit.name}${royal ? `, ${royal}` : ''}`);
    const face = button('', action, {
      className: `playing-card${hidden ? ' card-back' : ''}${selected ? ' selected' : ''}`,
      label: accessibleName,
    });
    if (hidden) return face;
    front(face, {
      faction: suit.faction,
      illustration: royal ? `assets/cards/${suit.id}-${ranks[rank].toLowerCase()}.webp?v=3` : undefined,
      title: royal,
    });
    const crown = suit.id === 'shield' && myrthinCrowns[rank];
    if (crown) {
      face.dataset.crown = crown;
      face.append(art(`assets/cards/myrthin-${crown}-crown.webp`, 'deck-crown'));
    }
    face.title = accessibleName;
    const corner = element('span', 'deck-index');
    corner.setAttribute('aria-hidden', 'true');
    corner.append(element('b', '', ranks[rank]?.[0] || rank), sigil(suit));
    face.append(corner);
    if (!royal) {
      const pips = element('span', rank === 1 ? 'deck-pips deck-ace' : 'deck-pips');
      for (const position of pipPatterns[rank]) {
        const pip = sigil(suit, 'deck-pip');
        pip.style.left = `${20 + position % 3 * 30}%`;
        pip.style.top = `${7 + Math.floor(position / 3) * 21.5}%`;
        pips.append(pip);
      }
      face.append(pips);
    }
    return face;
  }

  return { suits, shuffled, card, front, sigil };
})();

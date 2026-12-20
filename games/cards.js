'use strict';

(() => {
  const { games, button, element, controls, shuffle, surface } = Playroom;
  const { suits, shuffled, card: playingCard, front, sigil } = GimpyDeck;

  function cardRow(label) {
    const group = element('section', 'hand');
    const title = element('h3', '', label);
    const row = element('div', 'hand-cards');
    group.append(title, row);
    return { group, title, row };
  }

  function cardView(card, options) {
    const node = playingCard(card, null, options);
    node.tabIndex = -1;
    return node;
  }

  games.blackjack = context => {
    let player, dealer, deck, resolved;
    let won = 0;
    let lost = 0;
    let tied = 0;
    const challengeHands = 5;
    const table = element('div', 'card-table blackjack-table');
    const dealers = cardRow('Dealer');
    const players = cardRow('Your hand');
    table.append(dealers.group, players.group);
    context.body.append(table);
    const hit = button('Hit', () => {
      if (resolved) return;
      player.push(deck.pop());
      if (total(player) > 21) resolve('lose', 'You busted.');
      else if (total(player) === 21) stand();
      else render();
    }, { className: 'control primary' });
    const stay = button('Stand', stand);
    const redeal = button('Deal again', deal);
    controls(context, hit, stay, redeal).classList.add('blackjack-controls');
    const stats = element('p', 'theme-label');
    context.body.append(stats);
    deal();

    function total(hand) {
      let points = hand.reduce((sum, card) => sum + Math.min(card.rank, 10), 0);
      if (points <= 11 && hand.some(card => card.rank === 1)) points += 10;
      return points;
    }

    function deal() {
      deck = shuffled(context.random);
      player = [deck.pop(), deck.pop()];
      dealer = [deck.pop(), deck.pop()];
      resolved = false;
      const playerNatural = total(player) === 21;
      const dealerNatural = total(dealer) === 21;
      if (playerNatural && dealerNatural) resolve('tie', 'Both have blackjack. Push.');
      else if (playerNatural) resolve('win', 'Blackjack! You win.');
      else if (dealerNatural) resolve('lose', 'Dealer blackjack.');
      else { context.status('Hit or stand?'); render(); }
    }

    function stand() {
      if (resolved) return;
      while (total(dealer) < 17) dealer.push(deck.pop());
      const yours = total(player);
      const theirs = total(dealer);
      if (theirs > 21) resolve('win', 'Dealer busted. You win!');
      else if (yours > theirs) resolve('win', `${yours} beats ${theirs}. You win!`);
      else if (yours < theirs) resolve('lose', `Dealer wins ${theirs} to ${yours}.`);
      else resolve('tie', `Both have ${yours}. Push.`);
    }

    function resolve(result, message) {
      resolved = true;
      if (result === 'win') won++;
      else if (result === 'lose') lost++;
      else tied++;
      if (context.challenge) {
        context.score(won);
        if (won + lost + tied === challengeHands) context.finishScore(won);
      }
      context.status(message, result === 'win');
      render();
    }

    function render() {
      players.title.textContent = `Your hand · ${total(player)}`;
      dealers.title.textContent = resolved ? `Dealer · ${total(dealer)}` : 'Dealer';
      showHand(players.row, player);
      showHand(dealers.row, dealer, !resolved);
      stats.textContent = `Wins: ${won} · Losses: ${lost} · Pushes: ${tied}${context.challenge ? ` · ${won + lost + tied}/${challengeHands} hands` : ''}`;
      hit.disabled = stay.disabled = resolved;
      redeal.disabled = !resolved || (context.challenge && won + lost + tied >= challengeHands);
    }

    function showHand(row, cards, hideHoleCard = false) {
      row.style.setProperty('--hand-count', cards.length);
      row.replaceChildren(...cards.map((card, index) => cardView(card, { hidden: hideHoleCard && index === 1 })));
    }
  };

  games.memory = context => {
    const critters = shuffle(GimpyTheme.portraits).slice(0, 8);
    const cards = shuffle([...critters, ...critters]);
    const nameOf = id => id[0].toUpperCase() + id.slice(1);
    const matched = new Set();
    let open = [];
    let turns = 0;
    const board = surface(context, 4, 'memory-board');
    const cells = cards.map((crit, index) => {
      const card = button('', () => flip(index), { className: 'memory-card' });
      const face = element('span', 'memory-face');
      front(face, { illustration: GimpyTheme.portrait(crit), title: nameOf(crit) });
      card.append(face);
      return card;
    });
    board.append(...cells);
    render();

    function flip(index) {
      if (open.length > 1 || matched.has(index) || open.includes(index)) return;
      open.push(index);
      if (open.length === 2) {
        turns++;
        if (cards[open[0]] === cards[open[1]]) {
          open.forEach(cell => matched.add(cell));
          open = [];
        } else context.later(() => { open = []; render(); }, 850);
      }
      render();
    }

    function render() {
      cells.forEach((cell, index) => {
        const found = matched.has(index);
        const faceUp = found || open.includes(index);
        cell.classList.toggle('face-up', faceUp);
        cell.classList.toggle('matched', found);
        cell.setAttribute('aria-label', `Card ${index + 1}, ${faceUp ? `${nameOf(cards[index])}${found ? ', matched' : ''}` : 'face down'}`);
      });
      const won = matched.size === cards.length;
      context.status(won ? `All pairs matched in ${turns} turns!` : `Pairs: ${matched.size / 2} / ${critters.length} · Turns: ${turns}`, won);
    }
  };

  games.solitaire = context => {
    let stock = shuffled(context.random);
    const columns = Array.from({ length: 7 }, (_, index) => Array.from({ length: index + 1 }, (_, position) => ({ ...stock.pop(), up: position === index })));
    const waste = [];
    const foundations = Array.from({ length: 4 }, () => []);
    let selected;
    let moves = 0;
    let message = '';
    let won = false;
    const table = element('div', 'card-table solitaire-table');
    const top = element('div', 'solitaire-top');
    const piles = element('div', 'solitaire-columns');
    table.append(top, piles);
    context.body.append(table);
    const guide = element('div', 'solitaire-courts');
    guide.setAttribute('aria-label', 'Solitaire suit colors');
    for (const [faction, title] of [['good', 'Jade · Good'], ['evil', 'Violet · Evil']]) {
      const group = element('div', 'solitaire-faction');
      group.dataset.faction = faction;
      group.append(element('strong', '', title));
      for (const suit of suits.filter(suit => suit.faction === faction)) {
        const entry = element('span', 'solitaire-suit-name');
        entry.title = suit.name;
        entry.append(sigil(suit), document.createTextNode(suit.name.split(' ').at(-1)));
        group.append(entry);
      }
      guide.append(group);
    }
    context.body.append(guide);
    render();

    function draw() {
      if (won) return;
      selected = null;
      if (stock.length) waste.push(stock.pop());
      else stock = waste.splice(0).reverse();
      message = '';
      moves++;
      render();
    }

    function sourceCards() {
      if (selected.kind === 'waste') return waste.slice(-1);
      if (selected.kind === 'foundation') return foundations[selected.index].slice(-1);
      return columns[selected.index].slice(selected.depth);
    }

    function selectCard(kind, index, depth) {
      const isSame = selected?.kind === kind && selected.index === index && selected.depth === depth;
      selected = isSame ? null : { kind, index, depth };
      message = '';
      render();
    }

    function move(kind, index) {
      if (!selected || won || (selected.kind === kind && selected.index === index)) return false;
      const cards = sourceCards();
      const lead = cards[0];
      if (kind === 'foundation') {
        const pile = foundations[index];
        if (cards.length !== 1 || lead.suit !== suits[index] || lead.rank !== pile.length + 1) return false;
        pile.push(lead);
      } else {
        const pile = columns[index];
        const bottom = pile.at(-1);
        if (bottom) {
          const sameFaction = lead.suit.faction === bottom.suit.faction;
          if (!bottom.up || lead.rank !== bottom.rank - 1 || sameFaction) return false;
        } else if (lead.rank !== 13) return false;
        pile.push(...cards.map(card => ({ ...card, up: true })));
      }
      if (selected.kind === 'waste') waste.pop();
      else if (selected.kind === 'foundation') foundations[selected.index].pop();
      else {
        const pile = columns[selected.index];
        pile.splice(selected.depth);
        if (pile.length) pile.at(-1).up = true;
      }
      selected = null;
      moves++;
      message = '';
      won = foundations.every(pile => pile.length === 13);
      if (won && context.challenge) context.finishScore(1);
      render();
      return true;
    }

    function slot(label, action, symbol) {
      return button(symbol, action, { className: 'playing-card card-slot', label });
    }

    function render() {
      const lastFocus = document.activeElement?.dataset.slot;
      const stockButton = stock.length ? playingCard(stock.at(-1), draw, { hidden: true, label: `Draw a card, ${stock.length} left` }) :
        slot('Recycle waste pile', draw, '↻');
      stockButton.disabled = (!stock.length && !waste.length) || won;
      stockButton.dataset.slot = 'stock';
      const wasteCard = waste.length ? playingCard(waste.at(-1), () => selectCard('waste'), { selected: selected?.kind === 'waste' }) : slot('Empty waste pile', null, '');
      wasteCard.disabled = !waste.length || won;
      wasteCard.dataset.slot = 'waste';
      top.replaceChildren(stockButton, wasteCard, element('span', 'solitaire-spacer'), ...foundations.map((pile, index) => {
        function take() {
          if (move('foundation', index)) return;
          if (pile.length && !selected) selectCard('foundation', index);
          else if (selected) { message = 'That card cannot go on this foundation.'; render(); }
        }
        function action() {
          if (selected?.kind === 'foundation' && selected.index === index) selectCard('foundation', index);
          else take();
        }
        const suit = suits[index];
        const node = pile.length ? playingCard(pile.at(-1), action, { selected: selected?.kind === 'foundation' && selected.index === index }) :
          slot(`Empty ${suit.name} foundation, ${suit.faction} suit`, action, '');
        if (!pile.length) {
          node.dataset.faction = suit.faction;
          node.classList.add('deck-foundation');
          node.append(sigil(suit));
        }
        node.dataset.slot = `foundation-${index}`;
        return node;
      }));
      piles.replaceChildren(...columns.map((pile, index) => {
        const column = element('div', 'solitaire-column');
        if (!pile.length) {
          const card = slot(`Empty column ${index + 1}`, () => {
            if (selected && !move('column', index)) { message = 'An empty column needs a king.'; render(); }
          }, 'K');
          card.dataset.slot = `column-${index}-empty`;
          column.append(card);
        }
        pile.forEach((card, depth) => {
          const active = selected?.kind === 'column' && selected.index === index && depth >= selected.depth;
          const node = playingCard(card, () => {
            if (selected && depth === pile.length - 1 && move('column', index)) return;
            selectCard('column', index, depth);
          }, { hidden: !card.up, selected: active });
          node.dataset.slot = `column-${index}-${depth}`;
          node.disabled = !card.up;
          column.append(node);
        });
        return column;
      }));
      if (lastFocus) table.querySelector(`[data-slot="${lastFocus}"]`)?.focus({ preventScroll: true });
      const built = foundations.reduce((sum, pile) => sum + pile.length, 0);
      context.status(won ? `Deck cleared in ${moves} moves!` : message || `Foundations: ${built} / 52 · Moves: ${moves}${selected ? ' · Choose a destination' : ''}`, won);
    }
  };
})();

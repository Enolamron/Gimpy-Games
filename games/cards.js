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

  function showHand(row, cards, hideHoleCard = false) {
    row.style.setProperty('--hand-count', cards.length || 2);
    const nodes = cards.length ? cards.map((card, index) => {
      const face = card ?? { rank: 1, suit: suits[0] };
      return cardView(face, { hidden: !card || (hideHoleCard && index === 1) });
    }) : [element('span', 'playing-card card-slot'), element('span', 'playing-card card-slot')];
    row.replaceChildren(...nodes);
  }

  function coinTable(context) {
    const online = GimpyOnline.blackjack;
    const rules = GimpyBlackjack;
    const format = value => value.toLocaleString();
    const lifetime = new AbortController();
    const { signal } = lifetime;
    let practice = !online.available;
    let wallet;
    let busy = false;
    let failed = false;
    let bet = 5;

    const till = element('div', 'blackjack-wallet');
    const coin = element('img', 'gimpy-coin');
    coin.src = 'assets/pieces/gimpy-coin.webp';
    coin.alt = '';
    const balance = element('strong', 'blackjack-balance');
    const current = element('div', 'blackjack-amount');
    current.append(coin, balance, element('span', '', 'Gimpy Coins'));
    const records = element('div', 'blackjack-records');
    const peak = element('strong');
    const hands = element('strong');
    const runPeak = element('span');
    const runHands = element('span');
    runPeak.append(peak, 'Run peak');
    runHands.append(hands, 'Hands this run');
    records.append(runPeak, runHands);
    till.append(current, records);

    const table = element('div', 'card-table blackjack-table');
    const dealers = cardRow('Cindergut');
    const players = cardRow('Your hand');
    table.append(dealers.group, players.group);

    const wager = element('div', 'blackjack-wager');
    const wagerLabel = element('p', 'blackjack-wager-label', 'Pick a wager');
    const chips = element('div', 'blackjack-chips');
    chips.setAttribute('role', 'group');
    chips.setAttribute('aria-label', 'Wager in Gimpy Coins');
    const chipButtons = rules.chips.map(amount => {
      const chip = button(String(amount), () => { bet = amount; render(false); }, { label: `${amount} coins`, pressed: false });
      chips.append(chip);
      return [amount, chip];
    });
    const deal = button('Deal', () => send({ type: 'deal', bet }), { className: 'control primary' });
    wager.append(wagerLabel, chips, deal);
    const hit = button('Hit', () => send({ type: 'hit' }), { className: 'control primary' });
    const stand = button('Stand', () => send({ type: 'stand' }));
    const play = element('div', 'blackjack-controls game-controls');
    play.append(hit, stand);
    const stake = element('p', 'blackjack-stake');
    play.append(stake);
    const refill = button('Start a fresh 100-coin run', () => send({ type: 'refill' }), { className: 'control primary' });
    const retry = button('Reconnect to table', () => sync());

    const footer = element('div', 'blackjack-footer');
    const saveNote = element('p');
    const bestRuns = element('p', 'blackjack-best-runs');
    const links = element('div', 'blackjack-links');
    const scores = element('a', 'control quiet', 'Coin leaderboard');
    scores.href = '#scores/blackjack';
    const switchMode = button('', () => {
      practice = !practice;
      wallet = null;
      signUp.open = false;
      sync();
    }, { className: 'control quiet' });
    links.append(scores, switchMode);
    const signUp = element('details', 'blackjack-signup');
    const summary = element('summary', '', 'Join the coin leaderboard');
    const form = element('form', 'blackjack-name');
    const label = element('label', 'online-field', 'Leaderboard nickname');
    const name = element('input', 'online-input');
    name.name = 'nickname';
    name.autocomplete = 'nickname';
    name.required = true;
    name.maxLength = 20;
    label.append(name);
    const post = button('Save nickname', null, { className: 'control primary' });
    post.type = 'submit';
    form.addEventListener('submit', async event => {
      event.preventDefault();
      if (await send({ type: 'nickname', nickname: name.value })) signUp.open = false;
    });
    form.append(label, post);
    signUp.append(summary, form);
    footer.append(bestRuns, saveNote, links, signUp);
    context.body.append(till, table, wager, play, refill, retry, footer);
    sync();
    return () => lifetime.abort();

    async function sync() {
      busy = true;
      failed = false;
      context.status(practice ? 'Opening practice table…' : 'Opening your coin purse…');
      render(false);
      try {
        wallet = await online.load(practice, signal);
        if (signal.aborted) return;
        name.value = wallet.nickname || online.nickname();
      } catch (error) {
        if (signal.aborted) return;
        failed = true;
        context.status(error.message);
      }
      busy = false;
      render(!failed);
    }

    async function send(action) {
      if (busy || failed || !wallet) return false;
      busy = true;
      let updated = false;
      render(false);
      try {
        wallet = await online.move(practice, { ...action, version: wallet.version }, signal);
        if (signal.aborted) return false;
        if (wallet.stale) context.status('Your table changed in another tab. The latest hand is shown.');
        else if (action.type === 'nickname') context.status('Nickname saved. Your records post after your first hand.');
        updated = !wallet.stale;
        return updated;
      } catch (error) {
        if (signal.aborted) return false;
        failed = !error.status || error.status >= 500 || error.status === 409;
        context.status(error.message);
        return false;
      } finally {
        if (!signal.aborted) {
          busy = false;
          render(updated && action.type !== 'nickname');
        }
      }
    }

    function render(updateStatus) {
      const hand = wallet?.hand;
      const active = Boolean(hand && !hand.result);
      const busted = wallet?.balance === 0 && !active;
      const locked = busy || failed || !wallet;
      const allowed = rules.wagers(wallet?.balance ?? 0);
      if (!allowed.includes(bet) && allowed.length && !active) bet = allowed.at(-1);
      balance.textContent = wallet ? format(wallet.balance) : '—';
      peak.textContent = wallet ? format(wallet.peak) : '—';
      hands.textContent = wallet ? format(wallet.hands) : '—';
      dealers.title.textContent = hand?.result ? `Cindergut · ${rules.total(hand.dealer)}` : 'Cindergut';
      players.title.textContent = hand ? `Your hand · ${rules.total(hand.player)}` : 'Your hand';
      showHand(dealers.row, hand ? hand.dealer.map(card => card && ({ ...card, suit: suits[card.suit] })) : []);
      showHand(players.row, hand ? hand.player.map(card => ({ ...card, suit: suits[card.suit] })) : []);
      wager.hidden = active || busted || !wallet;
      for (const [amount, chip] of chipButtons) {
        chip.disabled = locked || !allowed.includes(amount);
        chip.setAttribute('aria-pressed', amount === bet);
      }
      deal.textContent = `Deal · ${bet} ${bet === 1 ? 'coin' : 'coins'}`;
      deal.disabled = locked || !allowed.includes(bet);
      play.hidden = !active;
      stake.textContent = active ? `${hand.bet} ${hand.bet === 1 ? 'coin' : 'coins'} on the table` : '';
      hit.disabled = stand.disabled = refill.disabled = locked;
      refill.hidden = !busted;
      retry.hidden = !failed || busy;
      switchMode.hidden = !online.available;
      switchMode.disabled = busy;
      switchMode.textContent = practice ? 'Play ranked' : 'Offline practice';
      bestRuns.hidden = !wallet?.bestHands;
      if (wallet?.bestHands) bestRuns.textContent = `Best runs · ${format(wallet.bestPeak)} peak coins · ${format(wallet.bestHands)} ${wallet.bestHands === 1 ? 'hand' : 'hands'}`;
      saveNote.textContent = practice ? 'Practice purse · saved in this browser' : 'Ranked purse · saved for this browser';
      signUp.hidden = practice || !wallet;
      summary.textContent = wallet?.nickname ? `Playing as ${wallet.nickname}` : 'Join the coin leaderboard';
      name.disabled = post.disabled = locked;
      if (!updateStatus || !wallet) return;
      if (active) context.status('Hit or stand?');
      else if (hand) {
        const change = hand.change > 0 ? ` +${hand.change} coins.` : hand.change < 0 ? ` −${Math.abs(hand.change)} coins.` : ' Wager returned.';
        context.status(`${hand.message}${change}${busted ? ' Your purse is empty.' : ''}`, hand.change > 0);
      } else context.status('Pick a wager to deal your first hand.');
    }
  }

  games.blackjack = context => {
    if (!context.challenge) return coinTable(context);
    const total = GimpyBlackjack.total;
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

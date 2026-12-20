'use strict';

(() => {
  const { games, shuffle, pick, grid, button, element, surface, controls } = Playroom;
  const clans = {
    slime: { name: 'Slime', icon: '❋', character: 'goozle' },
    fire: { name: 'Fire', icon: '△', character: 'emberimp' },
    tide: { name: 'Tide', icon: '≈', character: 'droplurk' },
    stone: { name: 'Stone', icon: '⬟', character: 'craggle' },
  };
  const clanIds = Object.keys(clans);
  const special = { wild: 'Wild', toll: 'Toll', bonk: 'Bonk' };

  function wildCard(card, action, options = {}) {
    const label = special[card.rune] || card.rune;
    const clan = clans[card.clan];
    const description = `${clan?.name || 'Any clan'} ${label}${card.rune === 'toll' ? ', draw two' : ''}`;
    const tile = action ? button('', action, { className: 'wild-card', label: description, ...options }) : element('div', 'wild-card');
    tile.dataset.clan = card.clan;
    if (!action) tile.setAttribute('aria-label', description);
    GimpyDeck.front(tile, {
      faction: clan ? 'good' : 'evil',
      illustration: GimpyTheme.portrait(clan?.character || 'gimpy'),
    });
    const rune = element('span', 'wild-rune', label);
    tile.append(element('span', 'wild-clan', `${clan?.icon || '✦'} ${clan?.name || 'Wild'}`), rune);
    return tile;
  }

  games.wild = context => {
    const cards = clanIds.flatMap(clan => ['0', '1', '2', '3', '4', '5', '6', 'bonk', 'toll', '1', '2', '3', '4', '5', '6', 'bonk', 'toll'].map(rune => ({ clan, rune })));
    let deck = shuffle([...cards, ...Array.from({ length: 6 }, () => ({ clan: 'wild', rune: 'wild' }))]);
    const you = deck.splice(0, 7);
    const goozle = deck.splice(0, 7);
    const discards = deck.splice(deck.findIndex(card => !special[card.rune]), 1);
    let activeClan = discards[0].clan;
    let phase = 'human';
    let chosen;
    let emptyPasses = 0;
    const table = element('div', 'wild-table');
    const rival = element('div', 'wild-rival');
    const rivalArt = element('img');
    rivalArt.src = GimpyTheme.portrait('goozle');
    rivalArt.alt = '';
    const rivalCount = element('strong');
    rival.append(rivalArt, rivalCount);
    const piles = element('div', 'wild-piles');
    const draw = button('Draw', drawForPlayer, { className: 'wild-draw', label: 'Draw one card' });
    const discard = element('div', 'wild-discard');
    const turnClan = element('div', 'active-clan');
    const pass = button('Pass', () => handOff('You passed.'), { className: 'control' });
    piles.append(draw, discard);
    const choices = element('div', 'wild-choices');
    for (const clan of clanIds) {
      const select = button(`${clans[clan].icon} ${clans[clan].name}`, () => {
        if (phase !== 'choose') return;
        play(you, chosen, clan, false);
      }, { className: 'control' });
      select.dataset.clan = clan;
      choices.append(select);
    }
    const hand = element('div', 'wild-hand');
    hand.setAttribute('aria-label', 'Your hand');
    table.append(rival, piles, turnClan, choices, hand, pass);
    context.body.append(table);
    context.status('Your turn. Match a clan or rune.');
    render();

    function usable(card) {
      return card.clan === 'wild' || card.clan === activeClan || card.rune === discards.at(-1).rune;
    }

    function drawOne() {
      if (!deck.length && discards.length > 1) deck = shuffle(discards.splice(0, discards.length - 1));
      return deck.pop();
    }

    function drawForPlayer() {
      if (phase !== 'human') return;
      const card = drawOne();
      if (!card) { emptyPasses++; handOff('The draw pile ran dry.'); return; }
      emptyPasses = 0;
      you.push(card);
      if (!usable(card)) { handOff('Your draw didn’t match.'); return; }
      phase = 'drawn';
      context.status('Play the card you drew or pass.');
      render();
    }

    function choose(card) {
      if (!['human', 'drawn'].includes(phase) || !usable(card) || (phase === 'drawn' && card !== you.at(-1))) return;
      if (card.clan === 'wild' && you.length > 1) {
        phase = 'choose';
        chosen = card;
        context.status('Choose which clan takes over.');
        render();
      } else play(you, card, card.clan === 'wild' ? activeClan : card.clan, false);
    }

    function play(owner, card, clan, computer) {
      owner.splice(owner.indexOf(card), 1);
      activeClan = clan;
      discards.push(card);
      emptyPasses = 0;
      if (!owner.length) { finish(computer ? 'Goozle emptied his hand!' : 'You emptied your hand and beat Goozle!', !computer); return; }
      if (card.rune === 'toll') {
        const target = computer ? you : goozle;
        for (let index = 0; index < 2; index++) {
          const penalty = drawOne();
          if (penalty) target.push(penalty);
        }
      }
      if (card.rune === 'toll' || card.rune === 'bonk') {
        const verb = card.rune === 'toll' ? 'called Toll' : 'played Bonk';
        if (computer) handOff(`Goozle ${verb}. Your turn was skipped.`);
        else yourTurn(`You ${verb}. Goozle’s turn was skipped.`);
      } else if (computer) yourTurn(`Goozle played ${special[card.rune] || card.rune}.`);
      else handOff('Card played.');
    }

    function handOff(message) {
      if (emptyPasses >= 2) { settle(); return; }
      phase = 'computer';
      context.status(`${message} Goozle is thinking…`);
      render();
      context.later(computerTurn, 650);
    }

    function computerTurn() {
      const possible = goozle.filter(usable);
      let card = possible.find(card => card.rune === 'toll' || card.rune === 'bonk') || possible.find(card => card.clan !== 'wild') || possible[0];
      if (!card) {
        const next = drawOne();
        if (next) { goozle.push(next); emptyPasses = 0; }
        else emptyPasses++;
        if (next && usable(next)) card = next;
      }
      if (!card) { if (emptyPasses >= 2) settle(); else yourTurn('Goozle passed.'); return; }
      const clan = card.clan === 'wild' ? [...clanIds].sort((a, b) => goozle.filter(piece => piece.clan === b).length - goozle.filter(piece => piece.clan === a).length)[0] : card.clan;
      play(goozle, card, clan, true);
    }

    function yourTurn(message) {
      phase = 'human';
      context.status(`${message} Your turn.`);
      render();
    }

    function settle() {
      const fewest = you.length - goozle.length;
      finish(fewest < 0 ? 'Draw pile empty. You win with fewer cards!' : fewest > 0 ? 'Draw pile empty. Goozle had fewer cards.' : 'Draw pile empty. The game is tied.', fewest < 0);
    }

    function finish(message, win) {
      phase = 'over';
      context.status(message, win);
      render();
    }

    function render() {
      rivalCount.textContent = `Goozle · ${goozle.length} ${goozle.length === 1 ? 'card' : 'cards'}`;
      discard.replaceChildren(wildCard(discards.at(-1)));
      turnClan.dataset.clan = activeClan;
      turnClan.textContent = `${clans[activeClan].icon} ${clans[activeClan].name} clan`;
      choices.hidden = phase !== 'choose';
      pass.hidden = phase !== 'drawn';
      draw.disabled = phase !== 'human';
      hand.replaceChildren(...you.map(card => {
        const allowed = (phase === 'human' || (phase === 'drawn' && card === you.at(-1))) && usable(card);
        return wildCard(card, () => choose(card), { disabled: !allowed });
      }));
    }
  };

  const diceFaces = ['Goop', 'Flame', 'Shell', 'Crystal', 'Lantern', 'Skull'];
  const diceIcons = ['❋', '△', '≈', '◆', '✧', '☠'];
  const positions = [[4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]];
  const combinations = [
    ['Three of a kind', 'At least three matching dice', (counts, sum) => Math.max(...counts) >= 3 ? sum : 0],
    ['Four of a kind', 'At least four matching dice', (counts, sum) => Math.max(...counts) >= 4 ? sum : 0],
    ['Crypt Full House', 'Three of one face and two of another', counts => counts.includes(3) && counts.includes(2) ? 25 : 0],
    ['Short Bone Run', 'Four consecutive faces', counts => /1111/.test(counts.map(Boolean).map(Number).join('')) ? 30 : 0],
    ['Long Bone Run', 'Five consecutive faces', counts => /11111/.test(counts.map(Boolean).map(Number).join('')) ? 40 : 0],
    ['Bonkbone’s Jackpot', 'All five dice match', counts => counts.includes(5) ? 50 : 0],
    ['Gimpy’s Grab Bag', 'Any five dice', (_, sum) => sum],
  ];

  games.dice = context => {
    const values = Array(5).fill(0);
    const holds = Array(5).fill(false);
    const scored = new Map();
    let rolls = 0;
    const tray = element('div', 'dice-tray');
    const dice = values.map((_, index) => button('', () => {
      if (rolls === 0 || rolls === 3) return;
      holds[index] = !holds[index];
      render();
    }, { className: 'bone-die' }));
    tray.append(...dice);
    context.body.append(tray);
    const roll = button('Roll bones', rollDice, { className: 'control primary' });
    const rollsLabel = element('span', 'dice-rolls');
    controls(context, roll, rollsLabel);
    const summary = element('p', 'dice-summary');
    const sheet = element('div', 'dice-sheet');
    const rules = diceFaces.map((name, index) => [`${diceIcons[index]} ${name} (${index + 1})`, `Score each ${name} face`, counts => counts[index] * (index + 1)]).concat(combinations);
    const rows = rules.map(([name, hint], index) => {
      const row = button('', () => keep(index), { className: 'dice-category' });
      row.title = hint;
      row.append(element('span', 'dice-name', name), element('b', 'dice-points', '—'));
      return row;
    });
    [rows.slice(0, 6), rows.slice(6)].forEach((section, index) => {
      const group = element('section', 'dice-group');
      group.append(element('h3', '', index ? 'Combinations' : 'Faces · 63 earns +35'), ...section);
      sheet.append(group);
    });
    context.body.append(summary, sheet);
    context.status('Roll your bones to start.');
    render();

    function rollDice() {
      if (rolls === 3 || scored.size === rules.length || holds.every(Boolean)) return;
      values.forEach((_, index) => { if (!holds[index]) values[index] = 1 + Math.floor(Math.random() * 6); });
      rolls++;
      context.status(rolls === 3 ? 'Pick an unused score row.' : 'Hold any dice, reroll, or pick a score row.');
      render();
    }

    function points(index) {
      const counts = Array(6).fill(0);
      values.forEach(value => { if (value) counts[value - 1]++; });
      return rules[index][2](counts, values.reduce((sum, value) => sum + value, 0));
    }

    function totals() {
      const top = [...scored].filter(([index]) => index < 6).reduce((sum, [, value]) => sum + value, 0);
      const bonus = top >= 63 ? 35 : 0;
      return { top, bonus, total: bonus + [...scored.values()].reduce((sum, value) => sum + value, 0) };
    }

    function keep(index) {
      if (!rolls || scored.has(index)) return;
      const earned = points(index);
      scored.set(index, earned);
      rolls = 0;
      values.fill(0);
      holds.fill(false);
      if (scored.size === rules.length) {
        const { total } = totals();
        context.score(total);
        context.finishScore?.(total);
        context.status(`Scorecard complete. You rolled ${total} points!`, true);
      } else context.status(`${rules[index][0]} scored ${earned}. Roll for the next turn.`);
      render();
    }

    function render() {
      const done = scored.size === rules.length;
      dice.forEach((die, index) => {
        const value = values[index];
        const dots = element('span', 'die-pips');
        for (let spot = 0; spot < 9; spot++) dots.append(element('i', positions[value - 1]?.includes(spot) ? 'pip' : ''));
        die.replaceChildren(dots, element('span', 'die-rune', value ? diceIcons[value - 1] : '✦'));
        die.dataset.face = value;
        die.disabled = !rolls || rolls === 3 || done;
        die.setAttribute('aria-pressed', holds[index]);
        die.setAttribute('aria-label', value ? `Die ${index + 1}, ${diceFaces[value - 1]}, ${value}${holds[index] ? ', held' : ''}` : `Die ${index + 1}, ready to roll`);
      });
      roll.disabled = rolls === 3 || done || holds.every(Boolean);
      roll.textContent = rolls ? 'Reroll bones' : 'Roll bones';
      rollsLabel.textContent = `${3 - rolls} rolls left`;
      const { top, bonus, total } = totals();
      summary.textContent = `${scored.size}/13 scored · Faces ${top}/63${bonus ? ' +35 bonus' : ''} · Total ${total}`;
      rows.forEach((row, index) => {
        const used = scored.has(index);
        const value = used ? scored.get(index) : rolls ? points(index) : '—';
        row.disabled = !rolls || used;
        row.classList.toggle('scored', used);
        row.lastElementChild.textContent = value;
        row.setAttribute('aria-label', `${rules[index][0]}, ${rules[index][1]}, ${used ? 'scored ' : ''}${value === '—' ? 'unscored' : `${value} points`}`);
      });
    }
  };

  games.fireflies = context => {
    const duration = 30000;
    const lit = new Map();
    let running = false;
    let finished = false;
    let score = 0;
    let chain = 0;
    let end;
    let nextBug;
    let seconds;
    const pond = surface(context, 3, 'firefly-pond');
    const pads = grid(3, 3, index => button('', () => catchBug(index), { className: 'lily-pad' }));
    pond.append(...pads);
    const start = button('Open the pond', () => {
      running = true;
      start.disabled = true;
      const now = context.now();
      end = now + duration;
      nextBug = now;
      tick();
    }, { className: 'control primary' });
    controls(context, start);
    context.status('Catch the fireflies in 30 seconds.');
    render();

    function tick() {
      const now = context.now();
      if (now >= end) {
        running = false;
        finished = true;
        lit.clear();
        context.score(score);
        context.status(`Dinner’s ready! You caught ${score} points of fireflies.`, score > 0);
        render();
        return;
      }
      for (const [index, bug] of lit) if (now >= bug.until) lit.delete(index);
      if (now >= nextBug) {
        const empty = pads.flatMap((_, index) => lit.has(index) ? [] : [index]);
        if (empty.length) lit.set(pick(empty), { gold: Math.random() < .23, until: now + 750 + Math.random() * 370 });
        nextBug = now + Math.max(290, 650 - (duration - (end - now)) / 85);
      }
      const left = Math.ceil((end - now) / 1000);
      if (seconds !== left) { seconds = left; report(); }
      render();
      context.later(tick, 100);
    }

    function catchBug(index) {
      if (!running) return;
      const bug = lit.get(index);
      if (bug && context.now() < bug.until) {
        lit.delete(index);
        chain++;
        score += (bug.gold ? 3 : 1) + (chain % 5 === 0 ? 2 : 0);
      } else chain = 0;
      report();
      render();
    }

    function report() { context.status(`${seconds}s left · Score ${score} · Chain ${chain}`); }

    function render() {
      pads.forEach((pad, index) => {
        const bug = lit.get(index);
        pad.dataset.bug = bug ? bug.gold ? 'gold' : 'green' : '';
        pad.setAttribute('aria-label', `Lily pad ${index + 1}${bug ? bug.gold ? ', golden firefly' : ', firefly' : ', empty'}`);
        pad.disabled = finished;
      });
    }
  };
})();

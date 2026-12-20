'use strict';

window.GimpyOnlineMatch = (() => {
  const { button, element, grid, mount } = Playroom;
  const { games } = GimpyMatchRules;

  function say(node, text) {
    if (node.textContent !== text) node.textContent = text;
  }

  function outcome(match, seat) {
    return match.winner === null ? '' : match.winner === 0 ? 'Draw.' : match.winner === seat ? 'You won!' : 'Your friend won.';
  }

  function shell(content, rematch) {
    const status = element('p', 'online-status');
    status.setAttribute('role', 'status');
    const detail = element('p', 'online-copy');
    const area = element('div', 'room-play');
    const again = button('Play again', rematch, { className: 'control primary' });
    content.replaceChildren(status, detail, area, again);
    function buttons({ match, seat }, pending) {
      const voted = match.rematch.includes(seat);
      again.hidden = match.winner === null;
      again.disabled = pending || voted;
      say(again, voted ? 'Waiting for your friend' : match.rematch.length ? 'Accept rematch' : 'Play again');
    }
    return { status, detail, area, buttons };
  }

  function strategy(area, game, move) {
    const checkers = game === 'checkers';
    const { pieces } = games[game];
    const board = element('div', `board ${game}-board`);
    board.style.setProperty('--columns', 8);
    area.append(board);
    let current;
    let selected = -1;
    let active;
    const cells = grid(8, 8, (index, row, col) => button('', () => choose(index), {
      className: checkers ? `cell ${(row + col) % 2 ? 'dark-square' : 'light-square'}` : 'cell',
    }));
    board.append(...cells);

    function choose(index) {
      if (!active) return;
      if (!checkers) { move(index); return; }
      if (current.legal.some(option => option.from === selected && option.to === index)) move({ from: selected, to: index });
      else if (current.chain < 0) {
        selected = selected === index ? -1 : index;
        paint();
      }
    }

    function paint() {
      cells.forEach((cell, index) => {
        const value = current.board[index];
        const owner = value > 0 ? pieces[1] : pieces[2];
        const from = active && checkers && current.legal.some(option => option.from === index);
        const target = active && (checkers ? current.legal.some(option => option.from === selected && option.to === index) : current.legal.includes(index));
        cell.dataset.value = Math.sign(value);
        cell.disabled = !from && !target;
        cell.classList.toggle('selected', active && selected === index);
        cell.classList.toggle('available', target);
        say(cell, Math.abs(value) === 2 ? '♛' : '');
        const description = value ? `${owner}${checkers ? Math.abs(value) === 2 ? ' king' : ' piece' : ' shell'}` : target ? 'legal move' : 'empty';
        cell.setAttribute('aria-label', `Row ${Math.floor(index / 8) + 1}, column ${index % 8 + 1}, ${description}`);
      });
    }

    return ({ match, seat }, enabled) => {
      active = enabled;
      current = match;
      if (checkers) {
        if (match.chain >= 0) selected = match.chain;
        else if (!enabled || !match.legal.some(option => option.from === selected)) selected = -1;
      }
      paint();
      const role = `You are ${pieces[seat]}. Your friend is ${pieces[3 - seat]}.`;
      if (checkers) {
        if (enabled && match.chain >= 0) return `${role} Finish the jump sequence.`;
        if (enabled && match.legal.some(option => option.cut >= 0)) return `${role} A capture is required.`;
        return role;
      }
      const stones = match.board.filter(value => value === 1).length;
      const shells = match.board.filter(value => value === -1).length;
      return `${role} ${stones} Tide · ${shells} Pearl.${match.passed ? ` ${pieces[match.passed]} passed.` : ''}`;
    };
  }

  function memory(area, move) {
    const { portraits, portrait } = GimpyTheme;
    const board = element('div', 'board memory-board');
    board.style.setProperty('--columns', 4);
    const cells = Array.from({ length: 16 }, (_, index) => button('', () => move(index), { className: 'memory-card' }));
    board.append(...cells);
    area.append(board);
    return ({ match, seat }, enabled) => {
      cells.forEach((cell, index) => {
        const critter = match.cards[index];
        const owner = match.pairs[index];
        const name = critter === null ? '' : portraits[critter];
        if (cell.dataset.critter !== name) {
          cell.dataset.critter = name;
          cell.replaceChildren();
          if (name) {
            const face = element('span', 'memory-face');
            GimpyDeck.front(face, { illustration: portrait(name), title: name[0].toUpperCase() + name.slice(1) });
            cell.append(face);
          }
        }
        cell.classList.toggle('face-up', Boolean(name));
        cell.classList.toggle('matched', Boolean(owner));
        cell.classList.toggle('friend-match', owner === 3 - seat);
        cell.setAttribute('aria-label', `Card ${index + 1}, ${name || 'face down'}${owner ? `, matched by ${owner === seat ? 'you' : 'your friend'}` : ''}`);
        cell.disabled = !enabled || match.waiting || Boolean(name);
      });
      const count = player => match.pairs.filter(owner => owner === player).length / 2;
      return `Pairs · You ${count(seat)} · Friend ${count(3 - seat)}.${match.waiting ? ' The cards are flipping back.' : ' A match earns another turn.'}`;
    };
  }

  function wild(area, move) {
    const { clans, card } = GimpyWild;
    const table = element('div', 'wild-table');
    const piles = element('div', 'wild-piles');
    const draw = button('Draw', () => move({ type: 'draw' }), { className: 'wild-draw' });
    const discard = element('div', 'wild-discard');
    const active = element('span', 'active-clan');
    const hand = element('div', 'wild-hand');
    hand.setAttribute('aria-label', 'Your cards');
    const choices = element('div', 'wild-choices');
    const pass = button('Pass', () => move({ type: 'pass' }));
    let chosen = null;
    let rendered = '';
    const labels = Object.entries(clans).map(([clan, { icon, name }]) => {
      const control = button(`${icon} ${name}`, () => {
        if (chosen !== null) move({ type: 'card', index: chosen, clan });
      });
      control.dataset.clan = clan;
      return control;
    });
    choices.append(element('p', 'online-copy', 'Choose a clan'), ...labels);
    choices.hidden = true;
    piles.append(draw, discard);
    table.append(piles, active, choices, hand, pass);
    area.append(table);
    let playedVersion = -1;
    return ({ match, version }, enabled) => {
      if (playedVersion !== version) { chosen = null; choices.hidden = true; playedVersion = version; }
      if (rendered !== `${version}:${enabled}`) {
        rendered = `${version}:${enabled}`;
        discard.replaceChildren(card(match.top));
        active.dataset.clan = match.clan;
        say(active, `${clans[match.clan].icon} ${clans[match.clan].name} clan`);
        hand.replaceChildren(...match.hand.map((entry, index) => card(entry, () => {
          if (entry.clan === 'wild' && match.hand.length > 1) {
            chosen = index;
            choices.hidden = false;
            labels[0].focus();
          } else move({ type: 'card', index });
        }, { disabled: !enabled || !match.legal.includes(index) })));
      }
      draw.disabled = !enabled || match.drawn;
      pass.hidden = !match.drawn;
      pass.disabled = !enabled;
      labels.forEach(control => { control.disabled = !enabled; });
      return `You have ${match.hand.length} cards · Friend has ${match.otherCount}.${match.message ? ` ${match.message}` : match.drawn ? ' Play the drawn card or pass.' : ''}`;
    };
  }

  function direct(content, game, move, rematch) {
    const { status, detail, area, buttons } = shell(content, rematch);
    const render = game === 'wild' ? wild(area, move) : game === 'memory' ? memory(area, move) : strategy(area, game, move);
    return (room, pending) => {
      const { match, seat } = room;
      say(status, outcome(match, seat) || (seat === match.turn ? 'Your turn' : 'Your friend’s turn'));
      say(detail, render(room, match.winner === null && seat === match.turn && !pending));
      buttons(room, pending);
    };
  }

  function challenge(content, item, move, rematch, signal, makeRules) {
    const { status, detail, area, buttons } = shell(content, rematch);
    const config = games[item.id];
    const race = config.challenge === 'race';
    const controls = element('div', 'online-actions');
    const ready = button('Ready', () => move({ type: 'ready' }), { className: 'control primary' });
    const clockText = element('strong', 'challenge-clock');
    clockText.setAttribute('role', 'timer');
    clockText.setAttribute('aria-label', 'Match time');
    controls.append(ready, clockText);
    area.before(controls);
    const panel = element('div', 'game-stage challenge-stage');
    const gameStatus = element('p', 'game-status');
    gameStatus.setAttribute('role', 'status');
    area.append(gameStatus, panel);
    const guide = makeRules?.();
    if (guide) {
      const help = button('Rules', () => {
        guide.dialog.showModal();
        guide.content.scrollTop = 0;
        guide.dialog.dispatchEvent(new Event('rules-open'));
      });
      controls.append(help);
      content.append(guide.dialog);
    }
    let latest;
    let busy = false;
    let sending = false;
    let at = 0;
    let serverTime = null;
    let stopGame;
    let round = 0;
    let mounted = false;
    let points = 0;
    let hasFinished = false;
    let sentAt = 0;

    function endGame() {
      stopGame?.();
      stopGame = null;
      panel.inert = true;
    }

    function startGame(seed) {
      if (mounted) return;
      mounted = true;
      panel.inert = false;
      stopGame = mount(item.id, panel, {
        seed, rules: guide?.dialog,
        status(message, won) { say(gameStatus, message); gameStatus.classList.toggle('success', Boolean(won)); },
        score(value) { if (!race) points = Math.max(points, Math.min(config.limit, value)); },
        finishScore(value) {
          points = race ? value : Math.max(points, Math.min(config.limit, value));
          hasFinished = true;
          panel.inert = true;
          sentAt = 0;
        },
      });
    }

    function tick() {
      if (!latest) return;
      const { match, seat } = latest;
      const entry = match.entries[seat - 1];
      const opponent = match.entries[2 - seat];
      const now = serverTime + performance.now() - at;
      const timeLeft = match.endsAt - now;
      const remaining = Math.max(0, Math.ceil(timeLeft / 1000));
      const countdown = Math.max(0, Math.ceil((match.startsAt - now) / 1000));
      const ended = match.winner !== null;
      const active = !ended && match.startsAt && !countdown && match.seed !== null && remaining > 0;
      const result = outcome(match, seat);
      const message = result || (!match.startsAt ? entry.ready ? 'Waiting for your friend' : opponent.ready ? 'Your friend is ready' : 'Get ready' :
        countdown ? `Starts in ${countdown}` : !remaining ? 'Time’s up. Getting results…' : entry.done || hasFinished ? 'Run finished' : 'Play!');
      say(status, message);
      const goal = race ? 'Both players get the same puzzle. The first to solve it wins.' : config.goal;
      const tally = `You ${Math.max(points, entry.score)} · Friend ${opponent.score}`;
      detail.hidden = race && Boolean(match.startsAt) && !countdown;
      say(detail, race || !match.startsAt ? goal : `${tally}.`);
      ready.hidden = Boolean(match.startsAt);
      ready.disabled = busy || entry.ready;
      clockText.hidden = !match.startsAt || ended;
      say(clockText, `${Math.floor(remaining / 60)}:${String(remaining % 60).padStart(2, '0')}`);
      if (mounted && !remaining && !race && !hasFinished && !ended && !entry.done) {
        hasFinished = true;
        sentAt = 0;
      }
      if (active && !entry.done) startGame(match.seed);
      else if (ended || entry.done || (match.startsAt && !remaining)) endGame();
      const closing = !race && mounted && timeLeft <= 0 && timeLeft > -1400 && !ended;
      if ((!active && !closing) || entry.done || sending || busy || performance.now() - sentAt < 1400) return;
      if (!hasFinished && (race || points <= entry.score)) return;
      sentAt = performance.now();
      sending = true;
      move({ type: hasFinished ? 'finish' : 'progress', score: points }).finally(() => { sending = false; });
    }

    const timer = setInterval(tick, 250);
    signal.addEventListener('abort', () => { clearInterval(timer); endGame(); }, { once: true });
    return (room, pending) => {
      if (round !== room.match.round) {
        endGame();
        mounted = false;
        round = room.match.round;
        hasFinished = false;
        points = 0;
        sentAt = 0;
        panel.replaceChildren();
        say(gameStatus, '');
      }
      if (serverTime !== room.now) {
        serverTime = room.now;
        at = performance.now();
      }
      latest = room;
      busy = pending;
      buttons(room, pending);
      tick();
    };
  }

  function create(content, item, move, rematch, signal, makeRules) {
    return games[item.id].challenge ? challenge(content, item, move, rematch, signal, makeRules) : direct(content, item.id, move, rematch);
  }

  return { create };
})();

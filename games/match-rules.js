'use strict';

globalThis.GimpyMatchRules = (() => {
  const games = Object.freeze({
    tic: { width: 3, height: 3, length: 3, gravity: false, marks: ['', 'X', 'O'], pieces: ['', 'Bones', 'Skulls'] },
    four: { width: 7, height: 6, length: 4, gravity: true, marks: [0, 1, 2], pieces: ['', 'Emberimp', 'Droplurk'] },
    checkers: { width: 8, height: 8, pieces: ['', 'Pebbles', 'Moss'] },
    reversi: { width: 8, height: 8, pieces: ['', 'Tide', 'Pearl'] },
    memory: {},
    wild: {},
    sudoku: { challenge: 'race', seconds: 600 },
    'word-search': { challenge: 'race', seconds: 300 },
    solitaire: { challenge: 'race', seconds: 900 },
    nonogram: { challenge: 'race', seconds: 300 },
    lights: { challenge: 'race', seconds: 300 },
    slide: { challenge: 'race', seconds: 600 },
    slimeworks: { challenge: 'race', seconds: 480 },
    letterbox: { challenge: 'score', seconds: 300, limit: 6, goal: 'Guess the same word. Fewer guesses earn more points.' },
    'tile-words': { challenge: 'score', seconds: 300, limit: 5000, goal: 'Build words from the same starting rack. Most points wins.' },
    blackjack: { challenge: 'score', seconds: 240, limit: 5, goal: 'Play five hands against Cindergut. Most hands won wins.' },
    merge: { challenge: 'score', seconds: 180, limit: 20000, goal: 'Play the same opening tiles. Highest score wins.' },
    bricks: { challenge: 'score', seconds: 180, limit: 150000, goal: 'Smash bricks in the same chambers. Highest score wins.' },
    sequence: { challenge: 'score', seconds: 180, limit: 40, goal: 'Repeat the same tune. Most completed rounds wins.' },
    dice: { challenge: 'score', seconds: 360, limit: 375, goal: 'Complete your scorecard. Most points wins.' },
    fireflies: { challenge: 'score', seconds: 55, limit: 240, goal: 'Play one 30-second round. Most points wins.' },
  });
  const axes = [[1, 0], [0, 1], [1, 1], [1, -1]];
  const scoreGrace = 1800;
  const wildClans = ['slime', 'fire', 'tide', 'stone'];
  const wildRunes = '0 1 2 3 4 5 6 bonk toll 1 2 3 4 5 6 bonk toll'.split(' ');
  const fromXY = (x, y) => x < 0 || x >= 8 || y < 0 || y >= 8 ? -1 : y * 8 + x;
  const sign = seat => seat === 1 ? 1 : -1;
  const seatOf = piece => piece > 0 ? 1 : 2;

  function shufflePrivate(items) {
    const values = crypto.getRandomValues(new Uint32Array(items.length));
    for (let index = items.length - 1; index > 0; index--) {
      const other = Math.floor(values[index] / 4294967296 * (index + 1));
      [items[index], items[other]] = [items[other], items[index]];
    }
    return items;
  }

  function dealWildCards() {
    return wildClans.flatMap(clan => wildRunes.map(rune => ({ clan, rune })))
      .concat(Array.from({ length: 6 }, () => ({ clan: 'wild', rune: 'wild' })));
  }

  function resultAt(board, width, height, start, length) {
    const value = board[start];
    if (!value) return [];
    const x = start % width;
    const y = Math.floor(start / width);
    for (const [dx, dy] of axes) {
      const path = [start];
      for (const sign of [-1, 1]) {
        for (let distance = 1; distance < length; distance++) {
          const col = x + dx * distance * sign;
          const row = y + dy * distance * sign;
          const index = row * width + col;
          if (col < 0 || col >= width || row < 0 || row >= height || board[index] !== value) break;
          path.push(index);
        }
      }
      if (path.length >= length) return path;
    }
    return [];
  }

  function landingIndex(board, width, height, col) {
    for (let row = height - 1; row >= 0; row--) if (!board[row * width + col]) return row * width + col;
    return -1;
  }

  function start(game, starter = 1, round = 1) {
    const { width, height, challenge } = games[game];
    const match = { starter, turn: starter, winner: null, rematch: [], round };
    if (challenge) return { ...match, seed: crypto.getRandomValues(new Uint32Array(1))[0], startsAt: null,
      endsAt: null, entries: Array.from({ length: 2 }, () => ({ ready: false, score: 0, done: false })) };
    if (game === 'memory') {
      const critters = shufflePrivate(Array.from({ length: 16 }, (_, index) => index)).slice(0, 8);
      return { ...match, cards: shufflePrivate([...critters, ...critters]), open: [], pairs: Array(16).fill(0), revealUntil: 0 };
    }
    if (game === 'wild') {
      const deck = shufflePrivate(dealWildCards());
      const hands = [deck.splice(0, 7), deck.splice(0, 7)];
      const [discard] = deck.splice(deck.findIndex(card => /^[0-6]$/.test(card.rune)), 1);
      return { ...match, deck, hands, discards: [discard], clan: discard.clan, drawn: false, emptyPasses: 0, message: '' };
    }
    if (game === 'checkers') {
      const board = Array.from({ length: 64 }, (_, index) => {
        const row = Math.floor(index / 8);
        return (row + index % 8) % 2 ? (row < 3 ? -1 : row > 4 ? 1 : 0) : 0;
      });
      return { ...match, board, chain: -1, quiet: 0, occurrences: { [`${starter}:${board.join(',')}`]: 1 } };
    }
    const board = Array(width * height).fill(0);
    if (game === 'reversi') {
      board[27] = board[36] = -1;
      board[28] = board[35] = 1;
      return { ...match, board, passed: 0 };
    }
    return { ...match, board, line: [] };
  }

  function lineMove(game, match, choice) {
    const { width, height, length, gravity } = games[game];
    const limit = gravity ? width : width * height;
    if (match.winner !== null || !Number.isInteger(choice) || choice < 0 || choice >= limit) return false;
    const index = gravity ? landingIndex(match.board, width, height, choice) : choice;
    if (index < 0 || match.board[index]) return false;
    match.board[index] = match.turn;
    match.line = resultAt(match.board, width, height, index, length);
    if (match.line.length) match.winner = match.turn;
    else if (match.board.every(Boolean)) match.winner = 0;
    else match.turn = 3 - match.turn;
    return true;
  }

  function checkersJumps(board, index, capture) {
    const moves = [];
    const row = Math.floor(index / 8);
    const col = index % 8;
    const piece = board[index];
    for (const dy of Math.abs(piece) === 2 ? [-1, 1] : [-Math.sign(piece)]) {
      for (const dx of [-1, 1]) {
        const step = fromXY(col + dx, row + dy);
        if (step < 0) continue;
        if (!capture && !board[step]) moves.push({ from: index, to: step, cut: -1 });
        if (capture && Math.sign(board[step]) === -Math.sign(piece)) {
          const landing = fromXY(col + 2 * dx, row + 2 * dy);
          if (landing >= 0 && !board[landing]) moves.push({ from: index, to: landing, cut: step });
        }
      }
    }
    return moves;
  }

  function checkersLegal(board, player, chain = -1) {
    if (chain >= 0) return checkersJumps(board, chain, true);
    const own = board.flatMap((piece, index) => Math.sign(piece) === player ? [index] : []);
    const captures = own.flatMap(index => checkersJumps(board, index, true));
    return captures.length ? captures : own.flatMap(index => checkersJumps(board, index, false));
  }

  function checkersMove(match, choice) {
    const { board, turn, chain } = match;
    const player = sign(turn);
    const move = checkersLegal(board, player, chain).find(option => option.from === choice?.from && option.to === choice?.to);
    if (!move) return false;
    const { from, to, cut } = move;
    const piece = board[from];
    const promotion = Math.abs(piece) === 1 && (player > 0 ? to < 8 : to >= 56);
    board[from] = 0;
    board[to] = promotion ? player * 2 : piece;
    if (cut >= 0) board[cut] = 0;
    match.quiet = cut >= 0 || promotion ? 0 : match.quiet + 1;
    if (cut >= 0 && !promotion && checkersJumps(board, to, true).length) {
      match.chain = to;
      return true;
    }
    match.chain = -1;
    match.turn = 3 - turn;
    const position = `${match.turn}:${board.join(',')}`;
    const count = match.occurrences[position] = (match.occurrences[position] || 0) + 1;
    if (!checkersLegal(board, -player).length) match.winner = turn;
    else if (match.quiet >= 80 || count >= 3) match.winner = 0;
    return true;
  }

  function reversiLegal(board, player) {
    const moves = new Map();
    board.forEach((value, index) => {
      if (value) return;
      const x = index % 8;
      const y = Math.floor(index / 8);
      const flips = [];
      for (const [dx, dy] of axes) {
        for (const direction of [-1, 1]) {
          const path = [];
          let col = x + direction * dx;
          let row = y + direction * dy;
          while (board[fromXY(col, row)] === -player) {
            path.push(fromXY(col, row));
            col += direction * dx;
            row += direction * dy;
          }
          if (board[fromXY(col, row)] === player) flips.push(...path);
        }
      }
      if (flips.length) moves.set(index, flips);
    });
    return moves;
  }

  function reversiMove(match, choice) {
    const { board, turn } = match;
    const player = sign(turn);
    const flips = reversiLegal(board, player).get(choice);
    if (!flips) return false;
    [choice, ...flips].forEach(index => { board[index] = player; });
    match.passed = 0;
    if (reversiLegal(board, -player).size) match.turn = 3 - turn;
    else if (reversiLegal(board, player).size) match.passed = 3 - turn;
    else {
      const count = board.reduce((sum, value) => sum + value, 0);
      match.winner = count ? seatOf(count) : 0;
    }
    return true;
  }

  function memoryMove(match, index, now) {
    if (!Number.isInteger(index) || index < 0 || index >= 16 || match.pairs[index] || now < match.revealUntil) return false;
    if (match.open.length === 2) match.open = [];
    if (match.open.includes(index)) return false;
    match.open.push(index);
    if (match.open.length < 2) return true;
    const [a, b] = match.open;
    if (match.cards[a] === match.cards[b]) {
      match.pairs[a] = match.pairs[b] = match.turn;
      match.open = [];
      if (match.pairs.every(Boolean)) {
        const count = match.pairs.filter(seat => seat === 1).length;
        match.winner = count === 8 ? 0 : count > 8 ? 1 : 2;
      }
    } else {
      match.turn = 3 - match.turn;
      match.revealUntil = now + 2400;
    }
    return true;
  }

  function wildUsable(card, clan, discard) {
    return card.clan === 'wild' || card.clan === clan || card.rune === discard.rune;
  }

  function wildOptions(match, seat) {
    return match.hands[seat - 1].flatMap((card, index, hand) =>
      (!match.drawn || index === hand.length - 1) && wildUsable(card, match.clan, match.discards.at(-1)) ? [index] : []);
  }

  function wildDraw(match) {
    if (!match.deck.length && match.discards.length > 1) match.deck = shufflePrivate(match.discards.splice(0, match.discards.length - 1));
    return match.deck.pop();
  }

  function wildMove(match, choice) {
    const { turn, hands } = match;
    const hand = hands[turn - 1];
    const other = hands[2 - turn];
    if (choice?.type === 'draw' && !match.drawn) {
      const picked = wildDraw(match);
      if (picked) {
        hand.push(picked);
        match.emptyPasses = 0;
        if (wildUsable(picked, match.clan, match.discards.at(-1))) {
          match.drawn = true;
          match.message = '';
          return true;
        }
        match.message = 'Drawn card did not match.';
      } else {
        match.emptyPasses++;
        match.message = 'Draw pile ran dry.';
        if (match.emptyPasses >= 2) match.winner = hand.length === other.length ? 0 : hand.length < other.length ? turn : 3 - turn;
      }
    } else if (choice?.type === 'pass' && match.drawn) {
      match.message = 'Turn passed.';
    } else if (choice?.type === 'card' && wildOptions(match, turn).includes(choice.index)) {
      const card = hand[choice.index];
      if (card.clan === 'wild' && hand.length > 1 && !wildClans.includes(choice.clan)) return false;
      hand.splice(choice.index, 1);
      match.discards.push(card);
      if (card.clan !== 'wild') match.clan = card.clan;
      else if (wildClans.includes(choice.clan)) match.clan = choice.clan;
      match.drawn = false;
      match.emptyPasses = 0;
      match.message = '';
      if (!hand.length) { match.winner = turn; return true; }
      if (card.rune === 'toll') {
        for (let index = 0; index < 2; index++) {
          const penalty = wildDraw(match);
          if (penalty) other.push(penalty);
        }
        match.message = 'Toll · Other player draws two and skips a turn.';
        return true;
      }
      if (card.rune === 'bonk') { match.message = 'Bonk · Other player skips a turn.'; return true; }
    } else return false;
    match.drawn = false;
    match.turn = 3 - turn;
    return true;
  }

  function settle(game, match, now) {
    if (!games[game].challenge || match.winner !== null || !match.endsAt) return false;
    const grace = games[game].challenge === 'score' ? scoreGrace : 0;
    if (now < match.endsAt + grace && !match.entries.every(entry => entry.done)) return false;
    const difference = match.entries[0].score - match.entries[1].score;
    match.winner = difference ? seatOf(difference) : 0;
    return true;
  }

  function challengeMove(game, match, choice, seat, now) {
    const { challenge, seconds, limit } = games[game];
    const entry = match.entries[seat - 1];
    if (choice?.type === 'ready' && !match.startsAt) {
      entry.ready = true;
      if (match.entries.every(player => player.ready)) {
        match.startsAt = now + 4000;
        match.endsAt = match.startsAt + seconds * 1000;
      }
      return true;
    }
    const finish = choice?.type === 'finish';
    const grace = challenge === 'score' && finish ? scoreGrace : 0;
    if (!match.startsAt || now < match.startsAt || now >= match.endsAt + grace || entry.done) return false;
    const score = choice?.score;
    if (challenge === 'race') {
      if (!finish || score !== 1) return false;
      entry.done = true;
      entry.score = 1;
      match.winner = seat;
      return true;
    }
    if (!finish && choice?.type !== 'progress' || !Number.isInteger(score) || score < 0 || score > limit) return false;
    entry.score = Math.max(score, entry.score);
    if (finish) entry.done = true;
    settle(game, match, now);
    return true;
  }

  function move(game, match, choice, seat = match.turn, now = Date.now()) {
    if (match.winner !== null) return false;
    if (games[game].challenge) return challengeMove(game, match, choice, seat, now);
    if (seat !== match.turn) return false;
    if (game === 'checkers') return checkersMove(match, choice);
    if (game === 'reversi') return reversiMove(match, choice);
    if (game === 'memory') return memoryMove(match, choice, now);
    if (game === 'wild') return wildMove(match, choice);
    return lineMove(game, match, choice);
  }

  function view(game, match, seat, now) {
    const { starter, turn, winner, rematch, round } = match;
    const basic = { starter, turn, winner, rematch, round };
    if (game === 'wild') return { ...basic, hand: match.hands[seat - 1], otherCount: match.hands[2 - seat].length,
      top: match.discards.at(-1), clan: match.clan, message: match.message, drawn: turn === seat && match.drawn,
      legal: turn === seat && winner === null ? wildOptions(match, seat) : [] };
    if (game === 'memory') {
      const waiting = now < match.revealUntil;
      const revealed = match.open.length === 1 || waiting ? match.open : [];
      return { ...basic, pairs: match.pairs, waiting, cards: match.cards.map((card, index) => match.pairs[index] || revealed.includes(index) ? card : null) };
    }
    if (game === 'checkers') return { ...basic, board: match.board, chain: match.chain,
      legal: winner === null ? checkersLegal(match.board, sign(turn), match.chain) : [] };
    if (game === 'reversi') return { ...basic, board: match.board, passed: match.passed,
      legal: winner === null ? [...reversiLegal(match.board, sign(turn)).keys()] : [] };
    if (games[game].challenge) return { ...basic, startsAt: match.startsAt, endsAt: match.endsAt, entries: match.entries,
      seed: match.startsAt && now >= match.startsAt ? match.seed : null };
    return match;
  }

  return { games, resultAt, landingIndex, start, move, settle, view, checkersJumps, checkersLegal, reversiLegal, dealWildCards, wildUsable };
})();

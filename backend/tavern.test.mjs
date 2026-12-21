import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { createApi } from './tavern.mjs';

function fixture() {
  const database = new DatabaseSync(':memory:');
  let now = Date.UTC(2026, 0, 5, 18);
  const api = createApi({ exec: (sql, ...args) => database.prepare(sql).all(...args) }, () => now);
  async function call(path, player, data) {
    const init = { headers: player ? { Authorization: `Bearer ${player}` } : {} };
    if (data !== undefined) {
      init.method = 'POST';
      init.body = JSON.stringify(data);
    }
    const response = await api(new Request(`https://example.test/api/${path}`, init));
    return { status: response.status, ...(await response.json()) };
  }
  return { call, advance: days => { now += days * 86_400_000; }, advanceMs: ms => { now += ms; } };
}

test('blackjack settles wins, pushes, losses and refills without resetting records', () => {
  const rules = globalThis.GimpyBlackjack;
  const wallet = rules.start();
  const shoe = (...ranks) => () => ranks.reverse().map(rank => ({ suit: 0, rank }));
  assert.deepEqual(rules.wagers(100), [1, 5, 10, 25]);
  assert.deepEqual(rules.wagers(6), [1]);
  assert.equal(rules.move(wallet, { type: 'deal', bet: 100 }), false);
  assert.equal(rules.move(wallet, { type: 'refill' }), false);

  assert.ok(rules.move(wallet, { type: 'deal', bet: 25 }, shoe(1, 13, 10, 8)));
  assert.equal(wallet.hand.result, 'blackjack');
  assert.equal(wallet.balance, 150);
  assert.ok(rules.move(wallet, { type: 'deal', bet: 25 }, shoe(10, 8, 9, 9)));
  assert.equal(wallet.balance, 125);
  assert.equal(rules.view(wallet).hand.dealer[1], null);
  assert.equal(Object.hasOwn(rules.view(wallet).hand, 'deck'), false);
  assert.ok(rules.move(wallet, { type: 'stand' }));
  assert.equal(wallet.balance, 150);
  assert.ok(rules.move(wallet, { type: 'deal', bet: 25 }, shoe(1, 7, 10, 6, 10)));
  assert.ok(rules.move(wallet, { type: 'stand' }));
  assert.equal(wallet.balance, 175);
  assert.equal(wallet.hand.result, 'win');
  assert.equal(rules.total([{ rank: 1 }, { rank: 6 }, { rank: 8 }]), 15);

  while (wallet.balance > 0) {
    const bet = rules.wagers(wallet.balance).at(-1);
    assert.ok(rules.move(wallet, { type: 'deal', bet }, shoe(12, 6, 8, 10, 10)));
    assert.ok(rules.move(wallet, { type: 'hit' }));
    assert.equal(wallet.hand.result, 'loss');
  }
  const hands = wallet.hands;
  assert.ok(rules.move(wallet, { type: 'refill' }));
  assert.deepEqual([wallet.run, wallet.balance, wallet.peak, wallet.hands], [2, 100, 100, 0]);
  assert.deepEqual([wallet.bestPeak, wallet.bestHands], [175, hands]);
});

test('ranked blackjack persists a week, rejects duplicate wagers and posts verified records', async () => {
  const { call, advance } = fixture();
  const player = crypto.randomUUID();
  const outsider = crypto.randomUUID();
  assert.equal((await call('blackjack')).status, 401);
  assert.equal((await call('blackjack', player)).balance, 100);
  const deal = { type: 'deal', bet: 25, version: 0, balance: 1_000_000 };
  const replies = await Promise.all([call('blackjack', player, deal), call('blackjack', player, deal)]);
  assert.equal(replies.filter(reply => reply.stale).length, 1);
  let [wallet] = replies;
  assert.equal(wallet.version, 1);
  assert.ok(wallet.balance <= 150);
  const { stale, ...initial } = wallet;
  advance(7);
  assert.deepEqual(await call('blackjack', player), initial);
  assert.equal((await call('blackjack', outsider)).balance, 100);
  assert.equal((await call('blackjack', outsider)).hand, null);
  if (!wallet.hand.result) {
    assert.equal(wallet.hand.dealer[1], null);
    assert.ok(!Object.hasOwn(wallet.hand, 'deck'));
    wallet = await call('blackjack', player, { type: 'stand', version: wallet.version });
  }
  assert.equal(wallet.hands, 1);
  assert.deepEqual((await call('blackjack/scores')).entries, []);
  const named = await call('blackjack', player, { type: 'nickname', nickname: '  Tavern Goblin ', version: wallet.version });
  assert.equal(named.balance, wallet.balance);
  assert.deepEqual((await call('blackjack/scores?metric=peak', player)).entries,
    [{ name: 'Tavern Goblin', score: wallet.bestPeak, yours: true }]);
  assert.deepEqual((await call('blackjack/scores?metric=hands')).entries,
    [{ name: 'Tavern Goblin', score: 1, yours: false }]);
  assert.equal((await call('blackjack', player, { type: 'refill', version: named.version })).status, 409);
});

test('an invite is read-only, joining is explicit, and only two players can move', async () => {
  const { call, advance } = fixture();
  const host = crypto.randomUUID();
  const guest = crypto.randomUUID();
  const outsider = crypto.randomUUID();
  const requestId = crypto.randomUUID();
  const room = await call('rooms', host, { game: 'tic', requestId });
  const path = `rooms/${room.id}`;
  assert.equal(room.status, 201);
  assert.equal((await call('rooms', host, { game: 'tic', requestId })).id, room.id);
  assert.deepEqual(await call(path, guest), { status: 200, id: room.id, game: 'tic', seat: 0, occupied: false, version: 0, match: null, now: room.now });
  assert.equal((await call(path, host)).occupied, false);
  assert.equal((await call(`${path}/move`, outsider, { move: 0, version: 0 })).status, 403);

  const concurrent = await Promise.all([call(`${path}/join`, guest, {}), call(`${path}/join`, outsider, {})]);
  assert.deepEqual(concurrent.map(view => view.status).sort(), [200, 409]);
  const friend = concurrent[0].status === 200 ? guest : outsider;
  const stranger = friend === guest ? outsider : guest;
  const joined = await call(path, friend);
  assert.equal(joined.seat, 2);
  assert.equal((await call(`${path}/join`, friend, {})).version, joined.version);
  assert.equal((await call(`${path}/move`, friend, { move: 1, version: joined.version })).status, 409);
  assert.equal((await call(`${path}/move`, stranger, { move: 1, version: joined.version })).status, 403);

  let current = joined;
  for (const [player, choice] of [[host, 0], [friend, 3], [host, 1], [friend, 4], [host, 2]]) {
    current = await call(`${path}/move`, player, { move: choice, version: current.version });
    assert.equal(current.status, 200);
  }
  assert.equal(current.match.winner, 1);
  assert.deepEqual(current.match.line.slice().sort(), [0, 1, 2]);
  assert.equal((await call(`${path}/move`, host, { move: 8, version: joined.version })).status, 409);
  assert.deepEqual((await call(`${path}/rematch`, friend, {})).match.rematch, [2]);
  const rematch = await call(`${path}/rematch`, host, {});
  assert.equal(rematch.match.turn, 2);
  assert.ok(rematch.match.board.every(value => value === 0));
  advance(1);
  assert.equal((await call(path, host)).status, 404);
});

test('Checkers requires captures and keeps the same turn through a multi-jump', () => {
  const rules = globalThis.GimpyMatchRules;
  const match = rules.start('checkers');
  match.board.fill(0);
  match.board[42] = match.board[44] = 1;
  match.board[33] = match.board[17] = match.board[5] = -1;
  assert.equal(rules.move('checkers', match, { from: 44, to: 35 }), false);
  assert.equal(rules.move('checkers', match, { from: 42, to: 24 }), true);
  assert.equal(match.turn, 1);
  assert.equal(match.chain, 24);
  assert.equal(rules.move('checkers', match, { from: 24, to: 10 }), true);
  assert.equal(match.turn, 2);
  assert.equal(match.board[33] + match.board[17], 0);
});

test('Reversi flips shells and finishes when neither player can move', () => {
  const rules = globalThis.GimpyMatchRules;
  const match = rules.start('reversi');
  const first = rules.view('reversi', match, 1, 0).legal[0];
  assert.equal(rules.move('reversi', match, first), true);
  assert.equal(match.board.filter(value => value === 1).length, 4);
  for (let index = 0; index < 64 && match.winner === null; index++) {
    const [choice] = rules.view('reversi', match, match.turn, 0).legal;
    assert.equal(rules.move('reversi', match, choice), true);
  }
  assert.ok([0, 1, 2].includes(match.winner));
});

test('Memory reveals only two flips and records who found the pair', () => {
  const rules = globalThis.GimpyMatchRules;
  const match = rules.start('memory');
  assert.ok(rules.view('memory', match, 2, 0).cards.every(value => value === null));
  const wrong = match.cards.findIndex(card => card !== match.cards[0]);
  assert.ok(rules.move('memory', match, 0, 1, 0));
  assert.ok(rules.move('memory', match, wrong, 1, 10));
  assert.equal(rules.view('memory', match, 2, 20).cards.filter(value => value !== null).length, 2);
  assert.equal(rules.move('memory', match, 0, 2, 20), false);
  assert.ok(rules.view('memory', match, 2, 2500).cards.every(value => value === null));
  const right = match.cards.findIndex((card, index) => index > 0 && card === match.cards[0]);
  assert.ok(rules.move('memory', match, 0, 2, 2500));
  assert.ok(rules.move('memory', match, right, 2, 2520));
  assert.equal(match.turn, 2);
  assert.equal(match.pairs[0], 2);
});

test('Wild Deck keeps both hands private and a Toll draws two and retains the turn', async () => {
  const rules = globalThis.GimpyMatchRules;
  const { call } = fixture();
  const host = crypto.randomUUID();
  const guest = crypto.randomUUID();
  const room = await call('rooms', host, { game: 'wild' });
  const path = `rooms/${room.id}`;
  const joined = await call(`${path}/join`, guest, {});
  assert.equal(joined.match.hand.length, 7);
  assert.equal(joined.match.otherCount, 7);
  for (const key of ['hands', 'deck', 'discards']) assert.ok(!Object.hasOwn(joined.match, key));
  const match = rules.start('wild');
  match.hands[0] = [{ clan: 'fire', rune: 'toll' }, { clan: 'fire', rune: '1' }];
  match.clan = 'fire';
  assert.ok(rules.move('wild', match, { type: 'card', index: 0 }));
  assert.equal(match.hands[1].length, 9);
  assert.equal(match.turn, 1);
  assert.ok(rules.move('wild', match, { type: 'card', index: 0 }));
  assert.equal(match.winner, 1);
});

test('All 21 games support rooms and challenges start only when both players are ready', async () => {
  const { call, advanceMs } = fixture();
  const games = (await call('games')).games;
  assert.equal(games.length, 21);
  assert.ok(games.includes('slimeworks'));
  for (const game of games) {
    const host = crypto.randomUUID();
    const guest = crypto.randomUUID();
    const created = await call('rooms', host, { game });
    assert.equal(created.status, 201);
    assert.equal((await call(`rooms/${created.id}/join`, guest, {})).status, 200);
  }
  const host = crypto.randomUUID();
  const guest = crypto.randomUUID();
  const race = await call('rooms', host, { game: 'sudoku' });
  const path = `rooms/${race.id}`;
  await call(`${path}/join`, guest, {});
  const move = (player, type, score, round = 1) => call(`${path}/move`, player, { round, move: { type, score } });
  assert.equal((await move(host, 'finish', 1)).status, 409);
  assert.equal((await move(host, 'ready')).match.startsAt, null);
  const ready = await move(guest, 'ready');
  assert.equal(ready.match.startsAt - ready.now, 4000);
  assert.equal(ready.match.seed, null);
  advanceMs(4000);
  const active = await call(path, host);
  assert.ok(Number.isInteger(active.match.seed));
  assert.equal(active.match.seed, (await call(path, guest)).match.seed);
  assert.equal((await move(guest, 'finish', 1, 2)).status, 409);
  assert.equal((await move(guest, 'finish', 1)).match.winner, 2);
  await call(`${path}/rematch`, host, {});
  assert.equal((await call(`${path}/rematch`, guest, {})).match.round, 2);
});

test('Score challenges accept simultaneous reports and settle at the end', async () => {
  const { call, advanceMs } = fixture();
  const host = crypto.randomUUID();
  const guest = crypto.randomUUID();
  const created = await call('rooms', host, { game: 'dice' });
  const path = `rooms/${created.id}`;
  const move = (player, type, score) => call(`${path}/move`, player, { round: 1, move: { type, score } });
  await call(`${path}/join`, guest, {});
  await move(host, 'ready');
  await move(guest, 'ready');
  advanceMs(4000);
  const scores = await Promise.all([move(host, 'progress', 100), move(guest, 'progress', 110)]);
  assert.ok(scores.every(result => result.status === 200));
  const active = await call(path, host);
  assert.deepEqual(active.match.entries.map(entry => entry.score), [100, 110]);
  advanceMs(360_500);
  assert.equal((await move(host, 'finish', 130)).status, 200);
  advanceMs(1500);
  assert.equal((await call(path, guest)).match.winner, 1);
});

test('Four in a Row uses gravity and calculates the winning line on the server', async () => {
  const { call } = fixture();
  const host = crypto.randomUUID();
  const guest = crypto.randomUUID();
  const room = await call('rooms', host, { game: 'four' });
  const path = `rooms/${room.id}`;
  let state = await call(`${path}/join`, guest, {});
  assert.equal((await call(`${path}/move`, host, { move: 7, version: state.version })).status, 409);
  for (let turn = 0; turn < 7; turn++) {
    state = await call(`${path}/move`, turn % 2 ? guest : host, { move: turn % 2, version: state.version });
    assert.equal(state.status, 200);
  }
  assert.equal(state.match.board[35], 1);
  assert.equal(state.match.board[36], 2);
  assert.deepEqual(state.match.line.slice().sort((a, b) => a - b), [14, 21, 28, 35]);
});

test('score boards keep each player’s best and separate weeks, games and all-time ranks', async () => {
  const { call, advance } = fixture();
  const player = crypto.randomUUID();
  const other = crypto.randomUUID();
  assert.equal((await call('scores/dice', player, { nickname: 'Bonkbone', score: 376 })).status, 400);
  assert.equal((await call('scores/dice', player, { nickname: '<b>', score: 65 })).status, 400);
  assert.equal((await call('scores/dice', player, { nickname: 'Cenari', score: 240 })).improved, true);
  assert.equal((await call('scores/dice', player, { nickname: 'Cenari', score: 200 })).improved, false);
  assert.equal((await call('scores/dice', other, { nickname: 'Gimpy', score: 255 })).improved, true);
  assert.deepEqual((await call('scores/dice?period=week', player)).entries, [
    { name: 'Gimpy', score: 255, yours: false }, { name: 'Cenari', score: 240, yours: true },
  ]);
  assert.deepEqual((await call('scores/bricks', player)).entries, []);
  advance(7);
  await call('scores/dice', player, { nickname: 'Cenari', score: 230 });
  assert.deepEqual((await call('scores/dice', player)).entries, [{ name: 'Cenari', score: 230, yours: true }]);
  assert.deepEqual((await call('scores/dice?period=all', player)).entries.map(row => row.score), [255, 240]);
});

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

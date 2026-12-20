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
  return { call, advance: days => { now += days * 86_400_000; } };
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
  assert.deepEqual(await call(path, guest), { status: 200, id: room.id, game: 'tic', seat: 0, occupied: false, version: 0, match: null });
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

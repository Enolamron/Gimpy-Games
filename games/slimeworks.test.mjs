import assert from 'node:assert/strict';
import test from 'node:test';
import './slimeworks-rules.js';

const { levels, neighbor, ports, trace } = globalThis.GimpySlimeworks;

function countRoutes(level) {
  const visited = new Set();
  let found = 0;
  function walk(tile, entry) {
    if (found >= 2) return;
    const kind = level.kinds[tile];
    const lane = `${tile}:${kind === 'X' ? entry % 2 : 0}`;
    if (visited.has(lane)) return;
    visited.add(lane);
    const exits = kind === 'L' ? [(entry + 1) % 4, (entry + 3) % 4] : [entry ^ 2];
    for (const exit of exits) {
      const next = neighbor(level.size, tile, exit);
      if (next >= 0) walk(next, exit ^ 2);
      else if (tile === level.outlet && exit === 1) found++;
    }
    visited.delete(lane);
  }
  walk(level.inlet, 3);
  return found;
}

test('Twenty distinct puzzles have a unique route and start disconnected', () => {
  assert.equal(levels.length, 20);
  assert.equal(new Set(levels.map(level => level.kinds)).size, 20);
  for (const level of levels) {
    assert.equal(level.kinds.length, level.size ** 2, level.name);
    assert.equal(level.outlet % level.size, level.size - 1, level.name);
    assert.ok(level.solution.every(Number.isInteger), level.name);
    assert.equal(countRoutes(level), 1, level.name);
    assert.ok(!trace(level, level.initial).filled, level.name);
    const solved = trace(level, level.solution);
    assert.ok(solved.filled, level.name);
    for (let tile = 0; tile < level.kinds.length; tile++) {
      if (solved.wet[tile] && level.kinds[tile] !== 'X') {
        const turned = [...level.solution];
        turned[tile] = (turned[tile] + 1) % 4;
        assert.ok(!trace(level, turned).filled, `${level.name}, tile ${tile}`);
      }
    }
  }
});

test('A crossover passes slime in a single lane and rotating an elbow changes both ports', () => {
  const level = { size: 3, inlet: 3, outlet: 5, kinds: 'IIIIXIIII' };
  const result = trace(level, Array(9).fill(0));
  assert.equal(result.filled, true);
  assert.equal(result.wet[4], 10);
  assert.deepEqual([0, 1, 2, 3].map(turn => ports('L', turn)), [3, 6, 12, 9]);
  assert.ok(trace(levels.at(-1), levels.at(-1).solution).wet.filter(mask => mask === 15).length >= 5);
});

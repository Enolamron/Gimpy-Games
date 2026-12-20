'use strict';

globalThis.GimpySlimeworks = (() => {
  const directions = 'URDL';
  const basePorts = { I: 10, L: 3, X: 15 };
  const regions = [
    { id: 'marsh', name: 'Reedtail Marsh', chambers: [
      ['Willow Valve', 5, 1, 'RDDRDRRU', 'IIIIIILLIIIIILIILLLLIILIL'],
      ['Lily Sluice', 5, 3, 'UURURRRD', 'ILIILLLILLILLIILIILIIIIII'],
      ['Otter’s Aqueduct', 5, 0, 'DDRRUURRDDLDRD', 'LLLILIIIIILILLLIIILLILILL'],
      ['Fog Gate', 5, 1, 'RDDRULLDDRRRRU', 'LIIIIILIIILXLIIILLLLLIIIL'],
      ['The Willow Cistern', 5, 3, 'RRULLDDRRRRUUUU', 'ILIILIILLILILIIXILIILIIIL'],
    ] },
    { id: 'caldera', name: 'Magmunch’s Caldera', chambers: [
      ['Coalbellow Boiler', 6, 0, 'RDRURRRDLDDDLLULURRRRDD', 'ILLIILLLLLLLLLIIXLLLLIIILILILLIIIILI'],
      ['Obsidian Span', 6, 4, 'URRRRRDLDLLLUUURRRRU', 'IIIIILIIIILLILIIILLXIIILLIIILLILIILI'],
      ['The Copper Forge', 6, 2, 'RRURULLLDDDRDDLURRRDRUR', 'LIILLLILLLLLXILILILLIIIILXILLILLILLL'],
      ['Cinder Stairs', 6, 5, 'RULUURRDLUUULDRRURDRUR', 'LLLLLILXLLLLLXLLIIILLIIILLIIIIILIIII'],
      ['Magmunch’s Smelter', 6, 3, 'DRRUULDRRRRDLLUURR', 'LIIIIIILIIIIILLLIILLXXILLILLILILILLL'],
    ] },
    { id: 'amethyst', name: 'Amethyst Deep', chambers: [
      ['Gecko Shaft', 6, 1, 'URRRRDDLURRDDLLLDDLURRDRR', 'LIIILILIILXLIIILLIIILIILILXLLIILLLII'],
      ['Prism Pool', 6, 4, 'RDLUUUUURDRRRULDDRDRUUU', 'LLILLLILIXLIIILLLIILIILLXLIIIILLIIII'],
      ['Terran Quarry', 6, 3, 'DDRUURRRDLUULLULURRDDDDDRRRU', 'LILLIILLILIIILXLLILLXXLIIIILLLLLLIIL'],
      ['Violet Silo', 6, 0, 'RRRDLDDDLLDRUUUULDRRRDDRDR', 'IIILIILLLLIILXXLIILIIIILLXLLLILLLILI'],
      ['The Sapphire Geode', 6, 5, 'UURRDDRUUULLDDRRRDRUUU', 'LIIIIIILIIIIILILLLLXLILIILXXLILILLLL'],
    ] },
    { id: 'crypt', name: 'Lanternbone Crypt', chambers: [
      ['Gravegob’s Pump', 7, 1, 'DDDRRDLLDRUUUUURURRDRURDDDDLLURDDR', 'ILLILLLLLLILLIIILLLIIIIILLLILXLILXLLXLILLILLIIIIL'],
      ['The Amber Reliquary', 7, 5, 'DRURRRULUUUURDDLLURRRUR', 'IIILLLILILXXLIILLXLIIILIIIIIIILLLIILLIILIILLLIILI'],
      ['Skullgate Aqueduct', 7, 2, 'RUULDDDRRRRDDDLURRUUUUURDLLULDDRRRDD', 'LLLLLLLIILILXLXLILIXLLIIILIIIIILIILIILLXLIILLLLII'],
      ['The Long Lantern Stair', 7, 6, 'URRUUUULLURDDRRRDDLLLDDRRRRRUUUUU', 'LLIIILILXLIIILILXILLIILIIIIIILXILIILXLIILILLIIIIL'],
      ['Moonwell Reservoir', 7, 0, 'RDRRRRULDDDLUUULDDRRRDDDDRU', 'ILLLLLIILXXXLILILXXLIILILLIILLIIIIIILILIILIILLILL'],
    ] },
  ];

  function neighbor(size, index, direction) {
    if (direction === 0) return index < size ? -1 : index - size;
    if (direction === 1) return index % size === size - 1 ? -1 : index + 1;
    if (direction === 2) return index >= size * (size - 1) ? -1 : index + size;
    return index % size === 0 ? -1 : index - 1;
  }

  function ports(kind, turns) {
    const mask = basePorts[kind];
    return ((mask << turns) | (mask >>> (4 - turns))) & 15;
  }

  // The masks use north, east, south and west in clockwise bit order.
  function trace(level, angles) {
    const { size, inlet, outlet, kinds } = level;
    const wet = new Uint8Array(kinds.length);
    let index = inlet;
    let entry = 3;
    let previous = { index: inlet, direction: 3 };
    for (;;) {
      const open = ports(kinds[index], angles[index]);
      if (!(open & (1 << entry))) return { wet, filled: false, leak: previous };
      if (wet[index] & (1 << entry)) return { wet, filled: false, leak: null };
      const lane = kinds[index] === 'X' ? (1 << entry) | (1 << (entry ^ 2)) : open;
      wet[index] |= lane;
      const exit = Math.log2(lane ^ (1 << entry));
      const next = neighbor(size, index, exit);
      if (next < 0) {
        const filled = index === outlet && exit === 1;
        return { wet, filled, leak: filled ? null : { index, direction: exit } };
      }
      previous = { index, direction: exit };
      index = next;
      entry = exit ^ 2;
    }
  }

  let number = 0;
  const levels = regions.flatMap(region => region.chambers.map(([name, size, row, route, kinds]) => {
    const id = ++number;
    const inlet = row * size;
    const solvedMasks = Array(size * size).fill(0);
    let index = inlet;
    solvedMasks[index] = 8;
    for (const step of route) {
      const direction = directions.indexOf(step);
      solvedMasks[index] |= 1 << direction;
      index = neighbor(size, index, direction);
      solvedMasks[index] |= 1 << (direction ^ 2);
    }
    solvedMasks[index] |= 2;
    const solution = [...kinds].map((kind, tile) => solvedMasks[tile] ?
      [0, 1, 2, 3].find(turn => ports(kind, turn) === solvedMasks[tile]) : (tile * 23 + id * 7) % 4);
    const movable = solvedMasks.flatMap((mask, tile) => mask && kinds[tile] !== 'X' ? [tile] : []);
    const scrambleOrder = movable.map(tile => ({ tile, order: Math.imul(tile + 37, id * 271 + 719) % 823 }))
      .sort((a, b) => a.order - b.order).map(entry => entry.tile);
    const turnsToMix = Math.min(movable.length, 3 + Math.floor(id * 1.2));
    const jumbled = new Set(scrambleOrder.slice(0, turnsToMix));
    const initial = solution.map((turn, tile) => jumbled.has(tile) ?
      (turn + (kinds[tile] === 'I' ? 1 : 1 + (tile + id) % 3)) % 4 : turn);
    return { id, name, region: region.id, world: region.name, size, inlet, outlet: index, kinds, initial, solution };
  }));

  return { levels, neighbor, ports, trace };
})();

'use strict';

globalThis.GimpyMatchRules = (() => {
  const games = Object.freeze({
    tic: { width: 3, height: 3, length: 3, gravity: false, marks: ['', 'X', 'O'], pieces: ['', 'Bones', 'Skulls'] },
    four: { width: 7, height: 6, length: 4, gravity: true, marks: [0, 1, 2], pieces: ['', 'Emberimp', 'Droplurk'] },
  });
  const axes = [[1, 0], [0, 1], [1, 1], [1, -1]];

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

  function start(game, starter = 1) {
    const { width, height } = games[game];
    return { board: Array(width * height).fill(0), starter, turn: starter, line: [], winner: null, rematch: [] };
  }

  function move(game, match, choice) {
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

  return { games, resultAt, landingIndex, start, move };
})();

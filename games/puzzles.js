'use strict';

(() => {
  const { games, shuffle, pick, grid, button, element, surface, controls, directionPad, swipe, arrows } = Playroom;
  const digits = [1, 2, 3, 4, 5, 6, 7, 8, 9];
  const sudokuUnits = grid(9, 9, (_, row, col) => [row, 9 + col, 18 + Math.floor(row / 3) * 3 + Math.floor(col / 3)]);

  function sudokuSolutions(board) {
    const masks = Array(27).fill(0);
    board.forEach((value, index) => { if (value) sudokuUnits[index].forEach(unit => { masks[unit] |= 1 << value; }); });

    function count() {
      let best = -1;
      let options;
      for (let index = 0; index < board.length; index++) {
        if (board[index]) continue;
        const occupied = sudokuUnits[index].reduce((mask, unit) => mask | masks[unit], 0);
        const available = digits.filter(number => !(occupied & (1 << number)));
        if (!available.length) return 0;
        if (best < 0 || available.length < options.length) { best = index; options = available; }
        if (available.length === 1) break;
      }
      if (best < 0) return 1;
      let solutions = 0;
      for (const number of options) {
        board[best] = number;
        sudokuUnits[best].forEach(unit => { masks[unit] ^= 1 << number; });
        solutions += count();
        sudokuUnits[best].forEach(unit => { masks[unit] ^= 1 << number; });
        board[best] = 0;
        if (solutions >= 2) break;
      }
      return solutions;
    }

    return count();
  }

  function sudokuPuzzle(holes, random) {
    const order = () => shuffle([0, 1, 2], random).flatMap(block => shuffle([0, 1, 2], random).map(inner => block * 3 + inner));
    const rows = order();
    const cols = order();
    const values = shuffle(digits, random);
    const solution = grid(9, 9, (_, row, col) => values[(3 * rows[row] + Math.floor(rows[row] / 3) + cols[col]) % 9]);
    const puzzle = [...solution];
    for (const index of shuffle(puzzle.map((_, index) => index), random)) {
      puzzle[index] = 0;
      if (sudokuSolutions(puzzle) === 1) holes--;
      else puzzle[index] = solution[index];
      if (!holes) break;
    }
    return { puzzle, solution };
  }

  games.sudoku = context => {
    const difficulty = element('select', 'control');
    difficulty.setAttribute('aria-label', 'Sudoku difficulty');
    const levels = { Easy: 36, Medium: 45, Hard: 52 };
    Object.keys(levels).forEach(level => difficulty.add(new Option(level)));
    difficulty.value = 'Medium';
    difficulty.addEventListener('change', reset);
    if (!context.challenge) controls(context, difficulty).classList.add('sudoku-tools');
    const board = surface(context, 9, 'sudoku-grid');
    const cells = grid(9, 9, (index, row, col) => {
      const cell = button('', () => {
        if (index === current && isWrong(index)) enter(0);
        else select(index);
      }, { className: 'cell' });
      cell.classList.toggle('frame-right', col === 2 || col === 5);
      cell.classList.toggle('frame-bottom', row === 2 || row === 5);
      return cell;
    });
    board.append(...cells);
    const keypad = controls(context, ...digits.map(value => button(String(value), () => enter(value), { className: 'control number-key' })));
    keypad.classList.add('sudoku-keypad');
    const notes = button('Notes', () => { noteMode = !noteMode; render(); }, { pressed: false });
    const erase = button('Erase', () => enter(0));
    controls(context, notes, erase);
    let values, solution, given, pencils, current, noteMode, ended;
    reset();

    function reset() {
      const deal = sudokuPuzzle(levels[difficulty.value], context.random);
      solution = deal.solution;
      given = deal.puzzle;
      values = [...given];
      pencils = grid(9, 9, () => new Set());
      current = given.indexOf(0);
      noteMode = ended = false;
      context.status('Complete the grid.');
      render();
    }

    function select(index) { current = index; render(); }

    function isWrong(index) {
      return Boolean(values[index]) && values[index] !== solution[index];
    }

    function enter(value) {
      if (ended || given[current]) return;
      if (noteMode && value && !values[current]) {
        const marks = pencils[current];
        if (marks.has(value)) marks.delete(value); else marks.add(value);
      } else {
        values[current] = value === values[current] && isWrong(current) ? 0 : value;
        pencils[current].clear();
        if (values.every((value, index) => value === solution[index])) {
          ended = true;
          context.status('Sudoku solved!', true);
          if (context.challenge) context.finishScore(1);
        } else {
          context.status(isWrong(current) ? `${value} doesn’t fit here. Tap again to clear it.` : 'Complete the grid.');
        }
      }
      render();
    }

    function render() {
      cells.forEach((cell, index) => {
        const value = values[index];
        const related = sudokuUnits[index].some(unit => sudokuUnits[current].includes(unit));
        cell.classList.toggle('given', Boolean(given[index]));
        cell.classList.toggle('related', related);
        cell.classList.toggle('selected', current === index);
        const wrong = isWrong(index);
        cell.classList.toggle('incorrect', wrong);
        cell.tabIndex = current === index ? 0 : -1;
        cell.setAttribute('aria-label', `Row ${Math.floor(index / 9) + 1}, column ${index % 9 + 1}: ${value || 'empty'}${given[index] ? ', given' : ''}${wrong ? ', incorrect' : ''}`);
        cell.textContent = value || '';
        if (!value && pencils[index].size) {
          const marks = element('span', 'pencil-marks');
          marks.append(...digits.map(digit => element('span', '', pencils[index].has(digit) ? digit : '')));
          cell.append(marks);
        }
      });
      notes.setAttribute('aria-pressed', noteMode);
      notes.disabled = erase.disabled = ended;
      for (const key of keypad.children) key.disabled = ended;
    }

    context.key(event => {
      if (/^[1-9]$/.test(event.key)) enter(Number(event.key));
      else if (['Backspace', 'Delete', '0'].includes(event.key)) enter(0);
      else if (arrows[event.key]) {
        const [dx, dy] = arrows[event.key];
        const row = Math.min(8, Math.max(0, Math.floor(current / 9) + dy));
        const col = Math.min(8, Math.max(0, current % 9 + dx));
        select(row * 9 + col);
        cells[current].focus();
      } else return;
      event.preventDefault();
    });
  };

  function neighbors(index, size) {
    const row = Math.floor(index / size);
    const col = index % size;
    return [-1, 0, 1].flatMap(dy => [-1, 0, 1].map(dx => [dx, dy])).filter(([dx, dy]) =>
      (dx || dy) && (!dx || !dy) && col + dx >= 0 && col + dx < size && row + dy >= 0 && row + dy < size,
    ).map(([dx, dy]) => (row + dy) * size + col + dx);
  }

  games.merge = context => {
    const size = 4;
    const values = Array(size * size).fill(0);
    let score = 0;
    let ended = false;
    const board = surface(context, size, 'merge-board swipe-board');
    const cells = values.map(() => element('span', 'cell'));
    board.append(...cells);
    const pad = directionPad(context, move);
    swipe(board, move);
    context.key(event => { if (arrows[event.key]) { event.preventDefault(); move(event.key); } });
    addTile(); addTile(); render();

    function addTile() {
      const empty = values.flatMap((value, index) => value ? [] : [index]);
      if (empty.length) values[pick(empty, context.random)] = context.random() < .9 ? 2 : 4;
    }

    function move(key) {
      if (ended) return;
      const [dx, dy] = arrows[key];
      let changed = false;
      for (let line = 0; line < size; line++) {
        const indices = Array.from({ length: size }, (_, position) => dy ? position * size + line : line * size + position);
        if (dx > 0 || dy > 0) indices.reverse();
        const numberLine = indices.map(index => values[index]).filter(Boolean);
        const merged = [];
        for (let index = 0; index < numberLine.length; index++) {
          let value = numberLine[index];
          if (value === numberLine[index + 1]) { value *= 2; score += value; index++; }
          merged.push(value);
        }
        indices.forEach((index, position) => {
          if (values[index] !== (merged[position] || 0)) changed = true;
          values[index] = merged[position] || 0;
        });
      }
      if (!changed) return;
      addTile();
      context.score(score);
      render();
    }

    function render() {
      cells.forEach((cell, index) => { cell.textContent = values[index] || ''; cell.dataset.value = values[index]; });
      const won = values.includes(1024);
      ended = won || (values.every(Boolean) && values.every((value, index) => !neighbors(index, size).some(cell => values[cell] === value)));
      if (ended && context.challenge) context.finishScore(score);
      context.status(won ? `You reached 1,024! Score: ${score}` : ended ? `Board full. Final score: ${score}` : `Score: ${score} · Goal: 1,024`, won);
      for (const control of pad.children) control.disabled = ended;
    }
  };

  const pictures = [
    ['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...', '.......'],
    ['...#...', '..###..', '.##.##.', '.#...#.', '.#####.', '##.#.##', '..#.#..'],
    ['..###..', '.#####.', '##.#.##', '...#...', '...#...', '...#.#.', '...###.'],
    ['..##...', '.####..', '##.####', '######.', '.######', '..###..', '.......'],
    ['...#...', '..###..', '...#...', '.#.#.#.', '..###..', '...#...', '..###..'],
    ['.......', '.####..', '.#..##.', '.#..#.#', '.#..##.', '..##...', '#######'],
  ];

  function runs(line) {
    return line.map(value => value ? '1' : '0').join('').split(/0+/).filter(Boolean).map(run => run.length).join(' ') || '0';
  }

  games.nonogram = context => {
    const pattern = pick(pictures, context.random).map(line => [...line].map(tile => tile === '#'));
    const size = pattern.length;
    const across = pattern.map(runs);
    const down = pattern.map((_, col) => runs(pattern.map(row => row[col])));
    const values = grid(size, size, () => 0);
    let markMode = false;
    let ended = false;
    const board = element('div', 'nonogram-board');
    board.style.setProperty('--columns', size);
    board.append(element('span', 'clue-corner'), ...down.map(clue => element('span', 'nonogram-clue vertical-clue', clue.split(' ').join('\n'))));
    const cells = grid(size, size, (index, row, col) => {
      if (col === 0) board.append(element('span', 'nonogram-clue', across[row]));
      const cell = button('', () => toggle(index, markMode ? -1 : 1), { className: 'cell' });
      cell.addEventListener('contextmenu', event => { event.preventDefault(); toggle(index, -1); });
      board.append(cell);
      return cell;
    });
    context.body.append(board);
    const marks = button('Mark blanks', () => { markMode = !markMode; marks.setAttribute('aria-pressed', markMode); }, { pressed: false });
    controls(context, marks);
    context.status('Use the number clues to fill the picture.');
    render();

    function toggle(index, kind) {
      if (ended) return;
      values[index] = values[index] === kind ? 0 : kind;
      const mask = values.map(value => value === 1);
      ended = across.every((clue, row) => runs(mask.slice(row * size, (row + 1) * size)) === clue) &&
        down.every((clue, col) => runs(pattern.map((_, row) => mask[row * size + col])) === clue);
      if (ended) {
        context.status('Picture complete!', true);
        marks.disabled = true;
        if (context.challenge) context.finishScore(1);
      }
      render();
    }

    function render() {
      cells.forEach((cell, index) => {
        cell.textContent = values[index] === -1 ? '×' : '';
        cell.classList.toggle('filled', values[index] === 1);
        cell.setAttribute('aria-label', `Row ${Math.floor(index / size) + 1}, column ${index % size + 1}, ${values[index] === 1 ? 'filled' : values[index] < 0 ? 'marked blank' : 'empty'}`);
      });
    }
  };

  games.lights = context => {
    const size = 5;
    const lights = Array(25).fill(false);
    let moves = 0;
    let ended = false;
    function flip(index) { [index, ...neighbors(index, size)].forEach(cell => { lights[cell] = !lights[cell]; }); }
    do { shuffle(lights.map((_, index) => index), context.random).slice(0, 7).forEach(flip); } while (!lights.some(Boolean));
    const board = surface(context, size, 'lights-board');
    const cells = grid(size, size, index => button('', () => {
      if (ended) return;
      flip(index);
      moves++;
      render();
    }, { className: 'cell' }));
    board.append(...cells);
    render();

    function render() {
      ended = !lights.some(Boolean);
      if (ended && context.challenge) context.finishScore(1);
      cells.forEach((cell, index) => {
        cell.classList.toggle('lit', lights[index]);
        cell.setAttribute('aria-label', `Row ${Math.floor(index / size) + 1}, column ${index % size + 1}, ${lights[index] ? 'on' : 'off'}`);
      });
      context.status(ended ? `Lights out in ${moves} moves!` : `Moves: ${moves} · Turn every light off.`, ended);
    }
  };

  games.slide = context => {
    const size = 4;
    const values = Array.from({ length: 16 }, (_, index) => (index + 1) % 16);
    let blank = 15;
    let previous = -1;
    let moves = 0;
    let ended = false;
    function swap(index) { [values[blank], values[index]] = [values[index], values[blank]]; blank = index; }
    do {
      for (let step = 0; step < 125; step++) {
        const target = pick(neighbors(blank, size).filter(index => index !== previous), context.random);
        previous = blank;
        swap(target);
      }
    } while (values.every((value, index) => value === (index + 1) % 16));
    const board = surface(context, size, 'slide-board');
    const cells = values.map((_, index) => button('', () => move(index), { className: 'cell' }));
    const numbers = cells.map(cell => {
      const label = element('span', 'slide-number');
      label.setAttribute('aria-hidden', 'true');
      cell.append(label);
      return label;
    });
    board.append(...cells);
    const pad = directionPad(context, steer);
    context.key(event => { if (arrows[event.key]) { event.preventDefault(); steer(event.key); } });
    render();

    function steer(key) {
      const [dx, dy] = arrows[key];
      const col = blank % size + dx;
      const row = Math.floor(blank / size) + dy;
      if (col >= 0 && col < size && row >= 0 && row < size) move(row * size + col);
    }

    function move(index) {
      if (ended || !neighbors(blank, size).includes(index)) return;
      swap(index);
      moves++;
      render();
    }

    function render() {
      ended = values.every((value, index) => value === (index + 1) % 16);
      if (ended && context.challenge) context.finishScore(1);
      cells.forEach((cell, index) => {
        numbers[index].textContent = values[index] || '';
        cell.classList.toggle('blank', index === blank);
        cell.setAttribute('aria-label', values[index] ? `Tile ${values[index]}` : 'Empty square');
      });
      context.status(ended ? `Solved in ${moves} moves!` : `Moves: ${moves}`, ended);
      for (const control of pad.children) control.disabled = ended;
    }
  };
})();

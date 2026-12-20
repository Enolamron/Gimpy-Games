'use strict';

(() => {
  const { games, grid, button, element, surface, controls, pick } = Playroom;
  const { resultAt, landingIndex, checkersJumps, checkersLegal, reversiLegal } = GimpyMatchRules;

  function addOpponent(context, change) {
    const select = element('select', 'control');
    select.setAttribute('aria-label', 'Opponent');
    select.add(new Option('Play Gimpy', 'computer'));
    select.add(new Option('Two players', 'local'));
    select.addEventListener('change', change);
    controls(context, select);
    return select;
  }

  games.tic = context => {
    const piece = { X: 'Bones', O: 'Skulls' };
    const opponent = addOpponent(context, reset);
    const board = surface(context, 3, 'tic-board');
    const cells = grid(3, 3, (index, row, col) => button('', () => move(index), { className: 'cell', label: `Row ${row + 1}, column ${col + 1}` }));
    board.append(...cells);
    let values, turn, ended, line, message;
    reset();

    function reset() {
      values = Array(9).fill('');
      turn = 'X';
      ended = false;
      line = [];
      message = '';
      render();
    }

    function move(index) {
      if (values[index] || ended) return;
      play(index);
      if (!ended && opponent.value === 'computer') {
        const empty = values.flatMap((value, cell) => value ? [] : [cell]);
        function winning(value) {
          return empty.find(cell => {
            values[cell] = value;
            const wins = resultAt(values, 3, 3, cell, 3).length;
            values[cell] = '';
            return wins;
          });
        }
        play(winning('O') ?? winning('X') ?? (empty.includes(4) ? 4 : pick(empty)));
      }
      render();
    }

    function play(index) {
      values[index] = turn;
      line = resultAt(values, 3, 3, index, 3);
      if (line.length) { ended = true; message = `${piece[turn]} win!`; }
      else if (values.every(Boolean)) { ended = true; message = 'Draw.'; }
      else turn = turn === 'X' ? 'O' : 'X';
    }

    function render() {
      cells.forEach((cell, index) => {
        cell.textContent = values[index] === 'X' ? '×' : values[index] === 'O' ? '○' : '';
        cell.dataset.value = values[index];
        cell.classList.toggle('winning', line.includes(index));
        cell.setAttribute('aria-label', `Row ${Math.floor(index / 3) + 1}, column ${index % 3 + 1}, ${piece[values[index]] || 'empty'}`);
      });
      context.status(message || `${piece[turn]} to play.`, Boolean(line.length));
    }
  };

  games.four = context => {
    const width = 7;
    const height = 6;
    const columns = Array.from({ length: width }, (_, col) => col);
    const opponent = addOpponent(context, reset);
    const dropRow = element('div', 'four-drop');
    const drop = columns.map(col => button('↓', () => move(col), { className: 'control', label: `Drop in column ${col + 1}` }));
    dropRow.append(...drop);
    context.body.append(dropRow);
    const board = surface(context, width, 'four-board');
    const cells = grid(width, height, (_, row, col) => button('', () => move(col), { className: 'four-cell', label: `Row ${row + 1}, column ${col + 1}` }));
    board.append(...cells);
    const color = { 1: 'Emberimp', 2: 'Droplurk' };
    let values, turn, ended, line, message;
    reset();

    function reset() {
      values = Array(width * height).fill(0);
      turn = 1;
      ended = false;
      line = [];
      message = '';
      render();
    }

    function bottom(col) {
      return landingIndex(values, width, height, col);
    }

    function move(col) {
      const index = bottom(col);
      if (ended || index < 0) return;
      play(index);
      if (!ended && opponent.value === 'computer') {
        const options = columns.map(bottom).filter(index => index >= 0);
        const winning = player => options.find(index => {
          values[index] = player;
          const wins = resultAt(values, width, height, index, 4).length;
          values[index] = 0;
          return wins;
        });
        const ranked = options.map(index => {
          const col = index % width;
          let rating = 4 - Math.abs(3 - col) + Math.random();
          values[index] = 2;
          if (bottom(col) >= 0) {
            const above = bottom(col);
            values[above] = 1;
            if (resultAt(values, width, height, above, 4).length) rating -= 20;
            values[above] = 0;
          }
          values[index] = 0;
          return { index, rating };
        }).sort((a, b) => b.rating - a.rating);
        play(winning(2) ?? winning(1) ?? ranked[0].index);
      }
      render();
    }

    function play(index) {
      values[index] = turn;
      line = resultAt(values, width, height, index, 4);
      if (line.length) { ended = true; message = `${color[turn]} wins!`; }
      else if (values.every(Boolean)) { ended = true; message = 'Board full. Draw.'; }
      else turn = 3 - turn;
    }

    function render() {
      cells.forEach((cell, index) => {
        cell.dataset.value = values[index];
        cell.classList.toggle('winning', line.includes(index));
        cell.tabIndex = -1;
        cell.setAttribute('aria-label', `Row ${Math.floor(index / width) + 1}, column ${index % width + 1}, ${color[values[index]] || 'empty'}`);
      });
      drop.forEach((control, col) => { control.disabled = ended || bottom(col) === -1; });
      context.status(message || `${color[turn]} to play.`, Boolean(line.length));
    }
  };

  games.checkers = context => {
    const values = grid(8, 8, (_, row, col) => (row + col) % 2 ? (row < 3 ? -1 : row > 4 ? 1 : 0) : 0);
    const board = surface(context, 8, 'checkers-board');
    const cells = grid(8, 8, (index, row, col) => button('', () => select(index), { className: `cell ${(row + col) % 2 ? 'dark-square' : 'light-square'}` }));
    board.append(...cells);
    let turn = 1;
    let selected = -1;
    let continuing = false;
    let quietMoves = 0;
    let message = '';
    let ended = false;
    const occurrences = new Map();
    let options = legal();
    const color = value => value > 0 ? 'Pebbles' : 'Moss';
    render();

    function legal() { return checkersLegal(values, turn); }

    function select(index) {
      if (ended) return;
      const move = options.find(move => move.from === selected && move.to === index);
      if (!move) {
        if (!continuing && options.some(move => move.from === index)) selected = selected === index ? -1 : index;
        render();
        return;
      }
      const piece = values[selected];
      const crowned = Math.abs(piece) === 1 && (turn > 0 ? index < 8 : index >= 56);
      values[index] = crowned ? turn * 2 : piece;
      values[selected] = 0;
      if (move.cut >= 0) {
        values[move.cut] = 0;
        quietMoves = 0;
        const further = crowned ? [] : checkersJumps(values, index, true);
        if (further.length) { options = further; selected = index; continuing = true; render(); return; }
      } else quietMoves = crowned ? 0 : quietMoves + 1;
      continuing = false;
      selected = -1;
      turn *= -1;
      options = legal();
      const position = `${turn}:${values.join(',')}`;
      occurrences.set(position, (occurrences.get(position) || 0) + 1);
      if (!options.length) { message = `${color(-turn)} wins!`; ended = true; }
      else if (quietMoves >= 80 || occurrences.get(position) >= 3) { message = 'Draw.'; ended = true; }
      render();
    }

    function render() {
      cells.forEach((cell, index) => {
        const piece = values[index];
        const target = options.some(move => move.from === selected && move.to === index);
        cell.textContent = Math.abs(piece) === 2 ? '♛' : '';
        cell.dataset.value = Math.sign(piece);
        cell.classList.toggle('selected', index === selected);
        cell.classList.toggle('available', target);
        cell.setAttribute('aria-label', `Row ${Math.floor(index / 8) + 1}, column ${index % 8 + 1}, ${piece ? `${color(piece)} ${Math.abs(piece) === 2 ? 'king' : 'piece'}` : target ? 'legal destination' : 'empty'}`);
      });
      const hint = continuing ? ' · Finish the jump sequence' : options.some(move => move.cut >= 0) ? ' · Capture required' : '';
      context.status(message || `${color(turn)} to play${hint}.`, ended && message !== 'Draw.');
    }
  };

  games.reversi = context => {
    const values = Array(64).fill(0);
    values[27] = values[36] = -1;
    values[28] = values[35] = 1;
    const board = surface(context, 8, 'reversi-board');
    const cells = values.map((_, index) => button('', () => play(index), { className: 'cell' }));
    board.append(...cells);
    let turn = 1;
    let available = legal(turn);
    let ended = false;
    let message = '';
    const color = value => value > 0 ? 'Tide' : 'Pearl';
    render();

    function legal(player) { return reversiLegal(values, player); }

    function play(index) {
      if (ended || !available.has(index)) return;
      [index, ...available.get(index)].forEach(cell => { values[cell] = turn; });
      turn *= -1;
      available = legal(turn);
      message = '';
      if (!available.size) {
        const old = turn;
        turn *= -1;
        available = legal(turn);
        if (available.size) message = `${color(old)} passes. `;
        else ended = true;
      }
      render();
    }

    function render() {
      cells.forEach((cell, index) => {
        cell.dataset.value = values[index];
        cell.classList.toggle('available', available.has(index));
        cell.setAttribute('aria-label', `Row ${Math.floor(index / 8) + 1}, column ${index % 8 + 1}, ${values[index] ? color(values[index]) : available.has(index) ? 'legal move' : 'empty'}`);
      });
      const green = values.filter(value => value === 1).length;
      const cream = values.filter(value => value === -1).length;
      const tally = `${green} tide · ${cream} pearl`;
      context.status(ended ? `${green === cream ? 'Draw' : `${color(green - cream)} wins`} · ${tally}` : `${message}${color(turn)} to play · ${tally}`, ended && green !== cream);
    }
  };
})();

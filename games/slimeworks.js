'use strict';

(() => {
  const { games, button, element, arrows } = Playroom;
  const { levels, neighbor, ports, trace } = GimpySlimeworks;
  const key = 'gimpy.slimeworks.1';
  const pieceNames = { I: 'straight', L: 'elbow', X: 'crossover' };
  const directionNames = ['north', 'east', 'south', 'west'];
  const spriteCache = new Map();

  function chamberArt(id) {
    const number = String(id).padStart(2, '0');
    return `url('${new URL(`assets/slimeworks/${number}.webp`, document.baseURI).href}')`;
  }

  function paintPipe(kind, wet) {
    const name = `${kind}:${wet}`;
    if (spriteCache.has(name)) return spriteCache.get(name);
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 128;
    const ink = canvas.getContext('2d');
    ink.scale(1.28, 1.28);

    function metal(points, colors) {
      const wash = ink.createLinearGradient(...points);
      colors.forEach(([position, color]) => wash.addColorStop(position, color));
      return wash;
    }

    function tube(shape, lit, bubbles) {
      const vertical = shape === 'vertical';
      const wash = vertical ? [28, 0, 72, 0] : [0, 28, 0, 72];
      ink.beginPath();
      if (shape === 'elbow') {
        ink.moveTo(50, 0); ink.lineTo(50, 14); ink.quadraticCurveTo(50, 50, 86, 50); ink.lineTo(100, 50);
      } else if (vertical) { ink.moveTo(50, 0); ink.lineTo(50, 100); }
      else { ink.moveTo(0, 50); ink.lineTo(100, 50); }
      ink.lineWidth = 39;
      ink.strokeStyle = '#241410';
      ink.shadowBlur = 5;
      ink.shadowColor = '#100b11dc';
      ink.stroke();
      ink.shadowBlur = 0;
      ink.lineWidth = 34;
      ink.strokeStyle = metal(wash, [[0, '#855239'], [.20, '#b48057'], [.39, '#8b573b'], [.75, '#4f2e28'], [1, '#270f16']]);
      ink.stroke();
      ink.lineWidth = 22;
      ink.strokeStyle = lit ? metal(wash, [[0, '#76a80e'], [.28, '#e0ff60'], [.52, '#baff23'], [.72, '#80df0d'], [1, '#42531b']]) :
        metal(wash, [[0, '#623a32'], [.35, '#ad785a'], [.47, '#865341'], [.72, '#623b32'], [1, '#3a2222']]);
      ink.stroke();
      if (!lit) return;
      for (const [x, y, radius] of bubbles) {
        ink.beginPath();
        ink.arc(x, y, radius, 0, Math.PI * 2);
        ink.fillStyle = '#d9ff5680';
        ink.fill();
        ink.strokeStyle = '#f4ffa6cc';
        ink.lineWidth = .8;
        ink.stroke();
      }
    }

    function collar(direction) {
      ink.save();
      ink.translate(50, 50);
      ink.rotate(direction * Math.PI / 2);
      ink.translate(-50, -50);
      ink.fillStyle = '#44221b';
      ink.beginPath();
      ink.roundRect(26, 2, 48, 14, 3);
      ink.fill();
      ink.fillStyle = metal([27, 0, 73, 0], [[0, '#925020'], [.24, '#ffcb79'], [.45, '#c88841'], [.67, '#99612f'], [1, '#ed9c4c']]);
      ink.beginPath();
      ink.roundRect(27, 3, 46, 10, 2);
      ink.fill();
      ink.fillStyle = '#ffdfa67a';
      ink.fillRect(32, 4, 36, 2);
      ink.fillStyle = '#643717';
      ink.fillRect(28, 11, 44, 2);
      ink.restore();
    }

    if (kind === 'X') tube('vertical', wet & 5, [[51, 23, 2], [47, 78, 3]]);
    if (kind === 'L') tube('elbow', wet, [[48, 22, 3], [57, 45, 2], [76, 53, 3]]);
    else tube('horizontal', wet & 10, [[23, 48, 3], [48, 54, 2], [72, 47, 4]]);
    const open = ports(kind, 0);
    for (let dir = 0; dir < 4; dir++) if (open & (1 << dir)) collar(dir);
    const sprite = canvas.toDataURL();
    spriteCache.set(name, sprite);
    return sprite;
  }

  function readProgress() {
    try {
      const saved = JSON.parse(localStorage.getItem(key));
      if (saved && Number.isInteger(saved.selected) && levels[saved.selected] && saved.boards && saved.best) return saved;
    } catch {}
    return { selected: 0, boards: {}, best: {} };
  }

  games.slimeworks = context => {
    const progress = readProgress();
    const challenge = context.challenge;
    const play = element('section', 'slimeworks');
    const scene = element('div', 'slime-scene');
    const chamber = element('div', 'slime-chamber');
    const title = element('strong', 'slime-chamber-name');
    const count = element('span', 'slime-chamber-count');
    chamber.append(title, count);
    const rig = element('div', 'slime-rig');
    const board = element('div', 'slime-grid');
    board.setAttribute('aria-label', 'Rotating pipe puzzle');
    const inlet = element('div', 'slime-inlet');
    inlet.setAttribute('role', 'img');
    inlet.setAttribute('aria-label', 'Slime pump');
    const tank = element('div', 'slime-tank');
    const glass = element('div', 'slime-glass');
    glass.append(element('div', 'slime-liquid'));
    tank.append(element('span', 'slime-gauge'), glass);
    tank.setAttribute('role', 'img');
    const assembly = element('div', 'slime-assembly');
    assembly.append(inlet, board, tank);
    rig.append(assembly);
    scene.append(chamber, rig);
    const actions = element('div', 'slime-actions');
    const choose = button('Puzzles', showPuzzles);
    const reset = button('Reset', () => load(selected, true));
    const next = button('Next puzzle', () => load(selected + 1), { className: 'control primary' });
    const movesLabel = element('strong', 'slime-moves');
    if (!challenge) actions.append(choose, reset, next);
    actions.append(movesLabel);
    play.append(scene, actions);
    context.body.append(play);

    const dialog = challenge ? null : element('dialog', 'rules-dialog slime-puzzles');
    let selected = challenge ? Math.floor(context.random() * levels.length) : progress.selected;
    let level;
    let angles;
    let displayTurns;
    let moves;
    let filled;
    let focusIndex;
    let tiles;
    let menu;
    if (dialog) {
      const heading = element('h2', '', 'Choose a puzzle');
      heading.id = 'slime-puzzles-title';
      dialog.setAttribute('aria-labelledby', heading.id);
      const close = button('×', () => dialog.close(), { className: 'control rules-close', label: 'Close puzzle list' });
      const header = element('header', 'rules-header');
      header.append(heading, close);
      menu = element('div', 'rules-content slime-puzzle-list');
      menu.tabIndex = 0;
      dialog.append(header, menu);
      play.append(dialog);
      dialog.addEventListener('close', () => choose.focus());
    }
    load(selected);

    function save() {
      if (challenge) return;
      progress.selected = selected;
      progress.boards[level.id] = { angles, moves };
      try { localStorage.setItem(key, JSON.stringify(progress)); } catch {}
    }

    function load(index, fresh = false) {
      selected = index;
      level = levels[index];
      const previous = challenge || fresh ? null : progress.boards[level.id];
      const valid = previous?.angles?.length === level.kinds.length && Array.isArray(previous.angles) &&
        previous.angles.every(value => Number.isInteger(value) && value >= 0 && value <= 3);
      angles = valid ? [...previous.angles] : [...level.initial];
      moves = valid && Number.isSafeInteger(previous.moves) && previous.moves >= 0 ? previous.moves : 0;
      displayTurns = [...angles];
      focusIndex = level.inlet;
      filled = false;
      scene.dataset.region = level.region;
      scene.style.setProperty('--chamber-art', chamberArt(level.id));
      assembly.style.setProperty('--inlet-y', `${(Math.floor(level.inlet / level.size) + .5) * 100 / level.size}%`);
      assembly.style.setProperty('--outlet-y', `${(Math.floor(level.outlet / level.size) + .5) * 100 / level.size}%`);
      board.style.setProperty('--slime-size', level.size);
      title.textContent = level.name;
      count.textContent = `Puzzle ${level.id} / ${levels.length}`;
      tiles = [...level.kinds].map((kind, tile) => {
        const rotator = button('', () => turn(tile), { className: 'slime-tile' });
        const pipe = element('img', 'slime-pipe');
        pipe.alt = '';
        pipe.draggable = false;
        rotator.append(pipe);
        rotator.dataset.kind = kind;
        rotator.addEventListener('focus', () => focusTile(tile));
        return { rotator, pipe };
      });
      board.replaceChildren(...tiles.map(tile => tile.rotator));
      update();
      save();
    }

    function focusTile(tile) {
      tiles[focusIndex].rotator.tabIndex = -1;
      focusIndex = tile;
      tiles[focusIndex].rotator.tabIndex = 0;
    }

    function turn(tile) {
      if (filled || level.kinds[tile] === 'X') return;
      angles[tile] = (angles[tile] + 1) % 4;
      displayTurns[tile]++;
      moves++;
      update(true);
      save();
    }

    function update(fromMove = false) {
      const flow = trace(level, angles);
      filled = flow.filled;
      for (const [index, { rotator, pipe }] of tiles.entries()) {
        const kind = level.kinds[index];
        const glow = kind === 'X' ? flow.wet[index] : flow.wet[index] ? ports(kind, 0) : 0;
        const sprite = paintPipe(kind, glow);
        if (pipe.getAttribute('src') !== sprite) pipe.src = sprite;
        pipe.style.transform = `rotate(${displayTurns[index] * 90}deg)`;
        rotator.tabIndex = index === focusIndex ? 0 : -1;
        rotator.classList.toggle('wet', Boolean(glow));
        rotator.dataset.leak = flow.leak?.index === index ? directionNames[flow.leak.direction] : '';
        rotator.setAttribute('aria-disabled', String(filled || kind === 'X'));
        const open = directionNames.filter((_, dir) => ports(kind, angles[index]) & (1 << dir)).join(' and ');
        rotator.setAttribute('aria-label', `Row ${Math.floor(index / level.size) + 1}, column ${index % level.size + 1}, ${pieceNames[kind]}, ${open}${glow ? ', carrying slime' : ''}`);
      }
      play.classList.toggle('slime-filled', filled);
      tank.setAttribute('aria-label', filled ? 'Slime tank filled' : 'Empty slime tank');
      movesLabel.textContent = `Moves ${moves}`;
      next.hidden = !filled || selected === levels.length - 1;
      if (!filled) { context.status('Tap a pipe to rotate it.'); return; }
      if (!challenge) progress.best[level.id] = Math.min(progress.best[level.id] ?? Infinity, moves);
      context.status(!challenge && Object.keys(progress.best).length === levels.length ?
        'All 20 slimeworks restored!' : 'Tank filled!', true);
      if (fromMove && challenge) context.finishScore(1);
    }

    function showPuzzles() {
      const groups = new Map();
      for (const chamber of levels) {
        if (!groups.has(chamber.world)) {
          const group = element('section', 'slime-puzzle-group');
          const buttons = element('div', 'slime-puzzle-buttons');
          group.append(element('h3', '', chamber.world), buttons);
          groups.set(chamber.world, group);
        }
        const done = Number.isFinite(progress.best[chamber.id]);
        const control = button(`${chamber.id}${done ? ' ✓' : ''}`, () => {
          dialog.close();
          load(chamber.id - 1);
        }, { label: `Puzzle ${chamber.id}, ${chamber.name}${done ? `, best ${progress.best[chamber.id]} moves` : ''}` });
        control.style.setProperty('--puzzle-art', chamberArt(chamber.id));
        if (chamber.id === level.id) control.setAttribute('aria-current', 'true');
        groups.get(chamber.world).lastElementChild.append(control);
      }
      menu.replaceChildren(...groups.values());
      dialog.showModal();
      menu.querySelector('[aria-current]')?.focus();
    }

    context.key(event => {
      if (!board.contains(event.target) || !arrows[event.key]) return;
      event.preventDefault();
      const index = neighbor(level.size, focusIndex, ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft'].indexOf(event.key));
      if (index >= 0) tiles[index].rotator.focus();
    });
    return () => { if (dialog?.open) dialog.close(); };
  };
})();

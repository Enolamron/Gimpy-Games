'use strict';

(() => {
  const { games, button, element, shuffle } = Playroom;
  const chambers = [
    ['Cinder Gate', ['BBBOBBB', '.BBBBB.', 'BB...BB', '..BBB..']],
    ['Ember Stair', ['BBB....', 'BBBB...', '.BBBBB.', '..BBBBB', '...BBBB']],
    ['Cinder Crown', ['B.BOB.B', 'BOBOBOB', '.BBBBB.', '..BBB..']],
    ['Furnace Teeth', ['OBOBOBO', 'BBBBBBB', 'B.B.B.B', '.BBBBB.']],
    ['Basalt Banners', ['OOB.BOO', 'BOB.BOB', 'BBB.BBB', 'B.B.B.B']],
    ['Obsidian Vault', ['OOBBBOO', 'OBOBOBO', 'BB...BB', '.BBOBB.', '..BBB..']],
    ['Goozle’s Gullet', ['BBBOBBB', 'B.OBO.B', 'BB...BB', 'BBOBOBB', '..BBB..']],
    ['Slick Stacks', ['BBO.OBB', 'BBO.OBB', '......B', 'BOBBBBO', '.BBBBB.']],
    ['Sludge Run', ['BBBO...', '...OBBB', 'BBB.OOB', 'BOO.BBB', '.BBBBB.']],
    ['Bogbone Bridge', ['OO...OO', 'BBOBOBB', '.BBBBB.', 'BOB.BOB', 'BB...BB']],
    ['Frostbite Ring', ['..BOB..', '.OBBBO.', 'BO...OB', 'BO...OB', '.OBBBO.', '..BOB..']],
    ['Frozen Cascade', ['OBB.OOB', '.OBBBBO', '..BBB..', 'OBBBB..', 'BOO.OBO']],
    ['Glacier Teeth', ['BOBOBOB', 'OBOBOBO', 'BBB.BBB', '.BOBOB.', '...B...']],
    ['Frostfall Foundry', ['OOBBBOO', 'OBBOBBO', '.BOBOB.', 'BBBOBBB', '.BBBBB.']],
    ['Hydra’s Roost', ['BB.O.BB', 'BBOBOBB', '..BBB..', '.OOBBB.', '.BBOBO.', 'BO...OB']],
    ['Violet Hourglass', ['OOBBBOO', '.OBOBO.', '..BBB..', '..BBB..', '.OBOBO.', 'OOBBBOO']],
    ['Split Spires', ['B.O.O.B', 'BOB.BOB', 'OBO.OBO', 'BBB.BBB', '...O...', '..BBB..']],
    ['Titan Forge', ['OBOBOBO', 'OBOBOBO', 'BBOOOBB', 'B.....B', '.BBBBB.']],
    ['Phoenix Arch', ['..OOO..', '.OBBBO.', 'OOBBBOO', 'BO...OB', 'BBB.BBB', 'B.....B']],
    ['Roaring Caldera', ['OBO.OBO', 'OBBOBBO', 'BBBOBBB', '.OOOOO.', '.B.B.B.', '..BBB..']],
    ['Magma Labyrinth', ['OOOBBOO', 'B.BOB.B', 'OBOBOBO', 'B.BOB.B', 'BBBBBBB', 'O.....O']],
    ['Ember Citadel', ['O.OBO.O', 'OBBOBBO', 'OBOBOBO', '.OBOBO.', 'BOBBBOB', '..BBB..']],
    ['Dragon’s Crown', ['OBOBOBO', 'BOBOBOB', '.OBOBO.', 'BOOOOOB', 'B.BBB.B', '..BBB..']],
    ['Magmunch’s Hoard', ['OOOBOOO', 'OBBOBBO', 'OBOBOBO', '.BOOOB.', 'OBBBBBO', '..BOB..']],
  ];
  const powers = {
    S: { name: 'Goozle Slime', badge: 'Slime', color: '#bbec71', icon: '●', tile: 0, seconds: 12, rule: 'Makes the paddle sticky for 12 seconds. A stuck ball waits for your next tap or click.' },
    V: { name: 'Magma Volley', badge: 'Magma', color: '#ff9d59', icon: '▲', tile: 1, seconds: 9, rule: 'Fires two streams of molten shots for 9 seconds.' },
    I: { name: 'Frostbite', badge: 'Frost', color: '#a8efff', icon: '❄', tile: 2, seconds: 10, rule: 'Slows every ball for 10 seconds.' },
    M: { name: 'Hydra Split', badge: 'Hydra', color: '#d7acff', icon: '✣', tile: 3, rule: 'Spawns two more balls, up to five at once.' },
    G: { name: 'Titan Guard', badge: 'Guard', color: '#ffe086', icon: '↔', tile: 4, seconds: 12, rule: 'Widens the paddle for 12 seconds and catches one missed ball with a glowing floor.' },
    H: { name: 'Phoenix Heart', badge: 'Heart', color: '#ff98b6', icon: '♥', tile: 5, rule: 'Adds a spare fireball, up to five. A full stock earns 75 points instead.' },
  };

  games.bricks = context => {
    const width = 480;
    const height = 465;
    const radius = 7;
    const guardY = height - 12;
    const homeWidth = 82;
    const paddle = { x: width / 2, y: height - 28, width: homeWidth };
    const held = new Set();
    const particles = [];
    const drops = [];
    const shots = [];
    const expiry = new Map();
    const listeners = new AbortController();
    const scope = { signal: listeners.signal };
    let layout, bricks, balls, remaining;
    let powerBag = [];
    let entryScore = 0;
    let level = 0;
    let lives = 3;
    let score = 0;
    let combo = 0;
    let ward = false;
    let nextVolley = 0;
    let time = 0;
    let last = 0;
    let frame;
    let mode = 'ready';
    let gesture;
    let pointerType;
    let locked = false;
    let suppressMenu = false;
    let previousEffects = '';

    const field = element('div', 'lava-field');
    const canvas = element('canvas', 'brick-canvas lava-canvas');
    canvas.width = width;
    canvas.height = height;
    canvas.setAttribute('aria-label', 'Lava Smash playing field');
    const paint = canvas.getContext('2d');
    const backdrop = new Image();
    const atlas = new Image();
    backdrop.src = 'assets/covers/bricks.webp';
    atlas.src = 'assets/lava-bricks.webp';
    for (const image of [backdrop, atlas]) image.addEventListener('load', draw, scope);

    const track = element('div', 'lava-track');
    const start = button('', null, { className: 'lava-thumb' });
    const symbol = element('span', 'lava-thumb-icon');
    symbol.setAttribute('aria-hidden', 'true');
    start.append(symbol);
    track.append(start);
    const legend = element('p', 'lava-legend');
    const effects = element('p', 'lava-effects');
    effects.hidden = true;
    const guide = element('details', 'lava-guide');
    const tips = element('ul');
    for (const power of Object.values(powers)) {
      const entry = element('li');
      const chip = element('span', 'lava-chip', power.icon);
      chip.style.setProperty('--chip', power.color);
      chip.setAttribute('aria-hidden', 'true');
      const text = element('span');
      text.append(element('strong', '', power.name), document.createTextNode(` ${power.rule}`));
      entry.append(chip, text);
      tips.append(entry);
    }
    const guideTitle = element('summary', '', 'Brick powers');
    guide.append(guideTitle, tips);
    field.append(canvas, track, legend, effects, guide);
    context.body.append(field);

    start.addEventListener('click', event => { if (event.detail === 0) useThumb(); });
    track.addEventListener('pointerdown', grabTrack);
    track.addEventListener('pointermove', dragTrack);
    track.addEventListener('pointerup', releaseTrack);
    track.addEventListener('lostpointercapture', event => { if (gesture?.id === event.pointerId) gesture = null; });
    canvas.addEventListener('pointerdown', event => {
      if (event.button === 2 && document.pointerLockElement === canvas) {
        suppressMenu = true;
        event.preventDefault();
        pause();
        return;
      }
      suppressMenu = false;
      if (!event.isPrimary || event.button !== 0 || gesture) return;
      pointerType = event.pointerType;
      if (document.pointerLockElement === canvas) return;
      if (pointerType !== 'mouse') canvas.setPointerCapture(event.pointerId);
      point(event);
    });
    canvas.addEventListener('pointermove', point);
    canvas.addEventListener('click', event => {
      if ((event.pointerType || pointerType) !== 'mouse' || event.button !== 0 || mode === 'ended') return;
      launch();
      lockMouse();
    });
    document.addEventListener('mousemove', event => {
      if (document.pointerLockElement === canvas) shift(event.movementX * width / canvas.clientWidth);
    }, scope);
    document.addEventListener('pointerlockchange', () => {
      const wasLocked = locked;
      locked = document.pointerLockElement === canvas;
      if (wasLocked && !locked) pause();
      updateControls();
    }, scope);
    document.addEventListener('contextmenu', event => {
      if (!suppressMenu && document.pointerLockElement !== canvas) return;
      suppressMenu = false;
      event.preventDefault();
      pause();
    }, scope);
    context.key(event => {
      if (event.key === 'Escape' && mode === 'running') { pause(); return; }
      if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
      event.preventDefault();
      held.add(event.key);
      if (mode !== 'running' && !event.repeat) shift(event.key === 'ArrowLeft' ? -25 : 25);
    });
    window.addEventListener('keyup', event => held.delete(event.key), scope);
    window.addEventListener('blur', pause, scope);
    context.onRulesOpen(pause);
    guide.addEventListener('toggle', () => { if (guide.open) pause(); });
    openChamber();
    report();
    return () => {
      cancelAnimationFrame(frame);
      listeners.abort();
      unlockMouse();
    };

    function lockMouse() {
      if (!canvas.requestPointerLock || document.pointerLockElement) return;
      try { canvas.requestPointerLock()?.catch(() => {}); } catch {}
    }

    function unlockMouse() {
      if (document.pointerLockElement === canvas) document.exitPointerLock();
    }

    function openChamber() {
      entryScore = score;
      if (!powerBag.length) powerBag = shuffle(Object.keys(powers), context.random);
      const pair = powerBag.splice(0, 2);
      layout = chambers[level][1].flatMap((row, y) => Array.from(row).flatMap((kind, x) => kind === '.' ? [] : [{
        x: 13 + x * 65, y: 23 + y * 32, w: 61, h: 28, kind, row: y,
      }]));
      const ordinaryBricks = shuffle(layout.filter(brick => brick.kind === 'B'), context.random);
      ordinaryBricks.slice(0, 4 + Math.floor(level / 8)).forEach((brick, index) => { brick.kind = pair[index % pair.length]; });
      guideTitle.textContent = `Brick powers · ${pair.map(kind => powers[kind].badge).join(' + ')}`;
      build();
    }

    function build() {
      bricks = layout.map(brick => ({ ...brick, hp: brick.kind === 'O' ? 2 : 1 }));
      remaining = bricks.length;
      particles.length = 0;
      resetServe();
    }

    function resetServe() {
      combo = 0;
      ward = false;
      expiry.clear();
      drops.length = shots.length = 0;
      paddle.width = homeWidth;
      balls = [{ x: paddle.x, y: paddle.y - radius, dx: level % 2 ? -128 : 122, dy: -272 - level * 4.5, docked: true }];
      updateEffects();
      updateControls();
      draw();
    }

    function point(event) {
      if (gesture || document.pointerLockElement === canvas) return;
      const rect = canvas.getBoundingClientRect();
      shift((event.clientX - rect.left) * width / rect.width - paddle.x);
    }

    function grabTrack(event) {
      if (!event.isPrimary || event.button !== 0 || mode === 'ended') return;
      const onThumb = start.contains(event.target);
      const rect = track.getBoundingClientRect();
      gesture = {
        id: event.pointerId, x: event.clientX, y: event.clientY, onThumb, moved: false,
        offset: onThumb ? event.clientX - (rect.left + paddle.x / width * rect.width) : 0,
      };
      track.setPointerCapture(event.pointerId);
      if (!onThumb) dragTrack(event);
    }

    function dragTrack(event) {
      if (gesture?.id !== event.pointerId) return;
      if (Math.hypot(event.clientX - gesture.x, event.clientY - gesture.y) >= 7) gesture.moved = true;
      if (gesture.onThumb && !gesture.moved) return;
      const rect = track.getBoundingClientRect();
      shift((event.clientX - gesture.offset - rect.left) * width / rect.width - paddle.x);
    }

    function releaseTrack(event) {
      if (gesture?.id !== event.pointerId) return;
      dragTrack(event);
      const tap = gesture.onThumb && !gesture.moved;
      gesture = null;
      if (tap) useThumb();
    }

    function updateControls() {
      const stuck = mode === 'running' && balls.some(ball => ball.docked);
      const action = mode === 'retry' ? 'retry' : mode === 'paused' ? 'resume' : mode === 'ready' || stuck ? 'launch' : 'pause';
      const label = stuck ? 'Release stuck fireball' : { retry: 'Retry this chamber', resume: 'Resume', launch: 'Launch fireball', pause: 'Pause' }[action];
      start.dataset.action = action;
      symbol.textContent = action === 'retry' ? '↻' : '';
      start.setAttribute('aria-label', label);
      start.title = label;
      legend.textContent = mode === 'ended' ? '' : mode === 'retry' ? 'Tap to retry this chamber' : locked
        ? `${stuck ? 'Click to release · ' : ''}Esc or right-click to unlock`
        : stuck ? 'Ball stuck · Tap or click to release' : `Drag to steer · Tap to ${action}`;
    }

    function shift(amount) {
      if (mode === 'ended') return;
      const x = Math.max(paddle.width / 2, Math.min(width - paddle.width / 2, paddle.x + amount));
      if (x === paddle.x) return;
      paddle.x = x;
      track.style.setProperty('--paddle-x', `${100 * x / width}%`);
      for (const ball of balls) if (ball.docked) ball.x = x;
      if (mode !== 'running') draw();
    }

    function pause() {
      held.clear();
      if (mode === 'running') {
        cancelAnimationFrame(frame);
        mode = 'paused';
        report('Paused.');
      }
      unlockMouse();
      updateControls();
    }

    function useThumb() {
      if (mode === 'running' && !balls.some(ball => ball.docked)) pause();
      else launch();
    }

    function launch() {
      if (mode === 'ended') return;
      if (mode === 'retry') {
        context.clearFinishedScore?.();
        lives = 3;
        score = entryScore;
        mode = 'ready';
        build();
      }
      balls.forEach(ball => { ball.docked = false; });
      if (mode !== 'running') {
        mode = 'running';
        last = 0;
        frame = requestAnimationFrame(tick);
      }
      updateControls();
      report();
    }

    function report(message = '') {
      context.status(`${chambers[level][0]} ${level + 1}/${chambers.length} · Score ${score} · Lives ${lives}${balls.length > 1 ? ` · ${balls.length} balls` : ''}${combo > 1 ? ` · ${combo}× combo` : ''}${message ? ` · ${message}` : ''}`);
    }

    function active(kind) { return (expiry.get(kind) || 0) > time; }

    function updateEffects() {
      const labels = [...expiry].filter(([, until]) => until > time).map(([kind, until]) => `${powers[kind].badge} ${Math.ceil(until - time)}s`);
      if (ward && active('G')) labels.push('Net ready');
      const status = labels.join(' · ');
      if (status === previousEffects) return;
      previousEffects = status;
      effects.textContent = status;
      effects.hidden = !status;
    }

    function tick(now) {
      if (mode !== 'running') return;
      const dt = last ? Math.min(.033, (now - last) / 1000) : 0;
      last = now;
      time += dt;
      paddle.width = active('G') ? 139 : homeWidth;
      const steer = Number(held.has('ArrowRight')) - Number(held.has('ArrowLeft'));
      shift(steer * 380 * dt);
      tickDrops(dt);
      if (active('V') && time >= nextVolley) {
        shots.push({ x: paddle.x - paddle.width * .36, y: paddle.y - 7 }, { x: paddle.x + paddle.width * .36, y: paddle.y - 7 });
        nextVolley = time + .42;
      }
      for (let step = 0; step < 3 && mode === 'running'; step++) {
        advanceBalls(dt / 3);
        advanceShots(dt / 3);
        if (!remaining) clearChamber();
        else if (!balls.length) loseLife();
      }
      if (mode === 'running') {
        if (dt) for (const ball of balls) if (!ball.docked) emit(ball.x, ball.y, active('I') ? '#91e7ff' : '#ff9148', 2, true);
        tickParticles(dt);
        updateEffects();
        frame = requestAnimationFrame(tick);
      }
      draw();
    }

    function advanceBalls(dt) {
      if (active('I')) dt *= .62;
      let bounced = false;
      for (let index = balls.length - 1; index >= 0; index--) {
        const ball = balls[index];
        if (ball.docked) continue;
        const oldX = ball.x;
        const oldY = ball.y;
        ball.x += ball.dx * dt;
        ball.y += ball.dy * dt;
        if (ball.x < radius || ball.x > width - radius) {
          ball.x = Math.max(radius, Math.min(width - radius, ball.x));
          ball.dx *= -1;
        }
        if (ball.y < radius) { ball.y = radius; ball.dy = Math.abs(ball.dy); }
        if (ball.dy > 0 && oldY + radius <= paddle.y && ball.y + radius >= paddle.y && Math.abs(ball.x - paddle.x) <= paddle.width / 2 + radius) {
          const offset = (ball.x - paddle.x) / (paddle.width / 2);
          const lateral = Math.max(-305, Math.min(305, offset * 275));
          ball.dx = Math.abs(lateral) < 25 ? Math.sign(lateral || ball.dx || 1) * 25 : lateral;
          ball.dy = -Math.max(245, Math.abs(ball.dy));
          ball.y = paddle.y - radius;
          if (active('S') && !balls.some(other => other.docked)) {
            ball.docked = true;
            ball.x = paddle.x;
            updateControls();
          }
          combo = 0;
          emit(ball.x, paddle.y, active('S') ? powers.S.color : '#ffb65c', 12);
          bounced = true;
        }
        const brick = bricks.find(piece => overlaps(piece, ball.x, ball.y, radius));
        if (brick) {
          if (oldX + radius <= brick.x || oldX - radius >= brick.x + brick.w) { ball.x = oldX; ball.dx *= -1; }
          else { ball.y = oldY; ball.dy *= -1; }
          crack(brick, ball.x, ball.y);
        }
        if (ward && active('G') && ball.dy > 0 && oldY + radius <= guardY && ball.y + radius >= guardY) {
          ward = false;
          ball.y = guardY - radius;
          ball.dy = -ball.dy;
          emit(ball.x, guardY, powers.G.color, 22);
          report('Titan net saved a ball!');
        }
        if (ball.y - radius > height) {
          balls.splice(index, 1);
          bounced = true;
        }
      }
      if (bounced && balls.length) report();
    }

    function overlaps(brick, x, y, r) {
      return brick.hp && x + r > brick.x && x - r < brick.x + brick.w && y + r > brick.y && y - r < brick.y + brick.h;
    }

    function advanceShots(dt) {
      for (let index = shots.length - 1; index >= 0; index--) {
        const shot = shots[index];
        shot.y -= 620 * dt;
        const brick = bricks.find(piece => overlaps(piece, shot.x, shot.y, 5));
        if (brick) crack(brick, shot.x, shot.y);
        if (brick || shot.y < -6) shots.splice(index, 1);
      }
    }

    function crack(brick, x, y) {
      brick.hp--;
      const power = powers[brick.kind];
      emit(x, y, power?.color || (brick.kind === 'O' ? '#c7a5ff' : '#ff884c'), brick.hp ? 8 : 16);
      if (brick.hp) return;
      remaining--;
      combo++;
      score += (power ? 20 : 10) + Math.min(20, (combo - 1) * 4);
      context.score(score);
      if (power) drops.push({ kind: brick.kind, x: brick.x + brick.w / 2, y: brick.y + brick.h / 2 });
      report();
    }

    function tickDrops(dt) {
      for (let index = drops.length - 1; index >= 0; index--) {
        const drop = drops[index];
        drop.y += 129 * dt;
        if (drop.y >= paddle.y - 11 && drop.y <= paddle.y + 14 && Math.abs(drop.x - paddle.x) <= paddle.width / 2 + 9) {
          drops.splice(index, 1);
          collect(drop);
        } else if (drop.y > height + 12) drops.splice(index, 1);
      }
    }

    function collect({ kind, x }) {
      const power = powers[kind];
      if (power.seconds) expiry.set(kind, time + power.seconds);
      let message = `${power.name}!`;
      if (kind === 'V') nextVolley = time;
      if (kind === 'G') ward = true;
      if (kind === 'M') {
        const source = balls.find(ball => !ball.docked) || balls[0];
        const n = Math.min(2, 5 - balls.length);
        const dy = -Math.max(225, Math.abs(source.dy));
        for (const dx of [-195, 195].slice(0, n)) balls.push({ x: source.x, y: source.y, dx, dy, docked: false });
        if (!n) message = 'Hydra Split · Five balls in play';
      }
      if (kind === 'H') {
        if (lives < 5) lives++;
        else { score += 75; context.score(score); message = 'Phoenix Heart · 75 bonus points'; }
      }
      emit(x, paddle.y, power.color, 23);
      updateEffects();
      report(message);
    }

    function clearChamber() {
      if (level + 1 === chambers.length) { finish(); return; }
      level++;
      lives = Math.max(3, lives);
      mode = 'ready';
      openChamber();
      report('Chamber cleared! Launch for the next gate.');
    }

    function loseLife() {
      lives--;
      if (!lives) {
        mode = 'retry';
        expiry.clear();
        drops.length = shots.length = 0;
        updateEffects();
        unlockMouse();
        updateControls();
        report('Out of fireballs.');
        context.finishScore?.(score);
        return;
      }
      mode = 'ready';
      resetServe();
      report('Fireball lost.');
    }

    function finish() {
      mode = 'ended';
      expiry.clear();
      start.disabled = true;
      updateEffects();
      updateControls();
      unlockMouse();
      context.status(`Magmunch’s hoard is clear! Score ${score}.`, true);
      context.finishScore?.(score);
    }

    function emit(x, y, color, count, trail = false) {
      for (let index = 0; index < count; index++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = Math.random() * (trail ? 23 : 125);
        const ttl = (trail ? .24 : .42) + Math.random() * .2;
        particles.push({ x, y, color, ttl, life: ttl, dx: Math.cos(angle) * speed, dy: Math.sin(angle) * speed, size: 1 + Math.random() * 3 });
      }
    }

    function tickParticles(dt) {
      for (let index = particles.length - 1; index >= 0; index--) {
        const mote = particles[index];
        mote.life -= dt;
        if (mote.life <= 0) { particles.splice(index, 1); continue; }
        mote.x += mote.dx * dt;
        mote.y += mote.dy * dt;
        mote.dy += dt * 110;
      }
    }

    function draw() {
      paint.fillStyle = '#201126';
      paint.fillRect(0, 0, width, height);
      if (backdrop.complete && backdrop.naturalWidth) {
        const scale = Math.max(width / backdrop.naturalWidth, height / backdrop.naturalHeight);
        const w = backdrop.naturalWidth * scale;
        const h = backdrop.naturalHeight * scale;
        paint.drawImage(backdrop, (width - w) / 2, (height - h) / 2, w, h);
      }
      const shade = paint.createLinearGradient(0, 0, 0, height);
      shade.addColorStop(0, '#151023ed');
      shade.addColorStop(.66, '#1e1421a9');
      shade.addColorStop(1, '#3c1612cb');
      paint.fillStyle = shade;
      paint.fillRect(0, 0, width, height);
      bricks.filter(brick => brick.hp).forEach(drawBrick);
      if (ward && active('G')) {
        paint.fillStyle = powers.G.color;
        paint.shadowBlur = 13;
        paint.shadowColor = powers.G.color;
        paint.fillRect(0, guardY, width, 3);
        paint.shadowBlur = 0;
      }
      particles.forEach(mote => {
        paint.globalAlpha = mote.life / mote.ttl;
        paint.fillStyle = mote.color;
        paint.fillRect(mote.x, mote.y, mote.size, mote.size);
      });
      paint.globalAlpha = 1;
      drops.forEach(drawDrop);
      drawPaddle();
      for (const shot of shots) glow(shot.x, shot.y, 5, '#ffce88', '#ff472c');
      const frosty = active('I');
      for (const ball of balls) glow(ball.x, ball.y, radius, frosty ? '#dbf8ff' : '#fff0bd', frosty ? '#4dcfff' : '#ff6526');
    }

    function drawPaddle() {
      const sticky = active('S') || (mode !== 'ready' && balls.some(ball => ball.docked));
      const color = sticky ? '#4e802b' : active('V') ? '#9e3929' : '#4b2030';
      paint.fillStyle = color;
      paint.beginPath();
      paint.roundRect(paddle.x - paddle.width / 2, paddle.y, paddle.width, 12, 5);
      paint.fill();
      paint.strokeStyle = sticky ? powers.S.color : active('G') ? powers.G.color : '#ff9b62';
      paint.lineWidth = 2;
      paint.stroke();
      if (sticky) {
        paint.fillStyle = '#92c451';
        for (const offset of [-.32, -.12, .16, .39]) {
          paint.beginPath();
          paint.ellipse(paddle.x + paddle.width * offset, paddle.y + 9, 3.5, 6, 0, 0, Math.PI * 2);
          paint.fill();
        }
      }
      if (active('V')) {
        glow(paddle.x - paddle.width * .36, paddle.y + 2, 4.5, '#ffcf86', '#ff6134');
        glow(paddle.x + paddle.width * .36, paddle.y + 2, 4.5, '#ffcf86', '#ff6134');
      }
    }

    function glow(x, y, r, fill, light) {
      paint.fillStyle = fill;
      paint.shadowColor = light;
      paint.shadowBlur = 15;
      paint.beginPath();
      paint.arc(x, y, r, 0, Math.PI * 2);
      paint.fill();
      paint.shadowBlur = 0;
    }

    function drawDrop({ kind, x, y }) {
      const { color, icon } = powers[kind];
      glow(x, y, 11, color, color);
      paint.fillStyle = '#211321';
      paint.font = 'bold 14px system-ui';
      paint.textBaseline = 'middle';
      paint.textAlign = 'center';
      paint.fillText(icon, x, y + 1);
    }

    function drawBrick({ x, y, w, h, kind, hp, row }) {
      const power = powers[kind];
      const tile = power?.tile ?? (kind === 'O' ? hp === 2 ? 7 : 8 : 6);
      if (atlas.complete && atlas.naturalWidth) {
        const sw = atlas.naturalWidth / 3;
        const sh = atlas.naturalHeight / 3;
        paint.drawImage(atlas, tile % 3 * sw, Math.floor(tile / 3) * sh, sw, sh, x, y, w, h);
        return;
      }
      paint.beginPath();
      paint.roundRect(x, y, w, h, 5);
      paint.fillStyle = kind === 'O' ? '#3b3052' : row % 2 ? '#653849' : '#654532';
      paint.fill();
      paint.strokeStyle = power?.color || (kind === 'O' ? hp === 2 ? '#ad87ce' : '#f7a5db' : '#d98d61');
      paint.lineWidth = 1.5;
      paint.stroke();
      if (power) {
        paint.fillStyle = power.color;
        paint.font = 'bold 17px system-ui';
        paint.textAlign = 'center';
        paint.textBaseline = 'middle';
        paint.fillText(power.icon, x + w / 2, y + h / 2);
      }
    }
  };
})();

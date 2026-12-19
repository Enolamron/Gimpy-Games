'use strict';

(() => {
  const { games, button, element, controls } = Playroom;
  const chambers = [
    ['Cinder Gate', ['BBGBGBB', 'BBBBBBB', '.BBBBB.', '..BBB..']],
    ['Obsidian Vault', ['OOBGBOO', 'OBOGOBO', 'BB...BB', '.BBOBB.', '..BBB..']],
    ['Magmunch’s Hoard', ['GBBOBBG', 'BOOGOOB', 'OOBOBOO', '.GOBOG.', '..GBG..']],
  ];

  games.bricks = context => {
    const width = 480;
    const height = 465;
    const radius = 7;
    const homeWidth = 82;
    const paddle = { x: width / 2, y: height - 28, width: homeWidth };
    const ball = { x: paddle.x, y: paddle.y - radius, dx: 118, dy: -280 };
    const held = new Set();
    const particles = [];
    const charms = [];
    let bricks = [];
    let level = 0;
    let lives = 3;
    let score = 0;
    let combo = 0;
    let wideUntil = 0;
    let time = 0;
    let last = 0;
    let frame;
    let mode = 'ready';
    const canvas = element('canvas', 'brick-canvas lava-canvas');
    canvas.width = width;
    canvas.height = height;
    canvas.setAttribute('aria-label', 'Lava Smash playing field. Drag to move the paddle.');
    const paint = canvas.getContext('2d');
    const backdrop = new Image();
    const fireball = new Image();
    backdrop.src = 'assets/covers/bricks.webp';
    fireball.src = 'assets/pieces/fireball.webp';
    backdrop.addEventListener('load', () => draw());
    fireball.addEventListener('load', () => draw());
    context.body.append(canvas);
    const start = button('Launch fireball', toggle, { className: 'control primary' });
    controls(context, button('←', () => shift(-36), { label: 'Move paddle left' }), start, button('→', () => shift(36), { label: 'Move paddle right' }));
    const legend = element('p', 'lava-legend', 'Drag to steer · Gold drops a wide-paddle charm');
    context.body.append(legend);

    canvas.addEventListener('pointerdown', event => { canvas.setPointerCapture(event.pointerId); point(event); });
    canvas.addEventListener('pointermove', point);
    context.key(event => {
      if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
      event.preventDefault();
      held.add(event.key);
      if (mode !== 'running' && !event.repeat) shift(event.key === 'ArrowLeft' ? -25 : 25);
    });
    const release = event => held.delete(event.key);
    window.addEventListener('keyup', release);
    window.addEventListener('blur', pause);
    build();
    report('Launch to break the gate.');
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('keyup', release);
      window.removeEventListener('blur', pause);
    };

    function build() {
      bricks = chambers[level][1].flatMap((row, y) => Array.from(row).flatMap((kind, x) => kind === '.' ? [] : [{
        x: 13 + x * 65, y: 29 + y * 32, w: 61, h: 26, kind, hp: kind === 'O' ? 2 : 1, row: y,
      }]));
      charms.length = 0;
      particles.length = 0;
      resetBall();
      draw();
    }

    function resetBall() {
      combo = 0;
      wideUntil = 0;
      paddle.width = homeWidth;
      Object.assign(ball, { x: paddle.x, y: paddle.y - radius, dx: level % 2 ? -125 : 118, dy: -280 - level * 28 });
    }

    function point(event) {
      const rect = canvas.getBoundingClientRect();
      shift((event.clientX - rect.left) * width / rect.width - paddle.x);
    }

    function shift(amount) {
      if (mode === 'ended') return;
      paddle.x = Math.max(paddle.width / 2, Math.min(width - paddle.width / 2, paddle.x + amount));
      if (mode === 'ready') ball.x = paddle.x;
      if (mode !== 'running') draw();
    }

    function pause() {
      held.clear();
      if (mode !== 'running') return;
      cancelAnimationFrame(frame);
      mode = 'paused';
      start.textContent = 'Resume';
      report('Paused.');
    }

    function toggle() {
      if (mode === 'ended') return;
      if (mode === 'running') { pause(); return; }
      mode = 'running';
      last = 0;
      start.textContent = 'Pause';
      report();
      frame = requestAnimationFrame(tick);
    }

    function report(message = '') {
      context.status(`${chambers[level][0]} ${level + 1}/3 · Score ${score} · Fireballs ${lives}${combo > 1 ? ` · ${combo}× combo` : ''}${message ? ` · ${message}` : ''}`);
    }

    function tick(now) {
      const dt = last ? Math.min(.03, (now - last) / 1000) : 0;
      last = now;
      time += dt;
      paddle.width = time < wideUntil ? 134 : homeWidth;
      const steer = Number(held.has('ArrowRight')) - Number(held.has('ArrowLeft'));
      shift(steer * 380 * dt);
      for (let step = 0; step < 3 && mode === 'running'; step++) advance(dt / 3);
      if (mode === 'running') {
        if (dt) emit(ball.x, ball.y, '#ff9148', 2, true);
        tickEffects(dt);
        frame = requestAnimationFrame(tick);
      }
      draw();
    }

    function advance(dt) {
      const old = { x: ball.x, y: ball.y };
      ball.x += ball.dx * dt;
      ball.y += ball.dy * dt;
      if (ball.x < radius || ball.x > width - radius) {
        ball.x = Math.max(radius, Math.min(width - radius, ball.x));
        ball.dx *= -1;
      }
      if (ball.y < radius) { ball.y = radius; ball.dy = Math.abs(ball.dy); }
      if (ball.dy > 0 && old.y + radius <= paddle.y && ball.y + radius >= paddle.y && Math.abs(ball.x - paddle.x) <= paddle.width / 2 + radius) {
        const offset = (ball.x - paddle.x) / (paddle.width / 2);
        const lateral = Math.max(-305, Math.min(305, offset * 275));
        ball.dx = Math.abs(lateral) < 25 ? Math.sign(lateral || ball.dx || 1) * 25 : lateral;
        ball.dy = -Math.max(245, Math.abs(ball.dy));
        ball.y = paddle.y - radius;
        combo = 0;
        emit(ball.x, paddle.y, '#ffb65c', 12);
        report();
      }
      const brick = bricks.find(({ hp, x, y, w, h }) => hp && ball.x + radius > x && ball.x - radius < x + w && ball.y + radius > y && ball.y - radius < y + h);
      if (brick) crack(brick, old);
      if (ball.y - radius > height && mode === 'running') {
        lives--;
        if (!lives) finish(false);
        else {
          mode = 'ready';
          start.textContent = 'Launch fireball';
          charms.length = 0;
          resetBall();
          report('Fireball lost.');
        }
      }
    }

    function crack(brick, old) {
      if (old.x + radius <= brick.x || old.x - radius >= brick.x + brick.w) { ball.x = old.x; ball.dx *= -1; }
      else { ball.y = old.y; ball.dy *= -1; }
      brick.hp--;
      const gold = brick.kind === 'G';
      emit(ball.x, ball.y, gold ? '#ffe471' : brick.kind === 'O' ? '#bd91ff' : '#ff7440', brick.hp ? 8 : 16);
      if (brick.hp) return;
      combo++;
      score += (gold ? 20 : 10) + Math.min(20, (combo - 1) * 4);
      context.score(score);
      if (gold) charms.push({ x: brick.x + brick.w / 2, y: brick.y + brick.h / 2 });
      if (bricks.some(piece => piece.hp)) report();
      else if (level + 1 === chambers.length) finish(true);
      else {
        level++;
        mode = 'ready';
        start.textContent = 'Next chamber';
        build();
        report('Chamber cleared! Ready for the next gate.');
      }
    }

    function tickEffects(dt) {
      for (let index = charms.length - 1; index >= 0; index--) {
        const charm = charms[index];
        charm.y += 117 * dt;
        if (charm.y > paddle.y - 7 && charm.y < paddle.y + 15 && Math.abs(charm.x - paddle.x) < paddle.width / 2 + 8) {
          wideUntil = time + 9;
          emit(charm.x, paddle.y, '#fff0a2', 22);
          charms.splice(index, 1);
          report('Paddle charm caught!');
        } else if (charm.y > height) charms.splice(index, 1);
      }
      for (let index = particles.length - 1; index >= 0; index--) {
        const mote = particles[index];
        mote.life -= dt;
        if (mote.life <= 0) { particles.splice(index, 1); continue; }
        mote.x += mote.dx * dt;
        mote.y += mote.dy * dt;
        mote.dy += dt * 110;
      }
    }

    function emit(x, y, color, count, trail = false) {
      for (let index = 0; index < count; index++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = Math.random() * (trail ? 23 : 125);
        const ttl = (trail ? .24 : .42) + Math.random() * .2;
        particles.push({ x, y, color, ttl, life: ttl, dx: Math.cos(angle) * speed, dy: Math.sin(angle) * speed, size: 1 + Math.random() * 3 });
      }
    }

    function finish(won) {
      mode = 'ended';
      start.disabled = true;
      context.status(won ? `Magmunch’s hoard is clear! Score ${score}.` : `Out of fireballs. Score ${score}.`, won);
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
      shade.addColorStop(0, '#181024dc');
      shade.addColorStop(.66, '#1e1421ae');
      shade.addColorStop(1, '#3c1612cb');
      paint.fillStyle = shade;
      paint.fillRect(0, 0, width, height);
      bricks.filter(brick => brick.hp).forEach(drawBrick);
      paint.strokeStyle = '#ff9b4d80';
      paint.lineWidth = 2;
      paint.beginPath();
      paint.moveTo(0, height - 7);
      paint.lineTo(width, height - 7);
      paint.stroke();
      particles.forEach(mote => {
        paint.globalAlpha = mote.life / mote.ttl;
        paint.fillStyle = mote.color;
        paint.fillRect(mote.x, mote.y, mote.size, mote.size);
      });
      paint.globalAlpha = 1;
      charms.forEach(charm => {
        paint.fillStyle = '#ffdd74';
        paint.shadowColor = '#ffa829';
        paint.shadowBlur = 16;
        paint.beginPath();
        paint.moveTo(charm.x, charm.y - 9);
        paint.lineTo(charm.x + 8, charm.y);
        paint.lineTo(charm.x, charm.y + 9);
        paint.lineTo(charm.x - 8, charm.y);
        paint.fill();
        paint.shadowBlur = 0;
      });
      paint.fillStyle = '#4b2030';
      paint.beginPath();
      paint.roundRect(paddle.x - paddle.width / 2, paddle.y, paddle.width, 12, 5);
      paint.fill();
      paint.strokeStyle = time < wideUntil ? '#ffd56b' : '#ff9b62';
      paint.stroke();
      paint.fillStyle = '#fff0bd';
      paint.shadowColor = '#ff6526';
      paint.shadowBlur = 18;
      paint.beginPath();
      paint.arc(ball.x, ball.y, radius, 0, Math.PI * 2);
      paint.fill();
      paint.shadowBlur = 0;
      if (fireball.complete && fireball.naturalWidth) {
        paint.save();
        paint.translate(ball.x, ball.y);
        paint.rotate(Math.atan2(ball.dy, ball.dx) + Math.PI * .75);
        paint.drawImage(fireball, -10, -24, 33, 33);
        paint.restore();
      }
    }

    function drawBrick({ x, y, w, h, kind, hp, row }) {
      const colors = kind === 'G' ? ['#e5a541', '#774020', '#ffde7b'] : kind === 'O' ? ['#554271', '#241a37', hp === 1 ? '#ffa162' : '#b28bd6'] : [row % 2 ? '#8d413f' : '#c05b3b', '#452031', '#ed825a'];
      const fill = paint.createLinearGradient(x, y, x, y + h);
      fill.addColorStop(0, colors[0]);
      fill.addColorStop(1, colors[1]);
      paint.beginPath();
      paint.roundRect(x, y, w, h, 5);
      paint.fillStyle = fill;
      paint.fill();
      paint.strokeStyle = colors[2];
      paint.lineWidth = 1.4;
      paint.stroke();
      paint.strokeStyle = `${colors[2]}a0`;
      paint.beginPath();
      paint.moveTo(x + 9, y + 7);
      paint.lineTo(x + 25, y + 7);
      paint.lineTo(x + 31, y + 17);
      paint.lineTo(x + 51, y + 18);
      paint.stroke();
      if (kind === 'G') {
        paint.fillStyle = '#fff0a4';
        paint.font = 'bold 17px Georgia';
        paint.textAlign = 'center';
        paint.fillText('✦', x + w / 2, y + 19);
      }
    }
  };
})();

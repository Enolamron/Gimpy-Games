'use strict';

(() => {
  const { games, pick, button, surface, controls } = Playroom;

  games.sequence = context => {
    const padNames = ['Green', 'Gold', 'Blue', 'Rose'];
    const icons = ['▲', '●', '■', '◆'];
    const pattern = [];
    let phase = 'ready';
    let position = 0;
    let score = 0;
    let active = -1;
    let flash = 0;
    let audio;
    let sound = true;
    const frequencies = [330, 440, 554, 660];
    const board = surface(context, 2, 'sequence-board');
    const pads = padNames.map((name, index) => button(icons[index], () => press(index), { className: `sequence-pad pad-${index}`, label: `${name}, ${index + 1}` }));
    board.append(...pads);
    const go = button('Play Galeek’s tune', () => { unlock(); nextRound(); }, { className: 'control primary' });
    const mute = button('Sound on', () => {
      sound = !sound;
      mute.textContent = sound ? 'Sound on' : 'Sound off';
      mute.setAttribute('aria-pressed', sound);
      if (sound) unlock();
    }, { pressed: true });
    controls(context, go, mute);
    context.status('Watch the pattern, then repeat it.');
    render();
    context.key(event => {
      if (/^[1-4]$/.test(event.key)) { event.preventDefault(); press(Number(event.key) - 1); }
    });
    return () => { if (audio) audio.close().catch(() => {}); };

    function unlock() {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!sound || !Audio) return;
      try { audio ||= new Audio(); audio.resume().catch(() => {}); } catch {}
    }

    function tone(index) {
      if (!sound || audio?.state !== 'running') return;
      const now = audio.currentTime;
      [1, 2.76].forEach((multiplier, part) => {
        const oscillator = audio.createOscillator();
        const volume = audio.createGain();
        oscillator.frequency.value = frequencies[index] * multiplier;
        volume.gain.setValueAtTime(part === 0 ? .09 : .019, now);
        volume.gain.exponentialRampToValueAtTime(.0002, now + .32 - part * .06);
        oscillator.connect(volume).connect(audio.destination);
        oscillator.start(now);
        oscillator.stop(now + .34);
      });
    }

    function pulse(index, duration) {
      const current = ++flash;
      active = index;
      tone(index);
      render();
      context.later(() => { if (current === flash) { active = -1; render(); } }, duration);
    }

    function nextRound() {
      phase = 'watch';
      position = 0;
      pattern.push(pick([0, 1, 2, 3], context.random));
      const interval = Math.max(440, 730 - pattern.length * 16);
      render();
      context.status(`Round ${pattern.length} · Watch the pads.`);
      pattern.forEach((index, step) => context.later(() => pulse(index, interval * .65), 260 + interval * step));
      context.later(() => {
        phase = 'play';
        context.status(`Your turn · Repeat ${pattern.length} ${pattern.length === 1 ? 'pad' : 'pads'}.`);
        render();
      }, 260 + interval * pattern.length);
    }

    function press(index) {
      if (phase !== 'play') return;
      pulse(index, 160);
      if (pattern[position] !== index) {
        phase = 'lost';
        context.status(`Wrong pad. You completed ${score} ${score === 1 ? 'round' : 'rounds'}.`);
        if (context.challenge) context.finishScore(score);
        render();
        return;
      }
      position++;
      if (position === pattern.length) {
        score++;
        context.score(score);
        phase = 'between';
        context.status(`Round ${score} complete.`, true);
        render();
        context.later(nextRound, 800);
      } else context.status(`Your turn · ${position} of ${pattern.length} entered.`);
    }

    function render() {
      go.disabled = phase !== 'ready';
      pads.forEach((pad, index) => { pad.classList.toggle('flash', active === index); pad.setAttribute('aria-disabled', phase !== 'play'); });
    }
  };

})();

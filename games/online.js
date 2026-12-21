'use strict';

window.GimpyOnline = (() => {
  const { button, element, grid } = Playroom;
  const rules = GimpyMatchRules;
  const siteHost = location.hostname;
  const local = ['localhost', '127.0.0.1'].includes(siteHost);
  const endpoint = local ? 'http://127.0.0.1:8787' : location.protocol === 'https:' ? window.GimpyOnlineEndpoint : '';
  const scoreGames = ['bricks', 'dice'];
  const practiceKey = 'gimpy.blackjack.practice';
  const roomIdPattern = /^[0-9a-f-]{36}$/;
  const playerKey = 'gimpy.online.player';
  const nicknameKey = 'gimpy.online.nickname';
  const unavailable = 'The online service is unavailable. Try again in a moment.';
  let player;
  let createdRoom;

  function saved(key) {
    try { return localStorage.getItem(key); } catch { return null; }
  }

  function save(key, value) {
    try { localStorage.setItem(key, value); } catch {}
  }

  function actor() {
    if (!player) {
      player = saved(playerKey) || crypto.randomUUID();
      save(playerKey, player);
    }
    return player;
  }

  async function request(path, { data, signal, identified = true } = {}) {
    if (!endpoint) throw new Error('Online play needs a connected server.');
    const headers = new Headers();
    if (identified) headers.set('Authorization', `Bearer ${actor()}`);
    const options = { headers, cache: 'no-store', signal };
    if (typeof AbortSignal.any === 'function' && typeof AbortSignal.timeout === 'function') {
      const timeout = AbortSignal.timeout(8000);
      options.signal = signal ? AbortSignal.any([signal, timeout]) : timeout;
    }
    if (data !== undefined) {
      options.method = 'POST';
      options.body = JSON.stringify(data);
      headers.set('Content-Type', 'application/json');
    }
    const response = await fetch(`${endpoint}/api/${path}`, options).catch(() => { throw new Error(unavailable); });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw Object.assign(new Error(result.error || unavailable), { status: response.status });
    return result;
  }

  function practiceWallet() {
    const raw = saved(practiceKey);
    try {
      const wallet = JSON.parse(raw);
      if (Number.isInteger(wallet?.version) && Number.isInteger(wallet?.balance)) return wallet;
    } catch {}
    return GimpyBlackjack.start();
  }

  const blackjack = {
    available: Boolean(endpoint),
    nickname: () => saved(nicknameKey) ?? '',
    async load(practice, signal) {
      return practice ? GimpyBlackjack.view(practiceWallet()) : request('blackjack', { signal });
    },
    async move(practice, data, signal) {
      if (!practice) {
        const wallet = await request('blackjack', { data, signal });
        if (data.type === 'nickname' && !wallet.stale) save(nicknameKey, wallet.nickname);
        return wallet;
      }
      const update = () => {
        const wallet = practiceWallet();
        if (data.version !== wallet.version) return { ...GimpyBlackjack.view(wallet), stale: true };
        if (!GimpyBlackjack.move(wallet, data)) throw Object.assign(new Error('That move is unavailable.'), { status: 409 });
        try { localStorage.setItem(practiceKey, JSON.stringify(wallet)); }
        catch { throw new Error('This browser could not save the practice purse. Allow site storage and try again.'); }
        return GimpyBlackjack.view(wallet);
      };
      return navigator.locks ? navigator.locks.request(practiceKey, { signal }, update) : update();
    },
  };

  function link(text, hash, className = 'control') {
    const node = element('a', className, text);
    node.href = hash;
    return node;
  }

  function cover(path) {
    return `url("${new URL(path, document.baseURI).href}")`;
  }

  function statusLine() {
    const status = element('p', 'online-status');
    status.setAttribute('role', 'status');
    return status;
  }

  function roomPage(root, item, id, makeRules) {
    const lifetime = new AbortController();
    const { signal } = lifetime;
    const path = id ? `rooms/${id}` : '';
    let pollTimer;
    let polling = false;
    let actionPending = false;
    let room;
    let paint;
    const mode = rules.games[item.id].challenge;
    const page = element('section', 'online-page room-page');
    page.style.setProperty('--accent', item.accent);
    const top = element('header', 'online-hero');
    top.style.setProperty('--online-cover', cover(item.cover));
    top.append(element('p', 'category-tag', 'Multiplayer'), element('h1', '', item.name));
    const panel = element('section', 'online-panel');
    const status = statusLine();
    const content = element('div', 'room-content');
    panel.append(content, status);
    page.append(link('← Back to solo game', `#game/${item.id}`, 'online-back'), top, panel);
    root.append(page);

    function stop() {
      lifetime.abort();
      clearTimeout(pollTimer);
    }

    function explain(title, message, control) {
      content.replaceChildren(element('h2', '', title), element('p', 'online-copy', message));
      if (control) content.append(control);
    }

    if (!endpoint) {
      explain('Online service is offline', 'You can still play the game on this device.');
      return stop;
    }

    if (!id) {
      const requestId = crypto.randomUUID();
      const create = button('Create room', async () => {
        create.disabled = true;
        status.textContent = 'Opening your room…';
        try {
          const result = await request('rooms', { data: { game: item.id, requestId }, signal });
          if (signal.aborted) return;
          createdRoom = result;
          location.hash = `room/${item.id}/${result.id}`;
        } catch (error) {
          if (!signal.aborted) status.textContent = error.message;
        } finally { create.disabled = false; }
      }, { className: 'control primary' });
      const intro = mode === 'race' ? 'Race to solve the same puzzle in a private room.' : mode === 'score' ?
        'Play the same challenge side by side. The best score wins.' : 'Create a private two-player room, then share the invite with your friend.';
      explain('Play with a friend', intro, create);
      return stop;
    }

    async function previewInvite() {
      status.textContent = 'Checking the invite…';
      try {
        const result = await request(path, { signal, identified: Boolean(saved(playerKey) || player) });
        if (signal.aborted) return;
        if (result.game !== item.id) throw new Error('This invite is for a different game.');
        status.textContent = '';
        if (!result.seat && result.occupied) {
          explain('Room is full', 'Both seats are taken. You can create a new room and invite your friend.', link('Create a room', `#room/${item.id}`));
          return;
        }
        const join = button(result.seat ? 'Rejoin game' : 'Join game', async () => {
          join.disabled = true;
          status.textContent = 'Joining the lobby…';
          try {
            const joined = await request(`${path}/join`, { data: {}, signal });
            if (!signal.aborted) enter(joined);
          } catch (error) {
            if (!signal.aborted) status.textContent = error.message;
          } finally { join.disabled = false; }
        }, { className: 'control primary' });
        explain(result.seat ? 'Return to your room' : 'You’re invited to play', result.seat ?
          'Tap Rejoin game to return to your match.' :
          'By tapping Join game, you agree to join this room and play with the person who invited you. Opening the link only shows this invitation.', join);
      } catch (error) {
        if (signal.aborted) return;
        status.textContent = '';
        const retry = error.status === 404 ? link('Create a room', `#room/${item.id}`) : button('Try again', previewInvite);
        explain(error.status === 404 ? 'Room unavailable' : 'Can’t open the invite', error.message, retry);
      }
    }

    function enter(result) {
      if (result.id !== id || result.game !== item.id || !result.seat) return;
      room = result;
      status.textContent = '';
      paint = null;
      if (!room.occupied) renderLobby(content, item, id, status);
      refresh();
      schedule();
    }

    function refresh() {
      if (room.occupied && !paint) {
        paint = ['tic', 'four'].includes(item.id) ? multiplayerBoard(content, item.id, play, rematch) :
          GimpyOnlineMatch.create(content, item, play, rematch, signal, makeRules);
      }
      paint?.(room, actionPending);
    }

    function schedule() {
      clearTimeout(pollTimer);
      if (signal.aborted || document.hidden) return;
      let wait = room.match?.winner !== null && room.occupied ? 3500 : 1600;
      const untilStart = room.match?.startsAt - room.now;
      if (untilStart > 0 && untilStart < wait) wait = untilStart + 40;
      pollTimer = setTimeout(poll, wait);
    }

    async function poll() {
      if (!room || polling || actionPending || signal.aborted || document.hidden) { if (room) schedule(); return; }
      polling = true;
      try {
        const latest = await request(path, { signal });
        if (signal.aborted) return;
        if (latest.version > room.version || (latest.version === room.version && latest.now >= room.now)) room = latest;
        if (status.dataset.error === 'connection') { status.textContent = ''; delete status.dataset.error; }
        refresh();
      } catch (error) {
        if (signal.aborted) return;
        if (error.status === 404) {
          explain('Room expired', error.message, link('Create a room', `#room/${item.id}`));
          status.textContent = '';
          room = null;
          stop();
          return;
        }
        status.dataset.error = 'connection';
        status.textContent = 'Connection interrupted. Reconnecting…';
      } finally {
        polling = false;
        if (room) schedule();
      }
    }

    async function send(action, data) {
      if (actionPending || !room) return false;
      actionPending = true;
      refresh();
      try {
        const latest = await request(`${path}/${action}`, { data, signal });
        if (signal.aborted || !room) return false;
        if (latest.version > room.version || (latest.version === room.version && latest.now >= room.now)) room = latest;
        status.textContent = '';
        return true;
      } catch (error) {
        if (!signal.aborted) status.textContent = error.message;
        return false;
      } finally {
        actionPending = false;
        if (!signal.aborted && room) { refresh(); poll(); }
      }
    }

    function play(choice) { return send('move', { move: choice, version: room.version, round: room.match?.round }); }
    function rematch() { send('rematch', {}); }
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) clearTimeout(pollTimer);
      else poll();
    }, { signal });
    if (createdRoom?.id === id) {
      const result = createdRoom;
      createdRoom = null;
      enter(result);
    } else if (roomIdPattern.test(id)) previewInvite();
    else explain('Room unavailable', 'Check the invite link and try again.', link('Create a room', `#room/${item.id}`));
    return stop;
  }

  function renderLobby(content, item, id, status) {
    const invite = new URL(location.href);
    invite.hash = `room/${item.id}/${id}`;
    const intro = element('p', 'online-copy', rules.games[item.id].challenge ?
      'Send this invite to your friend. After they join, tap Ready to start the challenge together.' :
      'Send this invite to your friend. The game starts when they tap Join game.');
    const input = element('input', 'online-input invite-link');
    input.type = 'url';
    input.readOnly = true;
    input.value = invite.href;
    input.setAttribute('aria-label', 'Invite link');
    const actions = element('div', 'online-actions');
    const shareData = { title: item.name, text: `Join my ${item.name} game in Gimpy Games. Open the invite and tap Join game.`, url: invite.href };
    if (typeof navigator.share === 'function') actions.append(button('Share invite', async () => {
      try { await navigator.share(shareData); }
      catch (error) {
        if (error.name !== 'AbortError') status.textContent = 'Sharing didn’t open. You can copy the link instead.';
      }
    }, { className: 'control primary' }));
    async function copyInvite(forMessenger = false) {
      try {
        await navigator.clipboard.writeText(invite.href);
        status.textContent = forMessenger ? 'Invite copied. Choose a chat in Messenger and paste the link.' : 'Invite link copied.';
      } catch {
        input.focus();
        input.select();
        status.textContent = forMessenger ? 'Copy the selected invite, then paste it into a Messenger chat.' : 'The invite link is selected. Copy it to share.';
      }
    }
    const messenger = link('Messenger', 'https://www.facebook.com/messages/');
    messenger.target = '_blank';
    messenger.rel = 'noopener noreferrer';
    messenger.addEventListener('click', () => copyInvite(true));
    actions.append(messenger, button('Copy link', () => copyInvite(), { className: navigator.share ? 'control' : 'control primary' }));
    content.replaceChildren(element('h2', '', 'Waiting for your friend'), intro, input, actions);
  }

  function multiplayerBoard(content, game, move, rematch) {
    const { width, height, gravity, marks, pieces } = rules.games[game];
    const turnText = statusLine();
    const seatText = element('p', 'online-copy');
    const dropRow = element('div', 'four-drop');
    const drops = gravity ? Array.from({ length: width }, (_, column) =>
      button('↓', () => move(column), { className: 'control', label: `Drop in column ${column + 1}` })) : [];
    dropRow.append(...drops);
    const board = element('div', `board ${gravity ? 'four-board' : 'tic-board'}`);
    board.style.setProperty('--columns', width);
    const cells = grid(width, height, (_, row, column) => {
      if (gravity) return element('span', 'four-cell');
      return button('', () => move(row * width + column), { className: 'cell' });
    });
    board.append(...cells);
    const again = button('Play again', rematch, { className: 'control primary' });
    content.replaceChildren(turnText, seatText, ...(gravity ? [dropRow] : []), board, again);
    return ({ match, seat }, pending) => {
      const finished = match.winner !== null;
      const yourTurn = !finished && match.turn === seat;
      const voted = match.rematch.includes(seat);
      const message = finished ? match.winner === 0 ? 'Draw.' : match.winner === seat ? 'You won!' : 'Your friend won.' :
        yourTurn ? 'Your turn' : 'Your friend’s turn';
      if (message !== turnText.textContent) turnText.textContent = message;
      seatText.textContent = `You are ${pieces[seat]}. Your friend is ${pieces[3 - seat]}.`;
      cells.forEach((cell, index) => {
        const value = match.board[index];
        cell.dataset.value = marks[value];
        cell.classList.toggle('winning', match.line.includes(index));
        if (!gravity) {
          cell.textContent = value === 1 ? '×' : value === 2 ? '○' : '';
          cell.disabled = !yourTurn || pending || Boolean(value);
        }
        cell.setAttribute('aria-label', `Row ${Math.floor(index / width) + 1}, column ${index % width + 1}, ${pieces[value] || 'empty'}`);
      });
      drops.forEach((control, column) => {
        control.disabled = !yourTurn || pending || rules.landingIndex(match.board, width, height, column) < 0;
      });
      again.hidden = !finished;
      again.disabled = pending || voted;
      again.textContent = voted ? 'Waiting for your friend' : match.rematch.length ? 'Accept rematch' : 'Play again';
    };
  }

  function leaderboard(root, catalog, best) {
    const lifetime = new AbortController();
    let query;
    const gamesWithScores = [...scoreGames, 'blackjack'];
    const gameFromHash = location.hash.split('/')[1];
    let game = gamesWithScores.includes(gameFromHash) ? gameFromHash : scoreGames[0];
    const defaultPeriod = () => endpoint ? (game === 'blackjack' ? 'peak' : 'week') : 'device';
    let period = defaultPeriod();
    const page = element('section', 'online-page score-page');
    page.style.setProperty('--accent', '#f4c183');
    const heading = element('header', 'online-hero');
    heading.style.setProperty('--online-cover', cover('assets/covers/dice.webp'));
    heading.append(element('h1', '', 'Tavern Leaderboard'));
    const panel = element('section', 'online-panel');
    const games = element('div', 'score-games');
    const modes = element('div', 'score-modes');
    const list = element('div', 'score-results');
    const status = statusLine();
    for (const id of gamesWithScores) {
      const item = catalog.find(entry => entry.id === id);
      const tab = button({ bricks: 'Lava Smash', dice: 'Bone Roll', blackjack: 'Blackjack' }[id], () => {
        if (game === id) return;
        game = id;
        period = defaultPeriod();
        update();
      });
      tab.dataset.game = id;
      tab.style.setProperty('--score-cover', cover(item.cover));
      games.append(tab);
    }
    const makeModes = entries => entries.map(([id, label]) => {
      const tab = button(label, () => { period = id; update(); });
      tab.dataset.period = id;
      return tab;
    });
    const scoreModes = makeModes([['week', 'This week'], ['all', 'All time'], ['device', 'On this device']]);
    const coinModes = makeModes([['peak', 'Peak coins'], ['hands', 'Longest run'], ['device', 'Practice records']]);
    panel.append(games, modes, list, status);
    page.append(heading, panel);
    root.append(page);

    async function update() {
      query?.abort();
      query = new AbortController();
      const { signal } = query;
      for (const tab of games.children) tab.setAttribute('aria-pressed', tab.dataset.game === game);
      const coins = game === 'blackjack';
      const tabs = coins ? coinModes : scoreModes;
      if (modes.firstChild !== tabs[0]) modes.replaceChildren(...tabs);
      for (const tab of modes.children) tab.setAttribute('aria-pressed', tab.dataset.period === period);
      list.replaceChildren();
      status.textContent = '';
      const play = link('Play game', `#game/${game}`, 'control primary');
      if (period === 'device') {
        const wallet = coins && practiceWallet();
        const record = coins ? (wallet.bestHands ? `${wallet.bestPeak.toLocaleString()} peak coins · ${wallet.bestHands.toLocaleString()} hands` : 'No hands played yet')
          : (Number.isFinite(best[game]) ? String(best[game]) : 'No score yet');
        list.append(element('h2', '', coins ? 'Your offline practice records' : 'Your personal best'), element('p', 'score-number', record), play);
        return;
      }
      status.textContent = 'Loading scores…';
      try {
        const path = coins ? `blackjack/scores?metric=${period}` : `scores/${game}?period=${period}`;
        const { entries } = await request(path, { signal, identified: Boolean(saved(playerKey) || player) });
        if (signal.aborted || lifetime.signal.aborted) return;
        status.textContent = '';
        if (entries.length) {
          const rows = element('ol', 'score-entries');
          entries.forEach(({ name, score, yours }, index) => {
            const row = element('li', yours ? 'your-score' : '');
            const unit = coins ? (period === 'peak' ? ' coins' : score === 1 ? ' hand' : ' hands') : '';
            row.append(element('span', 'score-place', String(index + 1)), element('span', 'score-name', yours ? `${name} (you)` : name),
              element('strong', 'score-points', score.toLocaleString() + unit));
            rows.append(row);
          });
          const note = coins ? 'Each record comes from a single 100-coin run.' : 'Community scores submitted by players.';
          list.append(rows, element('p', 'online-copy score-note', note));
        } else list.append(element('h2', '', 'No scores yet'), element('p', 'online-copy', coins ? 'Play a ranked hand and save a nickname to appear here.' : 'Finish a game and post the first score.'), play);
      } catch (error) {
        if (signal.aborted || lifetime.signal.aborted) return;
        status.textContent = error.message;
        list.append(button('Try again', update));
      }
    }
    update();
    return () => { lifetime.abort(); query?.abort(); };
  }

  function scoreForm(form, game, score, signal) {
    const status = statusLine();
    const view = link('View leaderboard', `#scores/${game}`, 'online-back');
    form.replaceChildren();
    if (!endpoint) { form.append(view); return; }
    const label = element('label', 'online-field', 'Leaderboard nickname');
    const input = element('input', 'online-input');
    input.name = 'nickname';
    input.autocomplete = 'nickname';
    input.required = true;
    input.maxLength = 20;
    input.value = saved(nicknameKey) ?? '';
    label.append(input);
    const submit = button('Post score', null, { className: 'control primary' });
    submit.type = 'submit';
    const actions = element('div', 'online-actions');
    actions.append(submit, view);
    form.append(element('h2', '', `Post ${score.toLocaleString()} points`), label, actions, status);
    form.onsubmit = async event => {
      event.preventDefault();
      submit.disabled = true;
      input.disabled = true;
      status.textContent = 'Posting your score…';
      try {
        const result = await request(`scores/${game}`, { data: { score, nickname: input.value }, signal });
        if (signal.aborted || !form.contains(submit)) return;
        save(nicknameKey, input.value.trim());
        status.textContent = result.improved ? 'Score posted!' : 'Your higher score is already on this week’s board.';
      } catch (error) {
        if (signal.aborted || !form.contains(submit)) return;
        status.textContent = error.message;
        submit.disabled = false;
        input.disabled = false;
      }
    };
  }

  return { roomPage, leaderboard, scoreForm, scoreGames, blackjack, canPlay: game => Object.hasOwn(rules.games, game) };
})();

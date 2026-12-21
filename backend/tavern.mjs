import '../games/match-rules.js';
import '../games/blackjack-rules.js';

const rules = globalThis.GimpyMatchRules;
const blackjack = globalThis.GimpyBlackjack;
const day = 86_400_000;
const week = 7 * day;
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const scoreLimits = { bricks: 150_000, dice: 375 };

export function json(value, status = 200) {
  return Response.json(value, { status, headers: { 'Cache-Control': 'no-store' } });
}

function error(message, status) {
  return json({ error: message }, status);
}

function weekOf(now) {
  const monday = 4 * day;
  return Math.floor((now - monday) / week) * week + monday;
}

function nicknameOf(value) {
  const name = typeof value === 'string' ? value.normalize('NFKC').trim().replace(/\s+/gu, ' ') : '';
  return /^[\p{L}\p{N} _'-]{1,20}$/u.test(name) ? name : '';
}

function nicknameError() {
  return error('Use 1–20 letters, numbers, spaces, apostrophes, hyphens or underscores.', 400);
}

export function createApi(sql, clock = Date.now) {
  sql.exec(`CREATE TABLE IF NOT EXISTS rooms (
    id TEXT PRIMARY KEY, game TEXT NOT NULL, host TEXT NOT NULL, guest TEXT, match TEXT NOT NULL,
    version INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL, expires INTEGER NOT NULL
  )`);
  sql.exec('CREATE INDEX IF NOT EXISTS room_expiry ON rooms (expires)');
  sql.exec('CREATE INDEX IF NOT EXISTS room_host ON rooms (host, created)');
  sql.exec(`CREATE TABLE IF NOT EXISTS scores (
    game TEXT NOT NULL, week INTEGER NOT NULL, player TEXT NOT NULL, nickname TEXT NOT NULL,
    score INTEGER NOT NULL, earned INTEGER NOT NULL, PRIMARY KEY (game, week, player)
  )`);
  sql.exec('CREATE INDEX IF NOT EXISTS score_week ON scores (game, week, score DESC, earned)');
  sql.exec(`CREATE TABLE IF NOT EXISTS blackjack_wallets (
    player TEXT PRIMARY KEY, wallet TEXT NOT NULL, nickname TEXT NOT NULL,
    peak INTEGER NOT NULL, hands INTEGER NOT NULL
  )`);
  sql.exec("CREATE INDEX IF NOT EXISTS blackjack_peaks ON blackjack_wallets (peak DESC, player) WHERE nickname <> '' AND hands > 0");
  sql.exec("CREATE INDEX IF NOT EXISTS blackjack_hands ON blackjack_wallets (hands DESC, player) WHERE nickname <> '' AND hands > 0");

  const one = (statement, ...bindings) => Array.from(sql.exec(statement, ...bindings))[0];

  function roomView(row, player, now) {
    const seat = player === row.host ? 1 : player === row.guest && player ? 2 : 0;
    const match = seat ? JSON.parse(row.match) : null;
    return {
      id: row.id, game: row.game, seat, occupied: Boolean(row.guest),
      version: row.version, match: match ? rules.view(row.game, match, seat, now) : null, now,
    };
  }

  function scores(game, period, now, player) {
    const filter = period === 'all' ? 'game = ?' : 'game = ? AND week = ?';
    const args = period === 'all' ? [game] : [game, weekOf(now)];
    const rows = Array.from(sql.exec(`SELECT nickname, score, player FROM (
      SELECT nickname, score, earned, player, ROW_NUMBER() OVER (
        PARTITION BY player ORDER BY score DESC, earned, week
      ) AS best FROM scores WHERE ${filter}
    ) WHERE best = 1 ORDER BY score DESC, earned, player LIMIT 25`, ...args));
    return { entries: rows.map(row => ({ name: row.nickname, score: row.score, yours: row.player === player })) };
  }

  return async request => {
    const url = new URL(request.url);
    const path = url.pathname.split('/').slice(1);
    const [api, resource, id, action] = path;
    if (api !== 'api' || path.length > 4) return error('Page not found.', 404);
    const token = request.headers.get('Authorization')?.replace(/^Bearer /, '');
    const player = token && uuid.test(token) ? token : null;
    let body = {};
    if (request.method === 'POST') {
      if (!player) return error('This browser has no player session.', 401);
      try {
        if (Number(request.headers.get('Content-Length')) > 2048) return error('Request too large.', 413);
        const text = await request.text();
        if (text.length > 2048) return error('Request too large.', 413);
        body = JSON.parse(text);
        if (!body || Array.isArray(body) || typeof body !== 'object') return error('Invalid request.', 400);
      } catch {
        return error('Invalid request.', 400);
      }
    } else if (request.method !== 'GET') return error('Method not allowed.', 405);
    const now = clock();

    if (resource === 'games' && !id && request.method === 'GET') return json({ games: Object.keys(rules.games) });

    if (resource === 'blackjack' && id === 'scores' && !action && request.method === 'GET') {
      const metric = url.searchParams.get('metric') === 'hands' ? 'hands' : 'peak';
      const rows = Array.from(sql.exec(`SELECT player, nickname, ${metric} AS score FROM blackjack_wallets
        WHERE nickname <> '' AND hands > 0 ORDER BY ${metric} DESC, player LIMIT 25`));
      return json({ entries: rows.map(row => ({ name: row.nickname, score: row.score, yours: row.player === player })) });
    }

    if (resource === 'blackjack' && !id) {
      if (!player) return error('This browser has no player session.', 401);
      const row = one('SELECT wallet FROM blackjack_wallets WHERE player = ?', player);
      const wallet = row ? JSON.parse(row.wallet) : blackjack.start();
      if (request.method === 'GET') return json(blackjack.view(wallet));
      if (!Number.isInteger(body.version)) return error('That table action is invalid.', 400);
      if (body.version !== wallet.version) return json({ ...blackjack.view(wallet), stale: true });
      if (body.type === 'nickname') {
        const nickname = nicknameOf(body.nickname);
        if (!nickname) return nicknameError();
        wallet.nickname = nickname;
        wallet.version++;
      } else if (!blackjack.move(wallet, body)) return error('That move is unavailable.', 409);
      sql.exec(`INSERT INTO blackjack_wallets (player, wallet, nickname, peak, hands) VALUES (?, ?, ?, ?, ?)
        ON CONFLICT (player) DO UPDATE SET wallet = excluded.wallet, nickname = excluded.nickname,
        peak = excluded.peak, hands = excluded.hands`,
      player, JSON.stringify(wallet), wallet.nickname, wallet.bestPeak, wallet.bestHands);
      return json(blackjack.view(wallet));
    }

    if (resource === 'scores' && Object.hasOwn(scoreLimits, id) && !action) {
      const period = url.searchParams.get('period') === 'all' ? 'all' : 'week';
      if (request.method === 'GET') return json(scores(id, period, now, player));
      const nickname = nicknameOf(body.nickname);
      if (!nickname) return nicknameError();
      if (!Number.isInteger(body.score) || body.score < 0 || body.score > scoreLimits[id]) return error('That score is outside the game’s range.', 400);
      const currentWeek = weekOf(now);
      const saved = one('SELECT score FROM scores WHERE game = ? AND week = ? AND player = ?', id, currentWeek, player);
      sql.exec(`INSERT INTO scores (game, week, player, nickname, score, earned) VALUES (?, ?, ?, ?, ?, ?)
        ON CONFLICT (game, week, player) DO UPDATE SET nickname = excluded.nickname,
        score = excluded.score, earned = excluded.earned WHERE excluded.score > scores.score`,
      id, currentWeek, player, nickname, body.score, now);
      return json({ improved: !saved || saved.score < body.score });
    }

    if (resource !== 'rooms') return error('Page not found.', 404);
    if (!id && request.method === 'POST') {
      if (!Object.hasOwn(rules.games, body.game)) return error('That game has no online rooms.', 400);
      sql.exec('DELETE FROM rooms WHERE expires <= ?', now);
      const replay = typeof body.requestId === 'string' && uuid.test(body.requestId) ? body.requestId : null;
      const roomId = replay ?? crypto.randomUUID();
      const existing = one('SELECT * FROM rooms WHERE id = ?', roomId);
      if (existing) {
        if (existing.game === body.game && existing.host === player) return json(roomView(existing, player, now));
        return error('Couldn’t create that room. Start a new one.', 409);
      }
      const recent = one('SELECT COUNT(*) AS count FROM rooms WHERE host = ? AND created > ?', player, now - 60_000);
      if (recent.count >= 5) return error('Wait a minute before opening another room.', 429);
      sql.exec(`INSERT INTO rooms (id, game, host, match, created, expires) VALUES (?, ?, ?, ?, ?, ?)`,
        roomId, body.game, player, JSON.stringify(rules.start(body.game)), now, now + day);
      return json(roomView(one('SELECT * FROM rooms WHERE id = ?', roomId), player, now), 201);
    }

    const row = uuid.test(id ?? '') ? one('SELECT * FROM rooms WHERE id = ? AND expires > ?', id, now) : null;
    if (!row) return error('This room has expired or the invite is invalid.', 404);
    let match = JSON.parse(row.match);
    const saveMatch = () => {
      row.version++;
      row.match = JSON.stringify(match);
      sql.exec('UPDATE rooms SET match = ?, version = ? WHERE id = ?', row.match, row.version, id);
    };
    if (row.guest && rules.settle(row.game, match, now)) saveMatch();
    const current = roomView(row, player, now);
    if (request.method === 'GET' && !action) return json(current);
    if (request.method !== 'POST') return error('Method not allowed.', 405);

    if (action === 'join') {
      if (current.seat) return json(current);
      if (current.occupied) return error('This room already has two players.', 409);
      sql.exec('UPDATE rooms SET guest = ?, version = version + 1 WHERE id = ?', player, id);
    } else if (action === 'move' || action === 'rematch') {
      if (!current.seat) return error('Join the room before playing.', 403);
      if (!current.occupied) return error('Wait for your friend to join.', 409);
      if (action === 'move') {
        const challenge = rules.games[row.game].challenge;
        if (challenge ? body.round !== match.round : body.version !== current.version) return error('The match changed. Check the current round.', 409);
        if (!rules.move(row.game, match, body.move, current.seat, now)) return error('That move is unavailable.', 409);
      } else {
        if (match.winner === null) return error('Finish the current round first.', 409);
        if (match.rematch.includes(current.seat)) return json(current);
        match.rematch.push(current.seat);
        if (match.rematch.length === 2) match = rules.start(row.game, 3 - match.starter, (match.round ?? 1) + 1);
      }
      saveMatch();
    } else return error('Page not found.', 404);
    return json(roomView(one('SELECT * FROM rooms WHERE id = ?', id), player, now));
  };
}

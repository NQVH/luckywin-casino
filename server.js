'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PUBLIC_DIR = path.join(__dirname, 'public');
const DEFAULT_DATA_FILE = path.join(__dirname, 'data', 'db.json');

const DEFAULTS = {
  betMs: 45000,
  rollMs: 12000,
  minBet: 1000,
  maxBet: 10000000,
  adminUsername: 'admin',
  adminPassword: 'admin123',
  adminBalance: 9999999,
  welcomeBalance: 100000,
  sessionTtlMs: 30 * 24 * 3600 * 1000,
};

const SUM_MULT = Object.freeze({
  3: 190, 4: 64, 5: 32, 6: 19, 7: 13, 8: 9, 9: 8, 10: 7,
  11: 7, 12: 8, 13: 9, 14: 13, 15: 19, 16: 32, 17: 64, 18: 190,
});

const BET_TYPES = new Set(['tai', 'xiu', 'bao', ...Object.keys(SUM_MULT).map((n) => 'sum_' + n)]);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};

function makePassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const passwordHash = crypto.scryptSync(password, salt, 32).toString('hex');
  return { salt, passwordHash };
}

function verifyPassword(password, user) {
  if (!user || !user.salt || !user.passwordHash) return false;
  const actual = crypto.scryptSync(password, user.salt, 32);
  const expected = Buffer.from(user.passwordHash, 'hex');
  return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
}

function loadDb(file) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return null;
  }
}

function saveDb(db, file) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2));
  fs.renameSync(tmp, file);
}

function initDb(file, config) {
  let db = loadDb(file);
  if (db && Array.isArray(db.users)) {
    db.sessions = db.sessions || {};
    db.rounds = db.rounds || [];
    db.transactions = db.transactions || [];
    db.meta = db.meta || { lastRoundNo: 0 };
    return db;
  }
  db = { users: [], sessions: {}, rounds: [], transactions: [], meta: { lastRoundNo: 0 } };
  const now = Date.now();
  const admin = {
    id: crypto.randomUUID(),
    username: config.adminUsername,
    role: 'admin',
    ...makePassword(config.adminPassword),
    balance: config.adminBalance,
    createdAt: now,
  };
  db.users.push(admin);
  db.transactions.push({
    id: crypto.randomUUID(),
    userId: admin.id,
    type: 'init',
    amount: config.adminBalance,
    balanceAfter: config.adminBalance,
    note: 'Số dư khởi tạo tài khoản admin',
    createdAt: now,
  });
  saveDb(db, file);
  return db;
}

function parseCookies(req) {
  const out = {};
  const header = req.headers.cookie;
  if (!header) return out;
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const value = part.slice(idx + 1).trim();
    if (key) {
      try {
        out[key] = decodeURIComponent(value);
      } catch {
        out[key] = value;
      }
    }
  }
  return out;
}

function sendJson(res, status, data, headers = {}) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...headers,
  });
  res.end(JSON.stringify(data));
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    let done = false;
    const fail = (status, message) => {
      if (done) return;
      done = true;
      reject(Object.assign(new Error(message), { status }));
    };
    req.on('data', (chunk) => {
      if (done) return;
      size += chunk.length;
      if (size > 64 * 1024) {
        fail(413, 'Dữ liệu gửi lên quá lớn.');
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (done) return;
      done = true;
      if (!chunks.length) return resolve({});
      try {
        const parsed = JSON.parse(Buffer.concat(chunks).toString('utf8'));
        resolve(parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {});
      } catch {
        reject(Object.assign(new Error('Dữ liệu JSON không hợp lệ.'), { status: 400 }));
      }
    });
    req.on('error', (err) => fail(400, err.message || 'Lỗi kết nối.'));
  });
}

function fmt(n) {
  return Number(n).toLocaleString('vi-VN');
}

function labelOf(type) {
  if (type === 'tai') return 'TÀI';
  if (type === 'xiu') return 'XỈU';
  if (type === 'bao') return 'BÃO';
  if (type.startsWith('sum_')) return 'Tổng ' + type.slice(4);
  return type;
}

function categoryOf(round) {
  if (round.isTriple) return 'bao';
  return round.total >= 11 ? 'tai' : 'xiu';
}

function payoutMultiplier(type, round) {
  if (type === 'tai') return !round.isTriple && round.total >= 11 ? 2 : 0;
  if (type === 'xiu') return !round.isTriple && round.total <= 10 ? 2 : 0;
  if (type === 'bao') return round.isTriple ? 30 : 0;
  if (type.startsWith('sum_')) {
    const sum = Number(type.slice(4));
    return round.total === sum ? SUM_MULT[sum] : 0;
  }
  return 0;
}

function pruneRounds(db) {
  const LIMIT = 400;
  if (db.rounds.length <= LIMIT) return;
  let excess = db.rounds.length - LIMIT;
  for (let i = 0; i < db.rounds.length && excess > 0; ) {
    if (db.rounds[i].status === 'settled') {
      db.rounds.splice(i, 1);
      excess--;
    } else {
      i++;
    }
  }
}

function pruneTransactions(db) {
  const LIMIT = 3000;
  if (db.transactions.length > LIMIT) {
    db.transactions.splice(0, db.transactions.length - LIMIT);
  }
}

const MD5_CLIENT_SEED = 'luckywin-md5-demo';
const MD5_TABLE_NAMES = ['THẦN TÀI', 'CHU TƯỚC', 'THANH LONG', 'HUYỀN VŨ', 'KỲ LÂN'];

function md5Hex(text) {
  return crypto.createHash('md5').update(text).digest('hex');
}

function md5Code(hash) {
  return String((parseInt(hash.slice(0, 8), 16) % 90000) + 10000);
}

function md5Dice(hash) {
  return [0, 2, 4].map((i) => (parseInt(hash.slice(i * 2, i * 2 + 2), 16) % 6) + 1);
}

function buildMd5Tables(history) {
  const realTotals = history.slice(0, 8).map((r) => r.total);
  const baseRoundNo = history[0] ? history[0].roundNo : 0;
  return MD5_TABLE_NAMES.map((name, idx) => {
    const rand = seededRandom((baseRoundNo + 17) * 131 + idx * 7919 + 53);
    const items = idx === 0 ? realTotals.slice() : [];
    while (items.length < 36) items.push(3 + Math.floor(rand() * 16));
    let side = null;
    let count = 0;
    for (const total of items) {
      const s = total >= 11 ? 'tai' : 'xiu';
      if (!side) {
        side = s;
        count = 1;
      } else if (s === side) {
        count++;
      } else {
        break;
      }
    }
    return { id: idx, name, items, streak: { side, count } };
  });
}

function seededRandom(seed) {
  let s = (Number(seed) >>> 0) || 1;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function drawNums(seed, count = 5) {
  const rand = seededRandom(seed);
  return Array.from({ length: count }, () => Math.floor(rand() * 10));
}

function buildDrawResults(now) {
  const pad = (n, w = 2) => String(n).padStart(w, '0');
  const dateCode = (ts) => {
    const d = new Date(ts);
    return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
  };
  const out = {};

  for (const [key, hour, minute] of [['mienBac', 18, 15], ['mienNam', 16, 15], ['mienTrung', 17, 15]]) {
    const base = new Date(now);
    base.setHours(hour, minute, 0, 0);
    if (base.getTime() > now) base.setDate(base.getDate() - 1);
    const rows = [];
    for (let i = 0; i < 12; i++) {
      const d = new Date(base);
      d.setDate(base.getDate() - i);
      const time = d.getTime();
      const period = dateCode(time);
      rows.push({ id: `${key}-${period}`, time, period, nums: drawNums(Number(period) + key.length * 31 + i * 97) });
    }
    out[key] = rows;
  }

  for (const [key, unitMs] of [['wingo', 5 * 60000], ['sicbo', 60000], ['keno', 10 * 60000]]) {
    const rows = [];
    const latest = Math.floor(now / unitMs) * unitMs;
    const dayStart = new Date(latest);
    dayStart.setHours(0, 0, 0, 0);
    for (let i = 0; i < 12; i++) {
      const time = latest - i * unitMs;
      const seq = Math.floor((time - dayStart.getTime()) / unitMs) + 1;
      const period = `${dateCode(time)}${pad(seq, 4)}`;
      rows.push({ id: `${key}-${period}`, time, period, nums: drawNums(Number(period.slice(0, 8)) + key.length * 17 + i * 131) });
    }
    out[key] = rows;
  }

  return out;
}

function createApp(options = {}) {
  const config = { ...DEFAULTS, ...options };
  const dataFile = config.dataFile || DEFAULT_DATA_FILE;
  const injectedRollDice = typeof options.rollDice === 'function' ? options.rollDice : null;
  const db = initDb(dataFile, config);

  function persist() {
    saveDb(db, dataFile);
  }

  function publicUser(user) {
    return {
      id: user.id,
      username: user.username,
      role: user.role,
      balance: user.balance,
      wallet: user.wallet || 0,
      createdAt: user.createdAt || null,
    };
  }

  function createSession(userId) {
    const token = crypto.randomBytes(32).toString('hex');
    db.sessions[token] = { userId, createdAt: Date.now() };
    return token;
  }

  function sessionCookie(token) {
    return `lw_session=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${Math.floor(config.sessionTtlMs / 1000)}`;
  }

  function clearCookie() {
    return 'lw_session=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0';
  }

  function getAuth(req) {
    const token = parseCookies(req).lw_session;
    if (!token) return null;
    const session = db.sessions[token];
    if (!session) return null;
    if (Date.now() - session.createdAt > config.sessionTtlMs) {
      delete db.sessions[token];
      return null;
    }
    const user = db.users.find((u) => u.id === session.userId);
    return user ? { user, token } : null;
  }

  function activeRound() {
    const last = db.rounds[db.rounds.length - 1];
    return last && last.status !== 'settled' ? last : null;
  }

  function createRound(startAt) {
    db.meta.lastRoundNo += 1;
    const roundNo = db.meta.lastRoundNo;
    const serverSeed = crypto.randomBytes(16).toString('hex');
    const md5Hash = md5Hex(`${serverSeed}:${MD5_CLIENT_SEED}:${roundNo}`);
    const round = {
      id: crypto.randomUUID(),
      roundNo,
      status: 'betting',
      startAt,
      betEndAt: startAt + config.betMs,
      settleAt: startAt + config.betMs + config.rollMs,
      serverSeed,
      clientSeed: MD5_CLIENT_SEED,
      md5: md5Hash,
      commitment: md5Hex(serverSeed),
      code: md5Code(md5Hash),
      dice: null,
      total: null,
      isTriple: null,
      bets: [],
      settledAt: null,
    };
    db.rounds.push(round);
    pruneRounds(db);
    return round;
  }

  function settleRound(round, now) {
    round.status = 'settled';
    round.settledAt = now;
    for (const bet of round.bets) {
      const mult = payoutMultiplier(bet.type, round);
      const win = mult > 0;
      const payout = win ? bet.amount * mult : 0;
      bet.win = win;
      bet.mult = mult;
      bet.payout = payout;
      if (payout > 0) {
        const user = db.users.find((u) => u.id === bet.userId);
        if (user) {
          user.balance += payout;
          db.transactions.push({
            id: crypto.randomUUID(),
            userId: user.id,
            type: 'win',
            amount: payout,
            balanceAfter: user.balance,
            note: `Thắng cược ${labelOf(bet.type)} phiên #${round.roundNo}`,
            roundId: round.id,
            createdAt: now,
          });
        }
      }
    }
    pruneTransactions(db);
  }

  function ensureRound(now) {
    let changed = false;
    let round = activeRound();
    if (!round) {
      createRound(now);
      changed = true;
      return changed;
    }
    if (round.status === 'betting' && now >= round.betEndAt) {
      round.status = 'rolling';
      changed = true;
    }
    if (round.status === 'rolling' && !Array.isArray(round.dice)) {
      if (!round.serverSeed || !round.md5) {
        round.serverSeed = round.serverSeed || crypto.randomBytes(16).toString('hex');
        round.clientSeed = round.clientSeed || MD5_CLIENT_SEED;
        round.md5 = md5Hex(`${round.serverSeed}:${round.clientSeed}:${round.roundNo}`);
        round.commitment = round.commitment || md5Hex(round.serverSeed);
        round.code = round.code || md5Code(round.md5);
      }
      round.dice = injectedRollDice ? injectedRollDice() : md5Dice(round.md5);
      round.total = round.dice.reduce((a, b) => a + b, 0);
      round.isTriple = round.dice[0] === round.dice[1] && round.dice[1] === round.dice[2];
      changed = true;
    }
    if (round.status === 'rolling' && Array.isArray(round.dice) && now >= round.settleAt) {
      settleRound(round, now);
      createRound(now);
      changed = true;
    }
    return changed;
  }

  function roundTotals(round) {
    const betTai = round.bets.filter((b) => b.type === 'tai').reduce((s, b) => s + b.amount, 0);
    const betXiu = round.bets.filter((b) => b.type === 'xiu').reduce((s, b) => s + b.amount, 0);
    const rand = seededRandom(Number(round.roundNo) * 7919 + 31);
    const baseTai = 4800000000 + Math.floor(rand() * 2600000000);
    const baseXiu = 4800000000 + Math.floor(rand() * 2600000000);
    return { tai: baseTai + betTai, xiu: baseXiu + betXiu, betTai, betXiu };
  }

  function roundView(round) {
    return {
      id: round.id,
      roundNo: round.roundNo,
      phase: round.status,
      startAt: round.startAt,
      betEndAt: round.betEndAt,
      settleAt: round.settleAt,
      code: round.code || null,
      commitment: round.commitment || null,
      totals: roundTotals(round),
      dice: round.status !== 'betting' && Array.isArray(round.dice) ? round.dice : null,
      total: round.status !== 'betting' && typeof round.total === 'number' ? round.total : null,
    };
  }

  function resultView(round) {
    return {
      roundNo: round.roundNo,
      dice: round.dice,
      total: round.total,
      isTriple: round.isTriple,
      settledAt: round.settledAt,
      code: round.code || null,
      md5: round.md5 || null,
      commitment: round.commitment || null,
      serverSeed: round.serverSeed || null,
      clientSeed: round.clientSeed || MD5_CLIENT_SEED,
      category: categoryOf(round),
      verify: round.serverSeed
        ? `${round.roundNo}|${round.serverSeed}|${round.clientSeed || MD5_CLIENT_SEED}|${round.md5 || ''}`
        : null,
    };
  }

  function myBetsView(round, userId) {
    const map = new Map();
    for (const bet of round.bets) {
      if (bet.userId !== userId) continue;
      map.set(bet.type, (map.get(bet.type) || 0) + bet.amount);
    }
    const items = [...map.entries()].map(([type, amount]) => ({ type, amount }));
    return { items, total: items.reduce((s, item) => s + item.amount, 0) };
  }

  function userResult(round, userId) {
    const bets = round.bets.filter((b) => b.userId === userId);
    if (!bets.length) return null;
    const stake = bets.reduce((s, b) => s + b.amount, 0);
    const payout = bets.reduce((s, b) => s + (b.payout || 0), 0);
    return {
      roundNo: round.roundNo,
      stake,
      payout,
      net: payout - stake,
      bets: bets.map((b) => ({
        type: b.type,
        amount: b.amount,
        win: !!b.win,
        mult: b.mult || 0,
        payout: b.payout || 0,
      })),
    };
  }

  function computeStats(list) {
    let tai = 0;
    let xiu = 0;
    let bao = 0;
    for (const r of list) {
      const cat = categoryOf(r);
      if (cat === 'tai') tai++;
      else if (cat === 'xiu') xiu++;
      else bao++;
    }
    let streak = { side: null, count: 0 };
    for (let i = list.length - 1; i >= 0; i--) {
      const side = categoryOf(list[i]);
      if (!streak.side) streak = { side, count: 1 };
      else if (streak.side === side) streak.count++;
      else break;
    }
    return { sample: list.length, tai, xiu, bao, streak };
  }

  function buildState(user) {
    const now = Date.now();
    if (ensureRound(now)) persist();
    const round = activeRound();
    const history = [];
    let lastSettled = null;
    for (let i = db.rounds.length - 1; i >= 0 && history.length < 30; i--) {
      const r = db.rounds[i];
      if (r.status !== 'settled' || !Array.isArray(r.dice) || typeof r.total !== 'number') continue;
      if (!lastSettled) lastSettled = r;
      history.push(resultView(r));
    }
    const settledSample = db.rounds
      .filter((r) => r.status === 'settled' && Array.isArray(r.dice) && typeof r.total === 'number')
      .slice(-50);
    const payload = {
      now: Date.now(),
      round: roundView(round),
      lastRound: lastSettled ? resultView(lastSettled) : null,
      history,
      stats: computeStats(settledSample),
      md5Tables: buildMd5Tables(history),
      md5: { clientSeed: MD5_CLIENT_SEED, formula: 'md5(serverSeed:clientSeed:roundNo)' },
      config: { minBet: config.minBet, maxBet: config.maxBet, betMs: config.betMs, rollMs: config.rollMs },
      user: user ? publicUser(user) : null,
    };
    if (user) {
      payload.myBets = myBetsView(round, user.id);
      payload.myLastResult = lastSettled ? userResult(lastSettled, user.id) : null;
    }
    return payload;
  }

  // ---------- API handlers ----------

  async function handleRegister(req, res) {
    const body = await readJson(req);
    const username = String(body.username || '').trim();
    const password = String(body.password || '');
    if (!/^[a-zA-Z0-9_]{3,20}$/.test(username)) {
      return sendJson(res, 400, { error: 'Tên đăng nhập dài 3–20 ký tự, chỉ gồm chữ, số và dấu gạch dưới.' });
    }
    if (password.length < 6 || password.length > 72) {
      return sendJson(res, 400, { error: 'Mật khẩu phải có từ 6 ký tự trở lên.' });
    }
    if (db.users.some((u) => u.username.toLowerCase() === username.toLowerCase())) {
      return sendJson(res, 409, { error: 'Tên đăng nhập này đã được sử dụng.' });
    }
    const now = Date.now();
    const user = {
      id: crypto.randomUUID(),
      username,
      role: 'user',
      ...makePassword(password),
      balance: config.welcomeBalance,
      createdAt: now,
    };
    db.users.push(user);
    db.transactions.push({
      id: crypto.randomUUID(),
      userId: user.id,
      type: 'bonus',
      amount: config.welcomeBalance,
      balanceAfter: config.welcomeBalance,
      note: 'Thưởng chào mừng thành viên mới',
      createdAt: now,
    });
    const token = createSession(user.id);
    persist();
    sendJson(res, 201, { user: publicUser(user) }, { 'Set-Cookie': sessionCookie(token) });
  }

  async function handleLogin(req, res) {
    const body = await readJson(req);
    const username = String(body.username || '').trim();
    const password = String(body.password || '');
    const user = db.users.find((u) => u.username.toLowerCase() === username.toLowerCase());
    if (!user || !verifyPassword(password, user)) {
      return sendJson(res, 401, { error: 'Sai tên đăng nhập hoặc mật khẩu.' });
    }
    const token = createSession(user.id);
    persist();
    sendJson(res, 200, { user: publicUser(user) }, { 'Set-Cookie': sessionCookie(token) });
  }

  function handleLogout(req, res) {
    const auth = getAuth(req);
    if (auth) {
      delete db.sessions[auth.token];
      persist();
    }
    sendJson(res, 200, { ok: true }, { 'Set-Cookie': clearCookie() });
  }

  function handleMe(req, res) {
    const auth = getAuth(req);
    sendJson(res, 200, { user: auth ? publicUser(auth.user) : null });
  }

  function handleGameState(req, res) {
    const auth = getAuth(req);
    sendJson(res, 200, buildState(auth ? auth.user : null));
  }

  async function handleBet(req, res) {
    const auth = getAuth(req);
    if (!auth) return sendJson(res, 401, { error: 'Vui lòng đăng nhập để đặt cược.' });
    const body = await readJson(req);
    const type = String(body.type || '');
    const amount = Number(body.amount);
    if (!BET_TYPES.has(type)) return sendJson(res, 400, { error: 'Cửa cược không hợp lệ.' });
    if (!Number.isInteger(amount) || amount < config.minBet) {
      return sendJson(res, 400, { error: `Mức cược tối thiểu ${fmt(config.minBet)}đ.` });
    }
    if (amount > config.maxBet) {
      return sendJson(res, 400, { error: `Mức cược tối đa ${fmt(config.maxBet)}đ mỗi lần.` });
    }
    const now = Date.now();
    if (ensureRound(now)) persist();
    const round = activeRound();
    if (!round || round.status !== 'betting' || now >= round.betEndAt) {
      return sendJson(res, 409, { error: 'Phiên này đã khóa cược. Vui lòng chờ phiên tiếp theo.' });
    }
    if (body.roundId && body.roundId !== round.id) {
      return sendJson(res, 409, { error: 'Phiên cược vừa thay đổi, vui lòng thử lại.' });
    }
    const user = auth.user;
    if (amount > user.balance) return sendJson(res, 400, { error: 'Số dư không đủ để đặt cược.' });

    user.balance -= amount;
    round.bets.push({ id: crypto.randomUUID(), userId: user.id, type, amount, createdAt: now });
    db.transactions.push({
      id: crypto.randomUUID(),
      userId: user.id,
      type: 'bet',
      amount: -amount,
      balanceAfter: user.balance,
      note: `Đặt cược ${labelOf(type)} phiên #${round.roundNo}`,
      roundId: round.id,
      createdAt: now,
    });
    pruneTransactions(db);
    persist();
    sendJson(res, 200, {
      balance: user.balance,
      round: roundView(round),
      myBets: myBetsView(round, user.id),
    });
  }

  async function handleCancelBet(req, res) {
    const auth = getAuth(req);
    if (!auth) return sendJson(res, 401, { error: 'Vui lòng đăng nhập để thực hiện thao tác này.' });
    const now = Date.now();
    if (ensureRound(now)) persist();
    const round = activeRound();
    if (!round || round.status !== 'betting' || now >= round.betEndAt) {
      return sendJson(res, 409, { error: 'Đã hết thời gian hủy cược cho phiên này.' });
    }
    const user = auth.user;
    const mine = round.bets.filter((b) => b.userId === user.id);
    if (!mine.length) return sendJson(res, 400, { error: 'Bạn chưa có cược nào trong phiên này.' });
    const total = mine.reduce((s, b) => s + b.amount, 0);
    round.bets = round.bets.filter((b) => b.userId !== user.id);
    user.balance += total;
    db.transactions.push({
      id: crypto.randomUUID(),
      userId: user.id,
      type: 'refund',
      amount: total,
      balanceAfter: user.balance,
      note: `Hủy cược phiên #${round.roundNo}`,
      roundId: round.id,
      createdAt: now,
    });
    persist();
    sendJson(res, 200, { balance: user.balance, myBets: myBetsView(round, user.id) });
  }

  function txMeta(type) {
    switch (type) {
      case 'init': return { kind: 'Khởi tạo', method: 'Hệ thống' };
      case 'bonus': return { kind: 'Thưởng', method: 'Hệ thống' };
      case 'admin': return { kind: 'Điều chỉnh', method: 'Quản trị' };
      case 'bet': return { kind: 'Đặt cược', method: 'Ví LuckyWin' };
      case 'win': return { kind: 'Thắng cược', method: 'Ví LuckyWin' };
      case 'refund': return { kind: 'Hoàn cược', method: 'Ví LuckyWin' };
      case 'fish_bet': return { kind: 'Bắn cá', method: 'Ví LuckyWin' };
      case 'fish_win': return { kind: 'Thắng bắn cá', method: 'Ví LuckyWin' };
      case 'xocdia_bet': return { kind: 'Xóc đĩa', method: 'Ví LuckyWin' };
      case 'xocdia_win': return { kind: 'Thắng xóc đĩa', method: 'Ví LuckyWin' };
      case 'transfer_out': return { kind: 'Chuyển vào hũ', method: 'Hũ tích lũy' };
      case 'transfer_in': return { kind: 'Chuyển ra hũ', method: 'Ví LuckyWin' };
      default: return { kind: 'Khác', method: 'Hệ thống' };
    }
  }

  function buildAccountOverview(user, now) {
    const myBets = [];
    const roundSet = new Set();
    let totalWagered = 0;
    let totalPayout = 0;
    let wins = 0;
    let losses = 0;

    for (const round of db.rounds) {
      if (round.status !== 'settled') continue;
      for (const bet of round.bets) {
        if (bet.userId !== user.id) continue;
        roundSet.add(round.id);
        const payout = bet.payout || 0;
        const win = !!bet.win;
        totalWagered += bet.amount;
        totalPayout += payout;
        if (win) wins++;
        else losses++;
        myBets.push({
          id: bet.id,
          roundId: round.id,
          roundNo: round.roundNo,
          time: round.settledAt || round.settleAt || round.startAt,
          game: 'Tài Xỉu 3D',
          type: bet.type,
          label: labelOf(bet.type),
          amount: bet.amount,
          win,
          mult: bet.mult || 0,
          payout,
          net: payout - bet.amount,
        });
      }
    }
    myBets.sort((a, b) => b.time - a.time);

    const dayKey = (ts) => {
      const d = new Date(ts);
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    };
    const days = [];
    const baseDay = new Date(now);
    baseDay.setHours(0, 0, 0, 0);
    for (let i = 6; i >= 0; i--) {
      const d = new Date(baseDay);
      d.setDate(baseDay.getDate() - i);
      const start = d.getTime();
      days.push({
        key: dayKey(start),
        label: `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`,
        start,
        end: start + 86400000,
        wager: 0,
        payout: 0,
        count: 0,
      });
    }
    const dayMap = new Map(days.map((d) => [d.key, d]));
    for (const bet of myBets) {
      const day = dayMap.get(dayKey(bet.time));
      if (!day) continue;
      day.wager += bet.amount;
      day.payout += bet.payout;
      day.count += 1;
    }

    const transactions = db.transactions
      .filter((t) => t.userId === user.id)
      .slice(-400)
      .reverse()
      .map((t) => {
        const meta = txMeta(t.type);
        return {
          id: t.id,
          type: t.type,
          kind: meta.kind,
          method: meta.method,
          amount: t.amount,
          balanceAfter: t.balanceAfter,
          note: t.note || '',
          time: t.createdAt,
          status: 'success',
        };
      });

    const thresholds = [0, 100, 500, 2000, 5000, 15000, 30000, 60000, 100000, 150000, 250000, 400000, 600000, 900000, 1300000, 1800000];
    const points = Math.floor(totalWagered / 100);
    let level = 0;
    for (let i = 1; i < thresholds.length; i++) {
      if (points >= thresholds[i]) level = i;
    }
    const prevThreshold = thresholds[level];
    const nextThreshold = level < thresholds.length - 1 ? thresholds[level + 1] : null;
    const progress = nextThreshold
      ? Math.min(100, Math.max(0, Math.round(((points - prevThreshold) / (nextThreshold - prevThreshold)) * 100)))
      : 100;
    const vip = {
      level,
      points,
      nextThreshold,
      progress,
      rewards: {
        deposit: 5000 * Math.max(1, level),
        weekly: 2500 * Math.max(1, level),
        monthly: 5000 * Math.max(1, level),
      },
      tiers: thresholds.slice(1).map((p, idx) => ({ level: idx + 1, points: p, reached: points >= p })),
    };

    const wallet = user.wallet || 0;
    const today = days[days.length - 1];
    const inbox = {
      messages: [
        {
          id: 'm-welcome',
          title: 'Chào mừng bạn đến với LuckyWin!',
          body: 'Tài khoản demo của bạn đã sẵn sàng. Hãy thử Tài Xỉu 3D và khám phá các sảnh game.',
          time: user.createdAt || now,
          read: false,
        },
        {
          id: 'm-promo',
          title: 'Ưu đãi thành viên mới',
          body: 'Nhận ngay 100.000đ tiền demo khi tạo tài khoản. Chúc bạn chơi vui!',
          time: now - 2 * 3600 * 1000,
          read: false,
        },
      ],
      notifications: [
        {
          id: 'n-sport',
          title: 'Hoàn trả thể thao hằng ngày 2.5%',
          body: 'Chương trình hoàn trả thể thao đang diễn ra. Xem chi tiết tại mục Ưu đãi.',
          time: now - 45 * 60 * 1000,
          read: false,
        },
      ],
    };

    return {
      now,
      user: publicUser(user),
      stats: {
        totalWagered,
        totalPayout,
        totalNet: totalPayout - totalWagered,
        betCount: myBets.length,
        wins,
        losses,
        roundsPlayed: roundSet.size,
      },
      bets: myBets.slice(0, 500),
      daily: days,
      transactions,
      vip,
      prize: {
        balance: wallet,
        totalIncome: totalPayout,
        todayProfit: today ? today.payout - today.wager : 0,
        chart: days.map((d) => ({ label: d.label, wager: d.wager, payout: d.payout, net: d.payout - d.wager })),
        transfers: transactions.filter((t) => t.type === 'transfer_in' || t.type === 'transfer_out').slice(0, 10),
      },
      drawResults: buildDrawResults(now),
      inbox,
    };
  }

  function handleAccountOverview(req, res) {
    const auth = getAuth(req);
    if (!auth) return sendJson(res, 401, { error: 'Vui lòng đăng nhập để xem thông tin tài khoản.' });
    sendJson(res, 200, buildAccountOverview(auth.user, Date.now()));
  }

  async function handleAccountTransfer(req, res) {
    const auth = getAuth(req);
    if (!auth) return sendJson(res, 401, { error: 'Vui lòng đăng nhập để chuyển quỹ.' });
    const body = await readJson(req);
    const direction = body.direction === 'to_main' ? 'to_main' : body.direction === 'to_wallet' ? 'to_wallet' : null;
    const amount = Number(body.amount);
    if (!direction) return sendJson(res, 400, { error: 'Chiều chuyển quỹ không hợp lệ.' });
    if (!Number.isSafeInteger(amount) || amount < 1000) {
      return sendJson(res, 400, { error: 'Số tiền chuyển tối thiểu 1.000đ.' });
    }
    const user = auth.user;
    const wallet = user.wallet || 0;
    if (direction === 'to_wallet') {
      if (amount > user.balance) return sendJson(res, 400, { error: 'Số dư chính không đủ để chuyển quỹ.' });
      user.balance -= amount;
      user.wallet = wallet + amount;
      db.transactions.push({
        id: crypto.randomUUID(),
        userId: user.id,
        type: 'transfer_out',
        amount: -amount,
        balanceAfter: user.balance,
        note: 'Chuyển quỹ vào Hũ tích lũy',
        createdAt: Date.now(),
      });
    } else {
      if (amount > wallet) return sendJson(res, 400, { error: 'Hũ tích lũy không đủ để rút về số dư chính.' });
      user.wallet = wallet - amount;
      user.balance += amount;
      db.transactions.push({
        id: crypto.randomUUID(),
        userId: user.id,
        type: 'transfer_in',
        amount,
        balanceAfter: user.balance,
        note: 'Chuyển quỹ từ Hũ tích lũy về số dư chính',
        createdAt: Date.now(),
      });
    }
    pruneTransactions(db);
    persist();
    sendJson(res, 200, { user: publicUser(user), wallet: user.wallet || 0 });
  }

  async function handleWalletSync(req, res, game = 'fish') {
    const auth = getAuth(req);
    const labels = game === 'xocdia'
      ? { login: 'Vui lòng đăng nhập để chơi xóc đĩa bằng số dư demo.', winType: 'xocdia_win', betType: 'xocdia_bet', winNote: 'Thắng xóc đĩa demo', betNote: 'Xóc đĩa demo' }
      : { login: 'Vui lòng đăng nhập để chơi bắn cá bằng số dư demo.', winType: 'fish_win', betType: 'fish_bet', winNote: 'Thắng bắn cá demo', betNote: 'Bắn cá demo' };
    if (!auth) return sendJson(res, 401, { error: labels.login });
    const body = await readJson(req);
    const raw = Number(body.delta);
    if (!Number.isFinite(raw)) return sendJson(res, 400, { error: 'Dữ liệu đồng bộ không hợp lệ.' });
    const delta = Math.trunc(raw);
    if (Math.abs(delta) > 100000000) return sendJson(res, 400, { error: 'Giá trị đồng bộ quá lớn.' });
    const user = auth.user;
    const now = Date.now();
    let applied = delta;
    if (delta < 0) applied = -Math.min(-delta, user.balance);
    if (applied !== 0) {
      user.balance += applied;
      const type = applied > 0 ? labels.winType : labels.betType;
      const note = applied > 0 ? labels.winNote : labels.betNote;
      const last = db.transactions[db.transactions.length - 1];
      if (last && last.userId === user.id && last.type === type && now - last.createdAt < 120000) {
        last.amount += applied;
        last.balanceAfter = user.balance;
        last.createdAt = now;
        last.note = note;
      } else {
        db.transactions.push({
          id: crypto.randomUUID(),
          userId: user.id,
          type,
          amount: applied,
          balanceAfter: user.balance,
          note,
          createdAt: now,
        });
      }
      pruneTransactions(db);
      persist();
    }
    sendJson(res, 200, { balance: user.balance, applied });
  }
  const handleFishSync = (req, res) => handleWalletSync(req, res, 'fish');
  const handleXocdiaSync = (req, res) => handleWalletSync(req, res, 'xocdia');

  function requireAdmin(req, res) {
    const auth = getAuth(req);
    if (!auth) {
      sendJson(res, 401, { error: 'Vui lòng đăng nhập bằng tài khoản admin.' });
      return null;
    }
    if (auth.user.role !== 'admin') {
      sendJson(res, 403, { error: 'Bạn không có quyền truy cập trang quản trị.' });
      return null;
    }
    return auth;
  }

  function handleAdminOverview(req, res) {
    const auth = requireAdmin(req, res);
    if (!auth) return;
    const now = Date.now();
    if (ensureRound(now)) persist();
    const settled = db.rounds.filter((r) => r.status === 'settled');
    let totalWagered = 0;
    let totalPayout = 0;
    for (const r of settled) {
      for (const b of r.bets) {
        totalWagered += b.amount;
        totalPayout += b.payout || 0;
      }
    }
    const usernameById = new Map(db.users.map((u) => [u.id, u.username]));
    sendJson(res, 200, {
      now,
      users: db.users.map((u) => ({ ...publicUser(u), createdAt: u.createdAt })),
      rounds: settled.slice(-30).reverse().map((r) => {
        const wagered = r.bets.reduce((s, b) => s + b.amount, 0);
        const payout = r.bets.reduce((s, b) => s + (b.payout || 0), 0);
        return {
          roundNo: r.roundNo,
          dice: r.dice,
          total: r.total,
          isTriple: r.isTriple,
          settledAt: r.settledAt,
          betCount: r.bets.length,
          wagered,
          payout,
        };
      }),
      transactions: db.transactions.slice(-60).reverse().map((t) => ({
        ...t,
        username: usernameById.get(t.userId) || '—',
      })),
      stats: {
        userCount: db.users.length,
        roundCount: settled.length,
        totalWagered,
        totalPayout,
      },
    });
  }

  async function handleAdminBalance(req, res, userId) {
    const auth = requireAdmin(req, res);
    if (!auth) return;
    const user = db.users.find((u) => u.id === userId);
    if (!user) return sendJson(res, 404, { error: 'Không tìm thấy người dùng.' });
    const body = await readJson(req);
    const mode = body.mode === 'set' ? 'set' : 'add';
    const amount = Number(body.amount);
    if (!Number.isSafeInteger(amount) || amount < 0) {
      return sendJson(res, 400, { error: 'Số tiền phải là số nguyên không âm.' });
    }
    const next = mode === 'set' ? amount : user.balance + amount;
    if (!Number.isSafeInteger(next) || next < 0) {
      return sendJson(res, 400, { error: 'Số dư sau điều chỉnh không hợp lệ.' });
    }
    const delta = next - user.balance;
    user.balance = next;
    db.transactions.push({
      id: crypto.randomUUID(),
      userId: user.id,
      type: 'admin',
      amount: delta,
      balanceAfter: user.balance,
      note: mode === 'set' ? 'Admin đặt lại số dư' : 'Admin điều chỉnh số dư',
      createdAt: Date.now(),
    });
    pruneTransactions(db);
    persist();
    sendJson(res, 200, { user: publicUser(user) });
  }

  async function handleApi(req, res, pathname, method) {
    if (method === 'POST' && pathname === '/api/auth/register') return handleRegister(req, res);
    if (method === 'POST' && pathname === '/api/auth/login') return handleLogin(req, res);
    if (method === 'POST' && pathname === '/api/auth/logout') return handleLogout(req, res);
    if (method === 'POST' && pathname === '/api/fish/sync') return handleFishSync(req, res);
    if (method === 'POST' && pathname === '/api/xocdia/sync') return handleXocdiaSync(req, res);
    if (method === 'GET' && pathname === '/api/me') return handleMe(req, res);
    if (method === 'GET' && pathname === '/api/game/state') return handleGameState(req, res);
    if (method === 'POST' && pathname === '/api/game/bet') return handleBet(req, res);
    if (method === 'POST' && pathname === '/api/game/cancel-bet') return handleCancelBet(req, res);
    if (method === 'GET' && pathname === '/api/account/overview') return handleAccountOverview(req, res);
    if (method === 'POST' && pathname === '/api/account/transfer') return handleAccountTransfer(req, res);
    if (method === 'GET' && pathname === '/api/admin/overview') return handleAdminOverview(req, res);

    const balanceMatch = pathname.match(/^\/api\/admin\/users\/([a-zA-Z0-9-]+)\/balance$/);
    if (method === 'POST' && balanceMatch) return handleAdminBalance(req, res, balanceMatch[1]);

    sendJson(res, 404, { error: 'Không tìm thấy API.' });
  }

  function serveStatic(req, res, pathname) {
    let rel = pathname;
    if (rel === '/' || rel === '/index.html') rel = '/index.html';
    else if (rel === '/game' || rel === '/game/') rel = '/game.html';
    else if (rel === '/md5' || rel === '/md5/' || rel === '/game/md5' || rel === '/game/md5/') rel = '/md5.html';
    else if (rel === '/banca' || rel === '/banca/' || rel === '/game/banca' || rel === '/game/banca/') rel = '/banca.html';
    else if (rel === '/xocdia' || rel === '/xocdia/') rel = '/xocdia.html';
    else if (rel === '/admin' || rel === '/admin/') rel = '/admin.html';
    else if (rel === '/account' || rel === '/account/') rel = '/account.html';

    let decoded;
    try {
      decoded = decodeURIComponent(rel);
    } catch {
      res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('Bad request');
    }
    const filePath = path.normalize(path.join(PUBLIC_DIR, decoded));
    if (filePath !== PUBLIC_DIR && !filePath.startsWith(PUBLIC_DIR + path.sep)) {
      res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('Forbidden');
    }
    fs.stat(filePath, (err, stat) => {
      if (err || !stat.isFile()) {
        res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
        return res.end('<!doctype html><meta charset="utf-8"><title>404</title><body style="background:#0b1020;color:#e8edf7;font-family:system-ui;display:grid;place-items:center;height:100vh;margin:0"><div style="text-align:center"><h1 style="font-size:64px;margin:0">404</h1><p>Không tìm thấy trang.</p><a href="/" style="color:#a78bfa">Về trang chủ</a></div></body>');
      }
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, {
        'Content-Type': MIME[ext] || 'application/octet-stream',
        'Cache-Control': 'no-cache',
        'Content-Length': stat.size,
      });
      if (req.method === 'HEAD') return res.end();
      fs.createReadStream(filePath).pipe(res);
    });
  }

  const server = http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url, 'http://localhost');
      const pathname = url.pathname;
      const method = req.method || 'GET';
      if (pathname.startsWith('/api/')) {
        await handleApi(req, res, pathname, method);
        return;
      }
      if (method !== 'GET' && method !== 'HEAD') {
        return sendJson(res, 405, { error: 'Phương thức không được hỗ trợ.' });
      }
      serveStatic(req, res, pathname);
    } catch (err) {
      if (res.headersSent) {
        res.end();
        return;
      }
      const status = err && err.status ? err.status : 500;
      if (status === 500) console.error('[LuckyWin] Lỗi máy chủ:', err);
      sendJson(res, status, { error: err && err.message ? err.message : 'Lỗi máy chủ.' });
    }
  });

  const timer = setInterval(() => {
    try {
      if (ensureRound(Date.now())) persist();
    } catch (err) {
      console.error('[LuckyWin] Lỗi vòng cược:', err);
    }
  }, 200);
  if (typeof timer.unref === 'function') timer.unref();

  function startScheduler() {
    if (ensureRound(Date.now())) persist();
  }

  return {
    server,
    db,
    config,
    startScheduler,
    close() {
      clearInterval(timer);
      return new Promise((resolve) => {
        server.close(() => resolve());
        if (typeof server.closeAllConnections === 'function') server.closeAllConnections();
      });
    },
  };
}

if (require.main === module) {
  const app = createApp();
  app.startScheduler();
  const port = Number(process.env.PORT) || 3000;
  const host = process.env.HOST || '127.0.0.1';
  app.server.listen(port, host, () => {
    console.log(`LuckyWin đang chạy tại http://localhost:${port}`);
    console.log('Tài khoản admin: admin / admin123 (số dư 9.999.999đ)');
  });
}

module.exports = { createApp, SUM_MULT };

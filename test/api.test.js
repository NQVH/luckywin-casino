'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const { createApp } = require('../server');

function tempDataFile() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'luckywin-test-'));
  return path.join(dir, 'db.json');
}

async function startApp(options = {}) {
  const dataFile = options.dataFile || tempDataFile();
  const app = createApp({ dataFile, ...options });
  await new Promise((resolve) => app.server.listen(0, '127.0.0.1', resolve));
  const { port } = app.server.address();
  const base = `http://127.0.0.1:${port}`;
  app.startScheduler();
  return { app, base, dataFile };
}

async function request(base, method, urlPath, opts = {}) {
  const headers = {};
  if (opts.body !== undefined) headers['Content-Type'] = 'application/json';
  if (opts.cookie) headers.Cookie = opts.cookie;
  const res = await fetch(base + urlPath, {
    method,
    headers,
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
  });
  const setCookie = res.headers.get('set-cookie');
  const cookie = setCookie ? setCookie.split(';')[0] : null;
  const text = await res.text();
  let data = null;
  try {
    data = JSON.parse(text);
  } catch {
    data = text;
  }
  return { status: res.status, data, cookie, headers: res.headers };
}

async function login(base, username, password) {
  const res = await request(base, 'POST', '/api/auth/login', { body: { username, password } });
  assert.equal(res.status, 200, `login failed: ${JSON.stringify(res.data)}`);
  return { cookie: res.cookie, user: res.data.user };
}

async function waitFor(fn, timeoutMs = 6000, intervalMs = 60) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const result = await fn();
    if (result) return result;
    await new Promise((r) => setTimeout(r, intervalMs));
  }
  throw new Error('waitFor timed out');
}

test('seed admin account has 9.999.999 balance and can log in', async (t) => {
  const { app, base } = await startApp();
  t.after(() => app.close());

  const anon = await request(base, 'GET', '/api/me');
  assert.equal(anon.status, 200);
  assert.equal(anon.data.user, null);

  const bad = await request(base, 'POST', '/api/auth/login', {
    body: { username: 'admin', password: 'wrong-password' },
  });
  assert.equal(bad.status, 401);

  const { cookie, user } = await login(base, 'admin', 'admin123');
  assert.equal(user.username, 'admin');
  assert.equal(user.role, 'admin');
  assert.equal(user.balance, 9999999);
  assert.ok(cookie && cookie.startsWith('lw_session='));

  const me = await request(base, 'GET', '/api/me', { cookie });
  assert.equal(me.data.user.username, 'admin');
  assert.equal(me.data.user.balance, 9999999);
});

test('register, duplicate check, logout and login again', async (t) => {
  const { app, base } = await startApp();
  t.after(() => app.close());

  const reg = await request(base, 'POST', '/api/auth/register', {
    body: { username: 'player1', password: 'secret1' },
  });
  assert.equal(reg.status, 201);
  assert.equal(reg.data.user.balance, 100000);
  assert.equal(reg.data.user.role, 'user');
  assert.ok(reg.cookie);

  const dup = await request(base, 'POST', '/api/auth/register', {
    body: { username: 'PLAYER1', password: 'secret1' },
  });
  assert.equal(dup.status, 409);

  const badName = await request(base, 'POST', '/api/auth/register', {
    body: { username: 'a!', password: 'secret1' },
  });
  assert.equal(badName.status, 400);

  const shortPw = await request(base, 'POST', '/api/auth/register', {
    body: { username: 'player2', password: '123' },
  });
  assert.equal(shortPw.status, 400);

  const me = await request(base, 'GET', '/api/me', { cookie: reg.cookie });
  assert.equal(me.data.user.username, 'player1');

  const logout = await request(base, 'POST', '/api/auth/logout', { cookie: reg.cookie });
  assert.equal(logout.status, 200);
  const meAfter = await request(base, 'GET', '/api/me', { cookie: reg.cookie });
  assert.equal(meAfter.data.user, null);

  const relogin = await login(base, 'player1', 'secret1');
  assert.equal(relogin.user.balance, 100000);
});

test('bet validation rejects bad requests', async (t) => {
  const { app, base } = await startApp({ betMs: 5000, rollMs: 500 });
  t.after(() => app.close());

  const unauth = await request(base, 'POST', '/api/game/bet', { body: { type: 'tai', amount: 1000 } });
  assert.equal(unauth.status, 401);

  const { cookie } = await login(base, 'admin', 'admin123');
  const state = await request(base, 'GET', '/api/game/state', { cookie });
  const roundId = state.data.round.id;
  const balanceBefore = state.data.user.balance;

  const badType = await request(base, 'POST', '/api/game/bet', { cookie, body: { type: 'lucky', amount: 1000, roundId } });
  assert.equal(badType.status, 400);

  const tooLow = await request(base, 'POST', '/api/game/bet', { cookie, body: { type: 'tai', amount: 500, roundId } });
  assert.equal(tooLow.status, 400);

  const fractional = await request(base, 'POST', '/api/game/bet', { cookie, body: { type: 'tai', amount: 1500.5, roundId } });
  assert.equal(fractional.status, 400);

  const tooHigh = await request(base, 'POST', '/api/game/bet', { cookie, body: { type: 'tai', amount: 10000001, roundId } });
  assert.equal(tooHigh.status, 400);

  const insufficient = await request(base, 'POST', '/api/game/bet', { cookie, body: { type: 'tai', amount: 10000000, roundId } });
  assert.equal(insufficient.status, 400);

  const staleRound = await request(base, 'POST', '/api/game/bet', { cookie, body: { type: 'tai', amount: 1000, roundId: 'stale-id' } });
  assert.equal(staleRound.status, 409);

  const after = await request(base, 'GET', '/api/me', { cookie });
  assert.equal(after.data.user.balance, balanceBefore);

  const ok = await request(base, 'POST', '/api/game/bet', { cookie, body: { type: 'tai', amount: 10000, roundId } });
  assert.equal(ok.status, 200);
  assert.equal(ok.data.balance, balanceBefore - 10000);
  assert.equal(ok.data.myBets.total, 10000);
  assert.deepEqual(ok.data.myBets.items, [{ type: 'tai', amount: 10000 }]);
});

test('cancel bet refunds stake and clears pending bets', async (t) => {
  const { app, base } = await startApp({ betMs: 5000, rollMs: 500 });
  t.after(() => app.close());

  const { cookie } = await login(base, 'admin', 'admin123');
  const state = await request(base, 'GET', '/api/game/state', { cookie });
  const roundId = state.data.round.id;

  const bet = await request(base, 'POST', '/api/game/bet', { cookie, body: { type: 'xiu', amount: 50000, roundId } });
  assert.equal(bet.status, 200);
  assert.equal(bet.data.balance, 9999999 - 50000);

  const cancel = await request(base, 'POST', '/api/game/cancel-bet', { cookie });
  assert.equal(cancel.status, 200);
  assert.equal(cancel.data.balance, 9999999);
  assert.equal(cancel.data.myBets.total, 0);

  const cancelAgain = await request(base, 'POST', '/api/game/cancel-bet', { cookie });
  assert.equal(cancelAgain.status, 400);
});

test('settles non-triple round with correct Tài, Xỉu and exact-sum payouts', async (t) => {
  const { app, base } = await startApp({
    betMs: 1200,
    rollMs: 150,
    rollDice: () => [6, 6, 5],
  });
  t.after(() => app.close());

  const { cookie } = await login(base, 'admin', 'admin123');
  const state = await request(base, 'GET', '/api/game/state', { cookie });
  assert.equal(state.data.round.phase, 'betting');
  const roundId = state.data.round.id;
  const roundNo = state.data.round.roundNo;

  // 10k Tài (x2), 20k Xỉu (lose), 1k Tổng 17 (x64) -> payout 20k + 64k = 84k
  for (const body of [
    { type: 'tai', amount: 10000, roundId },
    { type: 'xiu', amount: 20000, roundId },
    { type: 'sum_17', amount: 1000, roundId },
  ]) {
    const res = await request(base, 'POST', '/api/game/bet', { cookie, body });
    assert.equal(res.status, 200, JSON.stringify(res.data));
  }
  const afterBets = await request(base, 'GET', '/api/me', { cookie });
  assert.equal(afterBets.data.user.balance, 9999999 - 31000);

  const settled = await waitFor(async () => {
    const s = await request(base, 'GET', '/api/game/state', { cookie });
    if (s.data.lastRound && s.data.lastRound.roundNo === roundNo) return s.data;
    return null;
  });

  assert.deepEqual(settled.lastRound.dice, [6, 6, 5]);
  assert.equal(settled.lastRound.total, 17);
  assert.equal(settled.lastRound.isTriple, false);
  assert.ok(settled.myLastResult, 'myLastResult should be present');
  assert.equal(settled.myLastResult.roundNo, roundNo);
  assert.equal(settled.myLastResult.stake, 31000);
  assert.equal(settled.myLastResult.payout, 84000);
  assert.equal(settled.myLastResult.net, 53000);

  const byType = Object.fromEntries(settled.myLastResult.bets.map((b) => [b.type, b]));
  assert.equal(byType.tai.win, true);
  assert.equal(byType.tai.mult, 2);
  assert.equal(byType.tai.payout, 20000);
  assert.equal(byType.xiu.win, false);
  assert.equal(byType.xiu.payout, 0);
  assert.equal(byType.sum_17.win, true);
  assert.equal(byType.sum_17.mult, 64);
  assert.equal(byType.sum_17.payout, 64000);

  const me = await request(base, 'GET', '/api/me', { cookie });
  assert.equal(me.data.user.balance, 9999999 - 31000 + 84000);
  assert.equal(settled.history[0].roundNo, roundNo);
});

test('triple round: Bão pays x30, Tài/Xỉu lose, exact sum 18 pays x190', async (t) => {
  const { app, base } = await startApp({
    betMs: 1200,
    rollMs: 150,
    rollDice: () => [6, 6, 6],
  });
  t.after(() => app.close());

  const { cookie } = await login(base, 'admin', 'admin123');
  const state = await request(base, 'GET', '/api/game/state', { cookie });
  const roundId = state.data.round.id;
  const roundNo = state.data.round.roundNo;

  for (const body of [
    { type: 'bao', amount: 1000, roundId },
    { type: 'tai', amount: 5000, roundId },
    { type: 'xiu', amount: 5000, roundId },
    { type: 'sum_18', amount: 1000, roundId },
  ]) {
    const res = await request(base, 'POST', '/api/game/bet', { cookie, body });
    assert.equal(res.status, 200, JSON.stringify(res.data));
  }

  const settled = await waitFor(async () => {
    const s = await request(base, 'GET', '/api/game/state', { cookie });
    if (s.data.lastRound && s.data.lastRound.roundNo === roundNo) return s.data;
    return null;
  });

  assert.deepEqual(settled.lastRound.dice, [6, 6, 6]);
  assert.equal(settled.lastRound.total, 18);
  assert.equal(settled.lastRound.isTriple, true);

  const byType = Object.fromEntries(settled.myLastResult.bets.map((b) => [b.type, b]));
  assert.equal(byType.bao.win, true);
  assert.equal(byType.bao.payout, 30000);
  assert.equal(byType.tai.win, false);
  assert.equal(byType.xiu.win, false);
  assert.equal(byType.sum_18.win, true);
  assert.equal(byType.sum_18.payout, 190000);
  assert.equal(settled.myLastResult.payout, 220000);
  assert.equal(settled.myLastResult.net, 220000 - 12000);

  const me = await request(base, 'GET', '/api/me', { cookie });
  assert.equal(me.data.user.balance, 9999999 - 12000 + 220000);
});

test('admin overview and balance adjustment are admin-only', async (t) => {
  const { app, base } = await startApp({ betMs: 5000, rollMs: 500 });
  t.after(() => app.close());

  const reg = await request(base, 'POST', '/api/auth/register', {
    body: { username: 'player2', password: 'secret2' },
  });
  assert.equal(reg.status, 201);
  const playerCookie = reg.cookie;
  const playerId = reg.data.user.id;

  const forbiddenOverview = await request(base, 'GET', '/api/admin/overview', { cookie: playerCookie });
  assert.equal(forbiddenOverview.status, 403);

  const forbiddenAdjust = await request(base, 'POST', `/api/admin/users/${playerId}/balance`, {
    cookie: playerCookie,
    body: { mode: 'set', amount: 9999999 },
  });
  assert.equal(forbiddenAdjust.status, 403);

  const anon = await request(base, 'GET', '/api/admin/overview');
  assert.equal(anon.status, 401);

  const { cookie: adminCookie, user: adminUser } = await login(base, 'admin', 'admin123');

  const overview = await request(base, 'GET', '/api/admin/overview', { cookie: adminCookie });
  assert.equal(overview.status, 200);
  assert.equal(overview.data.stats.userCount, 2);
  const adminRow = overview.data.users.find((u) => u.id === adminUser.id);
  assert.equal(adminRow.balance, 9999999);

  const setRes = await request(base, 'POST', `/api/admin/users/${playerId}/balance`, {
    cookie: adminCookie,
    body: { mode: 'set', amount: 500000 },
  });
  assert.equal(setRes.status, 200);
  assert.equal(setRes.data.user.balance, 500000);

  const addRes = await request(base, 'POST', `/api/admin/users/${playerId}/balance`, {
    cookie: adminCookie,
    body: { mode: 'add', amount: 250000 },
  });
  assert.equal(addRes.status, 200);
  assert.equal(addRes.data.user.balance, 750000);

  const negative = await request(base, 'POST', `/api/admin/users/${playerId}/balance`, {
    cookie: adminCookie,
    body: { mode: 'add', amount: -100000 },
  });
  assert.equal(negative.status, 400);

  const badAmount = await request(base, 'POST', `/api/admin/users/${playerId}/balance`, {
    cookie: adminCookie,
    body: { mode: 'set', amount: 'abc' },
  });
  assert.equal(badAmount.status, 400);

  const unknownUser = await request(base, 'POST', '/api/admin/users/does-not-exist/balance', {
    cookie: adminCookie,
    body: { mode: 'set', amount: 1000 },
  });
  assert.equal(unknownUser.status, 404);

  const overviewAfter = await request(base, 'GET', '/api/admin/overview', { cookie: adminCookie });
  const playerRow = overviewAfter.data.users.find((u) => u.id === playerId);
  assert.equal(playerRow.balance, 750000);
  assert.ok(overviewAfter.data.transactions.some((tx) => tx.type === 'admin' && tx.userId === playerId));
});

test('data persists across server restart', async (t) => {
  const dataFile = tempDataFile();
  const first = await startApp({ dataFile, betMs: 5000, rollMs: 500 });
  const { cookie, user } = await login(first.base, 'admin', 'admin123');
  const adjust = await request(first.base, 'POST', `/api/admin/users/${user.id}/balance`, {
    cookie,
    body: { mode: 'set', amount: 1234567 },
  });
  assert.equal(adjust.status, 200);
  await first.app.close();

  const second = await startApp({ dataFile, betMs: 5000, rollMs: 500 });
  t.after(() => second.app.close());
  const relogin = await login(second.base, 'admin', 'admin123');
  assert.equal(relogin.user.balance, 1234567);
});

test('account overview and internal wallet transfer', async (t) => {
  const { app, base } = await startApp({ betMs: 5000, rollMs: 500 });
  t.after(() => app.close());

  const anon = await request(base, 'GET', '/api/account/overview');
  assert.equal(anon.status, 401);
  const anonTransfer = await request(base, 'POST', '/api/account/transfer', {
    body: { direction: 'to_wallet', amount: 10000 },
  });
  assert.equal(anonTransfer.status, 401);

  const reg = await request(base, 'POST', '/api/auth/register', {
    body: { username: 'account1', password: 'secret1' },
  });
  assert.equal(reg.status, 201);
  const cookie = reg.cookie;

  const overview = await request(base, 'GET', '/api/account/overview', { cookie });
  assert.equal(overview.status, 200);
  assert.equal(overview.data.user.username, 'account1');
  assert.equal(overview.data.user.balance, 100000);
  assert.equal(overview.data.user.wallet, 0);
  assert.ok(overview.data.user.createdAt > 0);
  assert.equal(overview.data.daily.length, 7);
  assert.equal(overview.data.vip.level, 0);
  assert.ok(Array.isArray(overview.data.bets));
  assert.ok(overview.data.transactions.length >= 1);
  for (const region of ['mienBac', 'wingo', 'sicbo', 'mienNam', 'keno', 'mienTrung']) {
    assert.ok(Array.isArray(overview.data.drawResults[region]) && overview.data.drawResults[region].length > 0);
  }

  const toWallet = await request(base, 'POST', '/api/account/transfer', {
    cookie,
    body: { direction: 'to_wallet', amount: 50000 },
  });
  assert.equal(toWallet.status, 200);
  assert.equal(toWallet.data.user.balance, 50000);
  assert.equal(toWallet.data.wallet, 50000);

  const tooMuch = await request(base, 'POST', '/api/account/transfer', {
    cookie,
    body: { direction: 'to_wallet', amount: 999999 },
  });
  assert.equal(tooMuch.status, 400);

  const tooSmall = await request(base, 'POST', '/api/account/transfer', {
    cookie,
    body: { direction: 'to_wallet', amount: 500 },
  });
  assert.equal(tooSmall.status, 400);

  const toMain = await request(base, 'POST', '/api/account/transfer', {
    cookie,
    body: { direction: 'to_main', amount: 20000 },
  });
  assert.equal(toMain.status, 200);
  assert.equal(toMain.data.user.balance, 70000);
  assert.equal(toMain.data.wallet, 30000);

  const after = await request(base, 'GET', '/api/account/overview', { cookie });
  assert.equal(after.data.user.balance, 70000);
  assert.equal(after.data.user.wallet, 30000);
  assert.equal(after.data.prize.balance, 30000);
  assert.ok(after.data.transactions.some((tx) => tx.type === 'transfer_out'));
  assert.ok(after.data.transactions.some((tx) => tx.type === 'transfer_in'));
});

test('serves homepage, game page, admin page, account page and standalone Bắn Cá', async (t) => {
  const { app, base } = await startApp({ betMs: 5000, rollMs: 500 });
  t.after(() => app.close());

  const home = await request(base, 'GET', '/');
  assert.equal(home.status, 200);
  assert.match(home.data, /LuckyWin/);
  assert.match(home.data, /game\.html|href="\/game"/);

  const game = await request(base, 'GET', '/game');
  assert.equal(game.status, 200);
  assert.match(game.data, /Tài Xỉu 3D/);

  const admin = await request(base, 'GET', '/admin');
  assert.equal(admin.status, 200);
  assert.match(admin.data, /Trang quản trị/);

  const account = await request(base, 'GET', '/account');
  assert.equal(account.status, 200);
  assert.match(account.data, /Trung tâm tài khoản/);

  const md5Page = await request(base, 'GET', '/md5');
  assert.equal(md5Page.status, 200);
  assert.match(md5Page.data, /TÀI XỈU MD5/);
  const md5Alias = await request(base, 'GET', '/game/md5');
  assert.equal(md5Alias.status, 200);
  assert.match(md5Alias.data, /TÀI XỈU MD5/);

  const banca = await request(base, 'GET', '/banca');
  assert.equal(banca.status, 200);
  assert.match(banca.data, /bcaCanvas/);
  const bancaGame = await request(base, 'GET', '/game/banca');
  assert.equal(bancaGame.status, 200);
  assert.match(bancaGame.data, /bcaCanvas/);
  const bancaAtlas = await request(base, 'GET', '/assets/banca/atlas.json');
  assert.equal(bancaAtlas.status, 200);
  assert.ok(bancaAtlas.data.fish1 && Object.keys(bancaAtlas.data.fish1.groups).length >= 20);
  assert.ok(bancaAtlas.data.fish2 && bancaAtlas.data.fish2.groups && bancaAtlas.data.bullet.groups);

  const xocdia = await request(base, 'GET', '/xocdia');
  assert.equal(xocdia.status, 200);
  assert.match(xocdia.data, /bcaCanvas|balanceText/);
  assert.match(xocdia.data, /xocdia\.js/);

  const missing = await request(base, 'GET', '/khong-ton-tai');
  assert.equal(missing.status, 404);

  const traversal = await request(base, 'GET', '/..%2f..%2fserver.js');
  assert.ok([403, 404].includes(traversal.status));
});

test('Tài Xỉu MD5: results are provably derived from MD5, tables and verify data are exposed', async (t) => {
  const { app, base } = await startApp({ betMs: 90, rollMs: 90 });
  t.after(() => app.close());

  const initial = await request(base, 'GET', '/api/game/state');
  assert.equal(initial.status, 200);
  const round = initial.data.round;
  assert.ok(round, 'expected an active round');
  assert.match(round.code, /^\d{5}$/);
  assert.match(round.commitment, /^[0-9a-f]{32}$/);
  assert.equal(round.serverSeed, undefined, 'serverSeed must stay hidden while betting');
  assert.equal(initial.data.md5.clientSeed, 'luckywin-md5-demo');
  assert.equal(initial.data.md5.formula, 'md5(serverSeed:clientSeed:roundNo)');
  assert.equal(initial.data.md5Tables.length, 5);
  assert.deepEqual(initial.data.md5Tables.map((tb) => tb.name), ['THẦN TÀI', 'CHU TƯỚC', 'THANH LONG', 'HUYỀN VŨ', 'KỲ LÂN']);
  for (const tb of initial.data.md5Tables) {
    assert.ok(tb.items.length >= 18);
    assert.ok(tb.items.every((n) => n >= 3 && n <= 18));
    assert.ok(tb.streak && tb.streak.count >= 1);
  }

  const settled = await waitFor(async () => {
    const res = await request(base, 'GET', '/api/game/state');
    return res.data.lastRound ? res.data.lastRound : null;
  });
  assert.ok(settled.serverSeed && settled.serverSeed.length === 32);
  assert.ok(settled.md5 && settled.md5.length === 32);
  assert.ok(settled.code && /^\d{5}$/.test(settled.code));
  assert.ok(settled.verify && settled.verify.includes(settled.serverSeed));

  const expectedHash = crypto.createHash('md5')
    .update(`${settled.serverSeed}:${settled.clientSeed}:${settled.roundNo}`)
    .digest('hex');
  assert.equal(settled.md5, expectedHash);
  const expectedDice = [0, 2, 4].map((i) => (parseInt(expectedHash.slice(i * 2, i * 2 + 2), 16) % 6) + 1);
  assert.deepEqual(settled.dice, expectedDice);
  assert.equal(settled.total, expectedDice.reduce((a, b) => a + b, 0));
  assert.equal(settled.category, settled.isTriple ? 'bao' : (settled.total >= 11 ? 'tai' : 'xiu'));

  const latest = await request(base, 'GET', '/api/game/state');
  assert.equal(latest.data.md5Tables[0].items[0], latest.data.lastRound.total);
});

test('fish demo game syncs coin balance with the account wallet', async (t) => {
  const { app, base } = await startApp();
  t.after(() => app.close());

  const unauth = await request(base, 'POST', '/api/fish/sync', { body: { delta: -500 } });
  assert.equal(unauth.status, 401);

  const { cookie } = await login(base, 'admin', 'admin123');
  const me = await request(base, 'GET', '/api/me', { cookie });
  const startBalance = me.data.user.balance;
  assert.ok(startBalance > 0);

  const lose = await request(base, 'POST', '/api/fish/sync', { cookie, body: { delta: -1500 } });
  assert.equal(lose.status, 200);
  assert.equal(lose.data.applied, -1500);
  assert.equal(lose.data.balance, startBalance - 1500);

  const win = await request(base, 'POST', '/api/fish/sync', { cookie, body: { delta: 5000 } });
  assert.equal(win.status, 200);
  assert.equal(win.data.applied, 5000);
  assert.equal(win.data.balance, startBalance + 3500);

  const bad = await request(base, 'POST', '/api/fish/sync', { cookie, body: { delta: 'abc' } });
  assert.equal(bad.status, 400);

  const tooLarge = await request(base, 'POST', '/api/fish/sync', { cookie, body: { delta: -999999999 } });
  assert.equal(tooLarge.status, 400);

  const drain = await request(base, 'POST', '/api/fish/sync', { cookie, body: { delta: -50000000 } });
  assert.equal(drain.status, 200);
  assert.equal(drain.data.balance, 0);
  assert.equal(drain.data.applied, -(startBalance + 3500));

  const overview = await request(base, 'GET', '/api/account/overview', { cookie });
  const fishTx = overview.data.transactions.filter((tx) => tx.type === 'fish_bet' || tx.type === 'fish_win');
  assert.ok(fishTx.length >= 2);
  assert.ok(fishTx.some((tx) => tx.method === 'Ví LuckyWin'));
});

test('xocdia game syncs coin balance with the account wallet', async (t) => {
  const { app, base } = await startApp();
  t.after(() => app.close());

  const unauth = await request(base, 'POST', '/api/xocdia/sync', { body: { delta: -1000 } });
  assert.equal(unauth.status, 401);

  const { cookie } = await login(base, 'admin', 'admin123');
  const me = await request(base, 'GET', '/api/me', { cookie });
  const startBalance = me.data.user.balance;

  const lose = await request(base, 'POST', '/api/xocdia/sync', { cookie, body: { delta: -50000 } });
  assert.equal(lose.status, 200);
  assert.equal(lose.data.balance, startBalance - 50000);

  const win = await request(base, 'POST', '/api/xocdia/sync', { cookie, body: { delta: 120000 } });
  assert.equal(win.status, 200);
  assert.equal(win.data.balance, startBalance + 70000);
  assert.equal(win.data.applied, 120000);

  const overview = await request(base, 'GET', '/api/account/overview', { cookie });
  const tx = overview.data.transactions.filter((t) => t.type === 'xocdia_bet' || t.type === 'xocdia_win');
  assert.ok(tx.length >= 2);
  assert.ok(tx.every((t) => t.method === 'Ví LuckyWin'));
});

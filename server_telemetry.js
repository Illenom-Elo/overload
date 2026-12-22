/**
 * 无限超载 (Overload) 轻量化零依赖 Node.js 数据回传 & 统计分析服务（安全加固版）
 * 环境变量：
 *   PORT=3880
 *   DATA_DIR=./overload_data
 *   ALLOWED_ORIGIN=https://example.com
 *   ADMIN_TOKEN=你的管理口令（设置后 /overload/api/stats 需带 ?token=... 或 Authorization: Bearer ...）
 *   ENABLE_CLOUD_SAVE=true（默认开启云存档与 6 位设备配对码，设为 false 可关闭）
 */
const http = require('http');
const https = require('https');
const fs = require('fs');
const fsp = fs.promises;
const readline = require('readline');
const path = require('path');
const crypto = require('crypto');
const zlib = require('zlib');
const util = require('util');
const { execFile } = require('child_process');
const gzipAsync = util.promisify(zlib.gzip);
const gunzipAsync = util.promisify(zlib.gunzip);

const PORT = Number(process.env.PORT || 3880);
const DATA_DIR = process.env.DATA_DIR || path.resolve(__dirname, 'overload_data');
const SAVES_DIR = path.join(DATA_DIR, 'saves');
const ALLOWED_ORIGIN = (process.env.ALLOWED_ORIGIN || 'https://dshwake.ltd').replace(/\/+$/, '');
const ADMIN_TOKEN = (process.env.ADMIN_TOKEN || '').trim();
const RELEASE_TOKEN = (process.env.RELEASE_TOKEN || '').trim();
const GITHUB_FEEDBACK_TOKEN = (process.env.GITHUB_FEEDBACK_TOKEN || '').trim();
const GITHUB_FEEDBACK_REPO = (process.env.GITHUB_FEEDBACK_REPO || 'Illenom-Elo/overload').trim();
const feedbackDedup = new Map();
const FEEDBACK_DEDUP_TTL_MS = 6 * 60 * 60 * 1000;

function sanitizeFeedbackText(val, maxLen) {
  return String(val ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, maxLen);
}

function postGithubFeedbackIssue(record) {
  if (!GITHUB_FEEDBACK_TOKEN || !GITHUB_FEEDBACK_REPO.includes('/')) return;
  const isAuto = record.kind === 'auto_error';
  const gameTag = record.game === 'survivor' ? '[SURVIVOR]' : '[CHIBI]';
  const labels = isAuto ? ['player-feedback', 'auto-error'] : ['player-feedback'];
  const prefix = isAuto ? `${gameTag}[自动报错]` : `${gameTag}[玩家反馈/${record.category}]`;
  const title = `${prefix} ${record.message.replace(/\s+/g, ' ').slice(0, 68)}`;
  const ctx = record.context || {};
  const lines = [
    `- **类型**: \`${record.kind}\` (${record.category})`,
    `- **时间**: \`${record.ts}\``,
    `- **视口/触控**: \`${ctx.viewport || 'unknown'}\` (dpr=${ctx.dpr || '?'}, touch=${ctx.touch ? 'yes' : 'no'})`,
    `- **进度**: week=\`${ctx.week ?? '?'}\`, region=\`${ctx.region || '?'}\`, roster=\`${ctx.rosterLen ?? '?'}\`, screen=\`${ctx.screen || '?'}\``,
    '',
    '### 内容',
    record.message
  ];
  if (record.detail) {
    lines.push('', '### 详情/堆栈', '```', record.detail, '```');
  }
  if (Array.isArray(record.recentErrors) && record.recentErrors.length) {
    lines.push('', '### 近期错误日志', '```', record.recentErrors.join('\n'), '```');
  }
  const payload = JSON.stringify({ title, body: lines.join('\n'), labels });
  const req = https.request({
    hostname: 'api.github.com',
    path: `/repos/${GITHUB_FEEDBACK_REPO}/issues`,
    method: 'POST',
    headers: {
      'User-Agent': 'Overload-Feedback-Bridge/1.0',
      'Accept': 'application/vnd.github+json',
      'Authorization': `Bearer ${GITHUB_FEEDBACK_TOKEN}`,
      'Content-Type': 'application/json',
      'Content-Length': Buffer.byteLength(payload)
    },
    timeout: 10000
  }, (ghRes) => {
    ghRes.resume();
    if (ghRes.statusCode >= 400) {
      console.error(`[feedback->github] HTTP ${ghRes.statusCode}`);
    }
  });
  req.on('error', (err) => console.error('[feedback->github] error:', err && err.message));
  req.on('timeout', () => { try { req.destroy(); } catch {} });
  req.write(payload);
  req.end();
}
const ENABLE_CLOUD_SAVE = String(process.env.ENABLE_CLOUD_SAVE ?? 'true').toLowerCase() !== 'false';
const _maxDailyEnv = process.env.MAX_DAILY_BYTES !== undefined ? String(process.env.MAX_DAILY_BYTES).trim() : '';
const _rawMaxDailyBytes = _maxDailyEnv !== '' ? Number(_maxDailyEnv) : (50 * 1024 * 1024);
const MAX_DAILY_BYTES = (Number.isFinite(_rawMaxDailyBytes) && _rawMaxDailyBytes >= 0) ? _rawMaxDailyBytes : (50 * 1024 * 1024); // 50MB/天防刷盘
const ALLOWED_EVENTS = new Set(['session_start', 'run_start', 'stage_clear', 'run_end', 'run_heartbeat', 'client_error', 'fps_anomaly']);

fs.mkdirSync(SAVES_DIR, { recursive: true });

// 轻量级内存 IP 限速器（每 5 分钟清理过期桶，防内存泄漏）
const rateBuckets = new Map();
const MAX_RATE_BUCKETS = 10000;
function checkRateLimit(ip, scope, maxPerMin) {
  const now = Date.now();
  const key = `${scope}:${ip}`;
  let b = rateBuckets.get(key);
  if (!b || now - b.start >= 60000) {
    if (rateBuckets.size >= MAX_RATE_BUCKETS) {
      const cutoff = now - 60000;
      for (const [k, v] of rateBuckets) { if (v.start < cutoff) rateBuckets.delete(k); }
      if (rateBuckets.size >= MAX_RATE_BUCKETS) {
        const oldest = rateBuckets.keys().next().value;
        if (oldest !== undefined) rateBuckets.delete(oldest);
      }
    }
    b = { start: now, count: 0 };
    rateBuckets.set(key, b);
  }
  b.count++;
  return b.count <= maxPerMin;
}
setInterval(() => {
  const cutoff = Date.now() - 120000;
  for (const [k, v] of rateBuckets) {
    if (v.start < cutoff) rateBuckets.delete(k);
  }
}, 300000).unref();

const TRUST_PROXY = process.env.TRUST_PROXY === 'true';
function getClientIp(req) {
  const remote = (req.socket?.remoteAddress || 'unknown').slice(0, 64);
  if (TRUST_PROXY && (remote === '127.0.0.1' || remote === '::1' || remote === '::ffff:127.0.0.1')) {
    const xri = req.headers['x-real-ip'];
    if (typeof xri === 'string' && xri.trim()) return xri.trim().slice(0, 64);
  }
  return remote;
}

function isAllowedOrigin(req) {
  const origin = String(req.headers['origin'] || '').replace(/\/+$/, '');
  const referer = String(req.headers['referer'] || '');
  const remote = req.socket?.remoteAddress || '';
  const isLocal = remote === '127.0.0.1' || remote === '::1' || remote === '::ffff:127.0.0.1';
  if (origin) return origin === ALLOWED_ORIGIN;
  if (referer) return referer.startsWith(ALLOWED_ORIGIN + '/') || referer === ALLOWED_ORIGIN;
  // 本机 curl 自检放行（无 X-Real-IP 且来源为回环地址）
  if (isLocal && !req.headers['x-real-ip'] && !req.headers['x-forwarded-for']) return true;
  return false;
}

function safeEqual(a, b) {
  const ba = Buffer.from(String(a || ''));
  const bb = Buffer.from(String(b || ''));
  if (ba.length !== bb.length || ba.length === 0) return false;
  return crypto.timingSafeEqual(ba, bb);
}

function checkAdminAuth(req, parsedUrl) {
  if (!ADMIN_TOKEN) {
    const remote = req.socket?.remoteAddress || '';
    const isLocal = remote === '127.0.0.1' || remote === '::1' || remote === '::ffff:127.0.0.1';
    return isLocal && !req.headers['x-real-ip'] && !req.headers['x-forwarded-for'];
  }
  const qToken = parsedUrl.searchParams.get('token') || '';
  const authHdr = String(req.headers['authorization'] || '');
  const bToken = authHdr.startsWith('Bearer ') ? authHdr.slice(7).trim() : '';
  return safeEqual(qToken, ADMIN_TOKEN) || safeEqual(bToken, ADMIN_TOKEN);
}

function todayFile() {
  const d = new Date().toISOString().slice(0, 10);
  return path.join(DATA_DIR, `telemetry_${d}.jsonl`);
}

const _dailyBytesMap = new Map();
let _appendChain = Promise.resolve();
let _saveFileCount = -1;
try { _saveFileCount = new Set(fs.readdirSync(SAVES_DIR).filter(f => (f.endsWith('.json.gz') || f.endsWith('.json')) && !/\.bak\d+\.json\.gz$/.test(f)).map(f => f.replace(/\.json(?:\.gz)?$/, ''))).size; } catch { _saveFileCount = 0; }

function appendEvents(items) {
  const fp = todayFile();
  let curBytes = _dailyBytesMap.get(fp);
  if (curBytes === undefined) {
    try { curBytes = fs.existsSync(fp) ? fs.statSync(fp).size : 0; } catch { curBytes = 0; }
    if (_dailyBytesMap.size > 20) _dailyBytesMap.clear();
    _dailyBytesMap.set(fp, curBytes);
  }
  if (curBytes >= MAX_DAILY_BYTES) return false;
  const nowTs = Date.now();
  const lines = items.map(it => JSON.stringify({ ...it, serverTs: nowTs })).join('\n') + '\n';
  const addBytes = Buffer.byteLength(lines, 'utf8');
  if (curBytes + addBytes > MAX_DAILY_BYTES) return false;
  _dailyBytesMap.set(fp, curBytes + addBytes);
  _appendChain = _appendChain.then(() => fsp.appendFile(fp, lines, 'utf8')).catch((err) => {
    const latest = _dailyBytesMap.get(fp);
    if (typeof latest === 'number') _dailyBytesMap.set(fp, Math.max(0, latest - addBytes));
    const now = Date.now();
    if (!appendEvents._lastErrLog || now - appendEvents._lastErrLog > 30000) {
      appendEvents._lastErrLog = now;
      console.error('[telemetry] appendFile failed:', err && err.message ? err.message : err);
    }
  });
  return true;
}

const DANGEROUS_KEYS = new Set(['__proto__', 'constructor', 'prototype', 'toString', 'valueOf', 'hasOwnProperty']);
function sanitizeIdToken(raw, maxLen = 48) {
  const s = String(raw || '').replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, maxLen);
  return (!s || DANGEROUS_KEYS.has(s)) ? '' : s;
}
function isJsonContentType(req) {
  const ct = String(req.headers['content-type'] || '').trim();
  return /^application\/json(?:\s*;|$)/i.test(ct);
}

function sanitizeEvent(it) {
  if (!it || typeof it !== 'object' || Array.isArray(it)) return null;
  if (!ALLOWED_EVENTS.has(it.event)) return null;
  const uid = sanitizeIdToken(it.uid, 48);
  if (!uid) return null;
  const out = { event: it.event, uid };
  if (it.runId != null) { const v = sanitizeIdToken(it.runId, 64); if (v) out.runId = v; }
  if (it.diff != null) { const _d = String(it.diff).toLowerCase().replace(/[^a-z0-9_\-]/g, '').slice(0, 16); out.diff = /^n[1-6]$/.test(_d) ? _d : 'unknown'; }
  if (it.startWeapon != null) { const v = sanitizeIdToken(it.startWeapon, 40); if (v) out.startWeapon = v; }
  if (it.stage != null && Number.isFinite(Number(it.stage))) out.stage = Math.max(0, Math.min(9999, Number(it.stage)));
  if (it.bossTTK != null && Number.isFinite(Number(it.bossTTK))) out.bossTTK = Math.max(0, Math.min(86400, Number(it.bossTTK)));
  if (it.stageSec != null && Number.isFinite(Number(it.stageSec))) out.stageSec = Math.max(0, Math.min(86400, Number(it.stageSec)));
  if (it.deathSource != null) out.deathSource = String(it.deathSource).slice(0, 80);
  if (it.mode != null) out.mode = String(it.mode).slice(0, 32);
  if (it.msg != null) out.msg = String(it.msg).slice(0, 240);
  if (it.src != null) out.src = String(it.src).slice(0, 64);
  if (it.kills != null && Number.isFinite(Number(it.kills))) out.kills = Math.max(0, Math.min(1e9, Math.round(Number(it.kills))));
  if (it.lv != null && Number.isFinite(Number(it.lv))) out.lv = Math.max(0, Math.min(10000, Math.round(Number(it.lv))));
  const verVal = it.ver != null ? it.ver : it.v;
  if (verVal != null) out.ver = String(verVal).slice(0, 24);
  if (it.device != null) out.device = (it.device === 'mobile' ? 'mobile' : 'desktop');
  if (it.screen != null) out.screen = String(it.screen).replace(/[^0-9x]/g, '').slice(0, 16);
  if (it.isMobile != null) out.isMobile = !!it.isMobile;
  if (it.ecoUsed != null) out.ecoUsed = !!it.ecoUsed;
  if (it.hasSave != null) out.hasSave = !!it.hasSave;
  if (it.rerollsUsed != null && Number.isFinite(Number(it.rerollsUsed))) out.rerollsUsed = Math.max(0, Math.min(9999, Math.round(Number(it.rerollsUsed))));
  if (it.banishesUsed != null && Number.isFinite(Number(it.banishesUsed))) out.banishesUsed = Math.max(0, Math.min(9999, Math.round(Number(it.banishesUsed))));
  if (it.avgFps != null && Number.isFinite(Number(it.avgFps))) out.avgFps = Math.max(0, Math.min(240, Math.round(Number(it.avgFps))));
  if (it.minFps != null && Number.isFinite(Number(it.minFps))) out.minFps = Math.max(0, Math.min(240, Math.round(Number(it.minFps))));
  if (it.logicMs != null && Number.isFinite(Number(it.logicMs))) out.logicMs = Number(Math.max(0, Math.min(5000, Number(it.logicMs))).toFixed(1));
  if (it.renderMs != null && Number.isFinite(Number(it.renderMs))) out.renderMs = Number(Math.max(0, Math.min(5000, Number(it.renderMs))).toFixed(1));
  if (it.hitchMs != null && Number.isFinite(Number(it.hitchMs))) out.hitchMs = Math.max(0, Math.min(10000, Math.round(Number(it.hitchMs))));
  if (it.enemies != null && Number.isFinite(Number(it.enemies))) out.enemies = Math.max(0, Math.min(2000, Math.round(Number(it.enemies))));
  if (it.zones != null && Number.isFinite(Number(it.zones))) out.zones = Math.max(0, Math.min(500, Math.round(Number(it.zones))));
  if (it.projectiles != null && Number.isFinite(Number(it.projectiles))) out.projectiles = Math.max(0, Math.min(5000, Math.round(Number(it.projectiles))));
  if (it.dpr != null && Number.isFinite(Number(it.dpr))) out.dpr = Number(Math.max(0.25, Math.min(4, Number(it.dpr))).toFixed(2));
  if (it.reason != null) out.reason = String(it.reason).replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 32);
  if (it.timeSec != null && Number.isFinite(Number(it.timeSec))) out.timeSec = Math.max(0, Math.min(864000, Math.round(Number(it.timeSec))));
  if (it.gold != null && Number.isFinite(Number(it.gold))) out.gold = Math.max(0, Math.min(1e30, Number(it.gold)));
  if (it.archiveWeaponsCnt != null && Number.isFinite(Number(it.archiveWeaponsCnt))) out.archiveWeaponsCnt = Math.max(0, Math.min(64, Math.round(Number(it.archiveWeaponsCnt))));
  if (it.archiveMaxLv != null && Number.isFinite(Number(it.archiveMaxLv))) out.archiveMaxLv = Math.max(0, Math.min(100, Math.round(Number(it.archiveMaxLv))));
  if (it.neutralKills != null && Number.isFinite(Number(it.neutralKills))) out.neutralKills = Math.max(0, Math.min(999, Math.round(Number(it.neutralKills))));
  if (it.curses != null && Number.isFinite(Number(it.curses))) out.curses = Math.max(0, Math.min(5000, Math.round(Number(it.curses))));
  if (it.realm != null && Number.isFinite(Number(it.realm))) out.realm = Math.max(0, Math.min(100, Math.round(Number(it.realm))));
  if (it.sacCount != null && Number.isFinite(Number(it.sacCount))) out.sacCount = Math.max(0, Math.min(200, Math.round(Number(it.sacCount))));
  if (it.overloadBuys != null && Number.isFinite(Number(it.overloadBuys))) out.overloadBuys = Math.max(0, Math.min(9999, Math.round(Number(it.overloadBuys))));
  if (it.endlessTier != null && Number.isFinite(Number(it.endlessTier))) out.endlessTier = Math.max(0, Math.min(999, Math.round(Number(it.endlessTier))));
  if (it.allPicks != null && Number.isFinite(Number(it.allPicks))) out.allPicks = Math.max(0, Math.min(500, Math.round(Number(it.allPicks))));
  const _pickStr = (x, lim) => (typeof x === 'string' ? x : (x && typeof x.id === 'string' ? x.id : '')).replace(/[^a-zA-Z0-9_]/g, '').slice(0, lim);
  if (Array.isArray(it.weapons)) out.weapons = it.weapons.slice(0, 12).map(w => _pickStr(w, 32)).filter(Boolean);
  if (Array.isArray(it.fused)) out.fused = it.fused.slice(0, 10).map(f => _pickStr(f, 36)).filter(Boolean);
  if (Array.isArray(it.activeCombos)) out.activeCombos = it.activeCombos.slice(0, 24).map(c => _pickStr(c, 36)).filter(Boolean);
  if (Array.isArray(it.relics)) out.relics = it.relics.slice(0, 40).map(r => _pickStr(r, 32)).filter(Boolean);
  if (Array.isArray(it.passives)) out.passives = it.passives.slice(0, 28).map(p => _pickStr(p, 32)).filter(Boolean);
  else if (it.passives && typeof it.passives === 'object') out.passives = Object.keys(it.passives).slice(0, 28).map(p => _pickStr(p, 32)).filter(Boolean);
  if (Array.isArray(it.bannedWeapons)) out.bannedWeapons = it.bannedWeapons.slice(0, 24).map(w => _pickStr(w, 32)).filter(Boolean);
  if (Array.isArray(it.bannedPassives)) out.bannedPassives = it.bannedPassives.slice(0, 48).map(p => _pickStr(p, 32)).filter(Boolean);
  if (Array.isArray(it.bannedRelics)) out.bannedRelics = it.bannedRelics.slice(0, 36).map(r => _pickStr(r, 32)).filter(Boolean);
  if (it.waveTrait != null) out.waveTrait = String(it.waveTrait).slice(0, 40);
  if (it.metaTotalLv != null && Number.isFinite(Number(it.metaTotalLv))) out.metaTotalLv = Math.max(0, Math.min(5000, Math.round(Number(it.metaTotalLv))));
  if (it.sets && typeof it.sets === 'object' && !Array.isArray(it.sets)) {
    const cleanSets = Object.create(null);
    for (const [sk, sv] of Object.entries(it.sets).slice(0, 12)) {
      const k = String(sk).replace(/[^a-zA-Z0-9_]/g, '').slice(0, 32);
      if (k && !DANGEROUS_KEYS.has(k) && Number(sv) >= 2) cleanSets[k] = Math.min(12, Math.round(Number(sv)));
    }
    if (Object.keys(cleanSets).length) out.sets = cleanSets;
  }
  if (it.bal && typeof it.bal === 'object' && !Array.isArray(it.bal)) {
    const b = it.bal;
    const cleanBal = {};
    const clampNum = (v, lo, hi, dec = 1) => {
      const n = Number(v);
      if (!Number.isFinite(n)) return null;
      const c = Math.max(lo, Math.min(hi, n));
      return dec > 0 ? Number(c.toFixed(dec)) : Math.round(c);
    };
    const fields = [
      ['bossHitPct', 0, 500, 1], ['dtpsPct', 0, 500, 1], ['gateCnt', 0, 999, 0],
      ['archArtCnt', 0, 24, 0], ['fusedCnt', 0, 24, 0], ['setFused', 0, 1, 0],
      ['dpsLog', 0, 40, 2], ['ehpLog', 0, 40, 2], ['drPct', 0, 100, 0], ['dodgePct', 0, 100, 0]
    ];
    for (const [k, lo, hi, dec] of fields) {
      if (b[k] != null) { const cv = clampNum(b[k], lo, hi, dec); if (cv != null) cleanBal[k] = cv; }
    }
    if (Object.keys(cleanBal).length) out.bal = cleanBal;
  }
  if (Array.isArray(it.topDmg)) {
    out.topDmg = it.topDmg.slice(0, 5).map(d => ({
      src: String(d && d.src || '').slice(0, 48),
      pct: Number.isFinite(Number(d && d.pct)) ? Math.max(0, Math.min(100, Math.round(Number(d.pct)))) : 0,
      ...(Number.isFinite(Number(d && d.val)) ? { val: Math.max(0, Math.min(1e300, Number(d.val))) } : {})
    })).filter(d => d.src);
  }
  return out;
}

let _statsCacheBuf = null;
let _statsCacheTs = 0;
let _statsInFlight = null;
const STATS_CACHE_MS = 30000;

async function computeStatsBuf() {
  const now = Date.now();
  if (_statsCacheBuf && now - _statsCacheTs < STATS_CACHE_MS) return _statsCacheBuf;
  if (_statsInFlight) return _statsInFlight;
  _statsInFlight = (async () => {
    const obj = await computeStatsAsync();
    const buf = Buffer.from(JSON.stringify(obj, null, 2), 'utf8');
    _statsCacheBuf = buf;
    _statsCacheTs = Date.now();
    return buf;
  })().finally(() => { _statsInFlight = null; });
  return _statsInFlight;
}

function isValidCalendarDate(d) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return false;
  const dt = new Date(d + 'T00:00:00Z');
  return !Number.isNaN(dt.getTime()) && dt.toISOString().slice(0, 10) === d;
}

async function computeStatsAsync() {
  const dirFiles = await fsp.readdir(DATA_DIR).catch(() => []);
  const files = dirFiles.filter(f => /^telemetry_\d{4}-\d{2}-\d{2}\.jsonl$/.test(f) && isValidCalendarDate(f.slice(10, 20))).sort().slice(-14);
  const players = new Set();
  const sessionPlayers = new Set();
  const daily = Object.create(null);
  const byDevice = { mobile: { uv: new Set(), runs: 0, scoredRuns: 0, sumStage: 0, fpsSum: 0, fpsCnt: 0, errors: 0 }, desktop: { uv: new Set(), runs: 0, scoredRuns: 0, sumStage: 0, fpsSum: 0, fpsCnt: 0, errors: 0 } };
  const runs = { total: 0, byDiff: Object.create(null), byWeapon: Object.create(null) };
  const runTracker = Object.create(null);
  const deaths = Object.create(null);
  const stageTTK = Object.create(null);
  const relicPick = Object.create(null);
  const fusedPick = Object.create(null);
  const errAgg = Object.create(null);
  const seenRunEnds = new Set();
  const seenStageClears = new Set();
  const banCounts = { weapons: Object.create(null), passives: Object.create(null), relics: Object.create(null), runs: 0 };
  const byVer = Object.create(null);
  const fpsDist = { desktop: { lt30: 0, mid: 0, ok: 0 }, mobile: { lt30: 0, mid: 0, ok: 0 } };
  const userFirstDay = Object.create(null);
  const errors = [];
  // 轻量化多映射数值平衡累加器（单遍 O(N) 构建维度卡底层映射）
  const STAGE_BANDS = ['S1-10', 'S11-25', 'S26-50', 'S51-100', 'S101-200', 'S201+'];
  const stageBandOf = (st) => st <= 10 ? 'S1-10' : (st <= 25 ? 'S11-25' : (st <= 50 ? 'S26-50' : (st <= 100 ? 'S51-100' : (st <= 200 ? 'S101-200' : 'S201+'))));
  const ART_TIERS = ['0', '1', '2-3', '4+'];
  const artTierOf = (n) => n <= 0 ? '0' : (n === 1 ? '1' : (n <= 3 ? '2-3' : '4+'));
  const _mkBalBucket = () => ({ clears: 0, deaths: 0, samples: 0, sumSt: 0, ttks: [], sumSec: 0, secCnt: 0, sumHit: 0, hitCnt: 0, gateHits: 0, gateSamples: 0, setFusedHits: 0, setFusedSamples: 0, sumDpsLog: 0, dpsCnt: 0, sumEhpLog: 0, ehpCnt: 0 });
  const _recBal = (bk, ev, st, isClear, isDeath) => {
    bk.samples++;
    if (isClear) bk.clears++;
    if (isDeath) bk.deaths++;
    bk.sumSt += st;
    if (ev.bossTTK > 0 && ev.bossTTK <= 600 && bk.ttks.length < 4000) bk.ttks.push(Number(ev.bossTTK));
    if (ev.stageSec > 0 && ev.stageSec <= 3600) { bk.sumSec += Number(ev.stageSec); bk.secCnt++; }
    const b = ev.bal;
    if (b && typeof b === 'object') {
      if (Number.isFinite(b.bossHitPct) && b.bossHitPct >= 0) { bk.sumHit += b.bossHitPct; bk.hitCnt++; }
      if (Number.isFinite(b.gateCnt)) { bk.gateSamples++; if (b.gateCnt > 0) bk.gateHits++; }
      if (b.setFused === 0 || b.setFused === 1) { bk.setFusedSamples++; if (b.setFused === 1) bk.setFusedHits++; }
      if (Number.isFinite(b.dpsLog) && b.dpsLog > 0) { bk.sumDpsLog += b.dpsLog; bk.dpsCnt++; }
      if (Number.isFinite(b.ehpLog) && b.ehpLog > 0) { bk.sumEhpLog += b.ehpLog; bk.ehpCnt++; }
    }
  };
  const bmDiff = Object.create(null);
  const bmBand = Object.create(null);
  const bmArt = Object.create(null);
  const bmMatrix = Object.create(null);
  const bmSet = Object.create(null);
  const bmDeath = Object.create(null);
  let totalDeathEvents = 0;
  const fpsAnom = {
    total: 0, uids: new Set(),
    byDevice: { desktop: 0, mobile: 0 },
    byReason: Object.create(null),
    byStageBand: Object.create(null),
    sumAvgFps: 0, fpsCnt: 0,
    sumLogicMs: 0, logicCnt: 0,
    sumRenderMs: 0, renderCnt: 0,
    recent: []
  };

  for (const f of files) {
    const day = f.replace('telemetry_', '').replace('.jsonl', '');
    const fp = path.join(DATA_DIR, f);
    let _stream = null, rl = null;
    try {
      _stream = fs.createReadStream(fp, { encoding: 'utf8' });
      rl = readline.createInterface({ input: _stream, crlfDelay: Infinity });
      for await (const rawLine of rl) {
      const line = rawLine.trim();
      if (!line) continue;
      try {
        const ev = JSON.parse(line);
        if (!ev || typeof ev !== 'object' || Array.isArray(ev)) continue;
        daily[day] ||= { dau: new Set(), sessions: 0, runs: 0 };
        const dev = (ev.device === 'mobile' || ev.isMobile) ? 'mobile' : 'desktop';
        if (ev.uid) { players.add(ev.uid); daily[day].dau.add(ev.uid); byDevice[dev].uv.add(ev.uid); if (!userFirstDay[ev.uid] || day < userFirstDay[ev.uid]) userFirstDay[ev.uid] = day; }
        // 先执行 stage_clear / run_end 去重，避免重复上报污染 byVer 与 fpsDist 统计
        if (ev.event === 'stage_clear' && ev.runId && ev.runId !== 'none') {
          const _scPreKey = `${ev.runId}_${Number(ev.stage || 1)}`;
          if (seenStageClears.has(_scPreKey)) continue;
          seenStageClears.add(_scPreKey);
        } else if (ev.event === 'run_end' && ev.runId && ev.runId !== 'none') {
          if (seenRunEnds.has(ev.runId)) continue;
          seenRunEnds.add(ev.runId);
        }
        const verKey = ev.ver || 'unknown';
        byVer[verKey] ||= { runs: 0, clears: 0, errors: 0 };
        if (ev.event === 'run_start') {
          byVer[verKey].runs++;
          if (Array.isArray(ev.bannedWeapons) || Array.isArray(ev.bannedPassives) || Array.isArray(ev.bannedRelics)) {
            banCounts.runs++;
            for (const w of (ev.bannedWeapons || [])) banCounts.weapons[w] = (banCounts.weapons[w] || 0) + 1;
            for (const p of (ev.bannedPassives || [])) banCounts.passives[p] = (banCounts.passives[p] || 0) + 1;
            for (const r of (ev.bannedRelics || [])) banCounts.relics[r] = (banCounts.relics[r] || 0) + 1;
          }
        } else if (ev.event === 'stage_clear') byVer[verKey].clears++;
        else if (ev.event === 'client_error') byVer[verKey].errors++;
        if (ev.avgFps > 0 && ev.event !== 'fps_anomaly') { const fb = fpsDist[dev] || fpsDist.desktop; if (ev.avgFps < 30) fb.lt30++; else if (ev.avgFps < 45) fb.mid++; else fb.ok++; }
        const rid = ev.runId && ev.runId !== 'none' ? ev.runId : `${ev.uid || 'anon'}_${ev.serverTs || 0}`;
        if (ev.event === 'session_start') {
          daily[day].sessions++;
          if (ev.uid) sessionPlayers.add(ev.uid);
        } else if (ev.event === 'run_start') {
          runs.total++; daily[day].runs++; byDevice[dev].runs++;
          const dk = ev.diff || 'unknown';
          runs.byDiff[dk] = (runs.byDiff[dk] || 0) + 1;
          runTracker[rid] ||= { weapon: ev.startWeapon || 'unknown', maxStage: 1, scored: false, dev, diff: dk };
          if (ev.startWeapon) runTracker[rid].weapon = ev.startWeapon;
        } else if (ev.event === 'run_heartbeat') {
          if (ev.bal && typeof ev.bal === 'object') {
            const st = Number(ev.stage || 1);
            const df = ev.diff || 'n1';
            const band = stageBandOf(st);
            const at = artTierOf(Number(ev.bal.archArtCnt || 0));
            bmDiff[df] ||= _mkBalBucket(); _recBal(bmDiff[df], ev, st, false, false);
            bmBand[band] ||= _mkBalBucket(); _recBal(bmBand[band], ev, st, false, false);
            bmArt[at] ||= _mkBalBucket(); _recBal(bmArt[at], ev, st, false, false);
          }
        } else if (ev.event === 'stage_clear') {
          const st = Number(ev.stage || 1);
          const _df = ev.diff || 'n1';
          const _band = stageBandOf(st);
          const _at = artTierOf(Number(ev.bal?.archArtCnt ?? (ev.archiveWeaponsCnt > 0 ? 1 : 0)));
          bmDiff[_df] ||= _mkBalBucket(); _recBal(bmDiff[_df], ev, st, true, false);
          bmBand[_band] ||= _mkBalBucket(); _recBal(bmBand[_band], ev, st, true, false);
          bmArt[_at] ||= _mkBalBucket(); _recBal(bmArt[_at], ev, st, true, false);
          const _mk = `${_df}|${_band}`;
          bmMatrix[_mk] ||= _mkBalBucket(); _recBal(bmMatrix[_mk], ev, st, true, false);
          if (ev.sets && typeof ev.sets === 'object') {
            for (const [sid, cnt] of Object.entries(ev.sets)) {
              if (Number(cnt) >= 2) { bmSet[sid] ||= _mkBalBucket(); _recBal(bmSet[sid], ev, st, true, false); }
            }
          }
          const k = `${ev.diff || 'n1'}_S${st}`;
          stageTTK[k] ||= { cnt: 0, ttkCnt: 0, secCnt: 0, sumTTK: 0, sumSec: 0 };
          stageTTK[k].cnt++;
          if (ev.bossTTK > 0) { stageTTK[k].sumTTK += Number(ev.bossTTK); stageTTK[k].ttkCnt++; }
          if (ev.stageSec > 0 && ev.stageSec <= 3600) { stageTTK[k].sumSec += Number(ev.stageSec); stageTTK[k].secCnt++; }
          if (ev.bossTTK > 0 && ev.bossTTK <= 600) { const _ta = (stageTTK[k].ttks ||= []); if (_ta.length < 4000) _ta.push(Number(ev.bossTTK)); }
          if (ev.avgFps > 0) { byDevice[dev].fpsSum += ev.avgFps; byDevice[dev].fpsCnt++; }
          runTracker[rid] ||= { weapon: ev.startWeapon || 'unknown', diff: ev.diff || 'n1', maxStage: st, scored: true, dev };
          if (ev.diff) runTracker[rid].diff = ev.diff;
          if (ev.startWeapon) runTracker[rid].weapon = ev.startWeapon;
          if (st > runTracker[rid].maxStage) runTracker[rid].maxStage = st;
          runTracker[rid].scored = true;
        } else if (ev.event === 'run_end') {
          const st = Number(ev.stage || 1);
          if (ev.avgFps > 0) { byDevice[dev].fpsSum += ev.avgFps; byDevice[dev].fpsCnt++; }
          runTracker[rid] ||= { weapon: ev.startWeapon || 'unknown', diff: ev.diff || 'n1', maxStage: st, scored: true, dev };
          if (ev.diff) runTracker[rid].diff = ev.diff;
          if (ev.startWeapon) runTracker[rid].weapon = ev.startWeapon;
          if (st > runTracker[rid].maxStage) runTracker[rid].maxStage = st;
          runTracker[rid].scored = true;
          const ds = ev.deathSource || 'unknown';
          deaths[ds] = (deaths[ds] || 0) + 1;
          totalDeathEvents++;
          const _dfE = ev.diff || 'n1';
          const _bandE = stageBandOf(st);
          const _atE = artTierOf(Number(ev.bal?.archArtCnt ?? (ev.archiveWeaponsCnt > 0 ? 1 : 0)));
          bmDiff[_dfE] ||= _mkBalBucket(); _recBal(bmDiff[_dfE], ev, st, false, true);
          bmBand[_bandE] ||= _mkBalBucket(); _recBal(bmBand[_bandE], ev, st, false, true);
          bmArt[_atE] ||= _mkBalBucket(); _recBal(bmArt[_atE], ev, st, false, true);
          const _mkE = `${_dfE}|${_bandE}`;
          bmMatrix[_mkE] ||= _mkBalBucket(); _recBal(bmMatrix[_mkE], ev, st, false, true);
          bmDeath[ds] ||= { cnt: 0, sumSt: 0, sumHit: 0, hitCnt: 0 };
          bmDeath[ds].cnt++; bmDeath[ds].sumSt += st;
          if (Number.isFinite(ev.bal?.bossHitPct)) { bmDeath[ds].sumHit += ev.bal.bossHitPct; bmDeath[ds].hitCnt++; }
          if (ev.sets && typeof ev.sets === 'object') {
            for (const [sid, cnt] of Object.entries(ev.sets)) {
              if (Number(cnt) >= 2) { bmSet[sid] ||= _mkBalBucket(); _recBal(bmSet[sid], ev, st, false, true); }
            }
          }
          if (Array.isArray(ev.relics)) for (const r of ev.relics) { relicPick[r] ||= { cnt: 0, sumSt: 0 }; relicPick[r].cnt++; relicPick[r].sumSt += st; }
          if (Array.isArray(ev.fused)) for (const fid of ev.fused) { fusedPick[fid] ||= { cnt: 0, sumSt: 0 }; fusedPick[fid].cnt++; fusedPick[fid].sumSt += st; }
        } else if (ev.event === 'client_error') {
          byDevice[dev].errors++;
          const ek = `${ev.src || 'unknown'}|${(ev.msg || '').slice(0, 80)}`;
          errAgg[ek] ||= { src: ev.src || 'unknown', msg: (ev.msg || '').slice(0, 120), cnt: 0, uvs: new Set(), lastTs: 0 };
          errAgg[ek].cnt++; if (ev.uid) errAgg[ek].uvs.add(ev.uid); errAgg[ek].lastTs = Math.max(errAgg[ek].lastTs, ev.serverTs || 0);
          errors.push({ ts: ev.serverTs, stage: ev.stage, mode: ev.mode, dev, ver: ev.ver || '', msg: ev.msg, src: ev.src });
          if (errors.length > 20) errors.shift();
        } else if (ev.event === 'fps_anomaly') {
          fpsAnom.total++;
          if (ev.uid) fpsAnom.uids.add(ev.uid);
          fpsAnom.byDevice[dev] = (fpsAnom.byDevice[dev] || 0) + 1;
          const rsn = ev.reason || 'sustained_low_fps';
          fpsAnom.byReason[rsn] = (fpsAnom.byReason[rsn] || 0) + 1;
          const bandA = stageBandOf(Number(ev.stage || 1));
          fpsAnom.byStageBand[bandA] = (fpsAnom.byStageBand[bandA] || 0) + 1;
          if (ev.avgFps != null && Number.isFinite(Number(ev.avgFps))) { fpsAnom.sumAvgFps += Number(ev.avgFps); fpsAnom.fpsCnt++; }
          if (ev.logicMs != null && Number.isFinite(Number(ev.logicMs))) { fpsAnom.sumLogicMs += Number(ev.logicMs); fpsAnom.logicCnt++; }
          if (ev.renderMs != null && Number.isFinite(Number(ev.renderMs))) { fpsAnom.sumRenderMs += Number(ev.renderMs); fpsAnom.renderCnt++; }
          fpsAnom.recent.push({
            ts: ev.serverTs || 0, dev, screen: ev.screen || '', stage: Number(ev.stage || 0), diff: ev.diff || '',
            avgFps: Number(ev.avgFps ?? 0), minFps: Number(ev.minFps ?? 0),
            logicMs: Number(ev.logicMs ?? 0), renderMs: Number(ev.renderMs ?? 0), hitchMs: Number(ev.hitchMs ?? 0),
            enemies: Number(ev.enemies ?? 0), zones: Number(ev.zones ?? 0), projectiles: Number(ev.projectiles ?? 0),
            dpr: Number(ev.dpr ?? 1), reason: rsn, ecoUsed: !!ev.ecoUsed, ver: ev.ver || ''
          });
          if (fpsAnom.recent.length > 30) fpsAnom.recent.shift();
        }
      } catch {}
    }
    } catch {} finally {
      if (rl) try { rl.close(); } catch {}
      if (_stream) try { _stream.destroy(); } catch {}
    }
  }
  const funnelMilestones = [1, 5, 10, 20, 30, 50, 80, 100, 150, 200, 300, 500, 600];
  const stageFunnel = Object.create(null);
  const stageFunnelByDiff = Object.create(null);
  for (const ms of funnelMilestones) stageFunnel[`S${ms}+`] = 0;
  for (const r of Object.values(runTracker)) {
    if (!r.scored) continue;
    const df = r.diff || 'unknown';
    stageFunnelByDiff[df] ||= Object.fromEntries(funnelMilestones.map(ms => [`S${ms}+`, 0]));
    for (const ms of funnelMilestones) if (r.maxStage >= ms) stageFunnelByDiff[df][`S${ms}+`]++;
    const w = r.weapon || 'unknown';
    runs.byWeapon[w] ||= { cnt: 0, maxStage: 0, sumStage: 0 };
    runs.byWeapon[w].cnt++;
    runs.byWeapon[w].sumStage += r.maxStage;
    if (r.maxStage > runs.byWeapon[w].maxStage) runs.byWeapon[w].maxStage = r.maxStage;
    const dBucket = byDevice[r.dev || 'desktop'];
    dBucket.sumStage += r.maxStage;
    dBucket.scoredRuns++;
    for (const ms of funnelMilestones) if (r.maxStage >= ms) stageFunnel[`S${ms}+`]++;
  }

  const avgTTK = Object.create(null);
  for (const [k, v] of Object.entries(stageTTK)) {
    const arr = (v.ttks || []).slice().sort((a, b) => a - b);
    const p50 = arr.length ? Number(arr[Math.floor(arr.length * 0.5)].toFixed(1)) : 0;
    const p90 = arr.length ? Number(arr[Math.min(arr.length - 1, Math.floor(arr.length * 0.9))].toFixed(1)) : 0;
    avgTTK[k] = { clears: v.cnt, avgBossTTK: v.ttkCnt ? Number((v.sumTTK / v.ttkCnt).toFixed(1)) : 0, p50BossTTK: p50, p90BossTTK: p90, avgStageSec: v.secCnt ? Number((v.sumSec / v.secCnt).toFixed(1)) : 0 };
  }
  const weaponPerf = Object.create(null);
  for (const [w, v] of Object.entries(runs.byWeapon)) {
    weaponPerf[w] = { runs: v.cnt, avgStage: Number((v.sumStage / v.cnt).toFixed(1)), maxStage: v.maxStage };
  }
  const topDeaths = Object.entries(deaths).sort((a, b) => b[1] - a[1]).slice(0, 12);
  const dailyTrend = Object.entries(daily).map(([day, d]) => ({ day, dau: d.dau.size, sessions: d.sessions, runs: d.runs }));
  const deviceSplit = {};
  for (const [dk, dv] of Object.entries(byDevice)) {
    deviceSplit[dk] = { uv: dv.uv.size, runs: Math.max(dv.runs, dv.scoredRuns), scoredRuns: dv.scoredRuns, avgStage: dv.scoredRuns ? Number((dv.sumStage / dv.scoredRuns).toFixed(1)) : 0, avgFps: dv.fpsCnt ? Math.round(dv.fpsSum / dv.fpsCnt) : null, errors: dv.errors };
  }
  const topErrors = Object.values(errAgg).sort((a, b) => b.cnt - a.cnt).slice(0, 12).map(e => ({ src: e.src, msg: e.msg, cnt: e.cnt, uv: e.uvs.size, lastTs: e.lastTs }));
  const topRelics = Object.entries(relicPick).sort((a, b) => b[1].cnt - a[1].cnt).slice(0, 12).map(([id, v]) => ({ id, cnt: v.cnt, avgStage: Number((v.sumSt / v.cnt).toFixed(1)) }));
  const topFused = Object.entries(fusedPick).sort((a, b) => b[1].cnt - a[1].cnt).slice(0, 12).map(([id, v]) => ({ id, cnt: v.cnt, avgStage: Number((v.sumSt / v.cnt).toFixed(1)) }));

  const _finBal = (bk) => {
    const arr = bk.ttks.slice().sort((a, b) => a - b);
    const p50 = arr.length ? Number(arr[Math.floor(arr.length * 0.5)].toFixed(1)) : 0;
    const p90 = arr.length ? Number(arr[Math.min(arr.length - 1, Math.floor(arr.length * 0.9))].toFixed(1)) : 0;
    return {
      samples: bk.samples, clears: bk.clears, deaths: bk.deaths,
      avgStage: bk.samples ? Number((bk.sumSt / bk.samples).toFixed(1)) : 0,
      p50TTK: p50, p90TTK: p90,
      avgStageSec: bk.secCnt ? Number((bk.sumSec / bk.secCnt).toFixed(1)) : 0,
      avgHitPct: bk.hitCnt ? Number((bk.sumHit / bk.hitCnt).toFixed(1)) : 0,
      gateRate: bk.gateSamples ? Number((bk.gateHits / bk.gateSamples * 100).toFixed(1)) : 0,
      setFuseRate: bk.setFusedSamples ? Number((bk.setFusedHits / bk.setFusedSamples * 100).toFixed(1)) : 0,
      avgDpsLog: bk.dpsCnt ? Number((bk.sumDpsLog / bk.dpsCnt).toFixed(2)) : 0,
      avgEhpLog: bk.ehpCnt ? Number((bk.sumEhpLog / bk.ehpCnt).toFixed(2)) : 0
    };
  };
  const diffRunAgg = Object.create(null);
  for (const r of Object.values(runTracker)) {
    if (!r.scored) continue;
    const df = r.diff || 'unknown';
    diffRunAgg[df] ||= { runs: 0, sumSt: 0, maxSt: 0 };
    diffRunAgg[df].runs++; diffRunAgg[df].sumSt += r.maxStage;
    if (r.maxStage > diffRunAgg[df].maxSt) diffRunAgg[df].maxSt = r.maxStage;
  }
  const byDiffMap = Object.create(null);
  for (const dk of ['n1', 'n2', 'n3', 'n4', 'n5', 'n6', ...Object.keys(bmDiff)]) {
    if (DANGEROUS_KEYS.has(dk) || Object.prototype.hasOwnProperty.call(byDiffMap, dk)) continue;
    if (!bmDiff[dk] && !diffRunAgg[dk] && !runs.byDiff[dk]) continue;
    const fb = bmDiff[dk] ? _finBal(bmDiff[dk]) : _finBal(_mkBalBucket());
    const ra = diffRunAgg[dk] || { runs: 0, sumSt: 0, maxSt: 0 };
    byDiffMap[dk] = {
      runs: Math.max(runs.byDiff[dk] || 0, ra.runs),
      avgRunStage: ra.runs ? Number((ra.sumSt / ra.runs).toFixed(1)) : fb.avgStage,
      maxStage: ra.maxSt,
      ...fb
    };
  }
  const byStageBandMap = Object.create(null);
  for (const b of STAGE_BANDS) if (bmBand[b]) byStageBandMap[b] = _finBal(bmBand[b]);
  const byArtifactTierMap = Object.create(null);
  for (const at of ART_TIERS) if (bmArt[at]) byArtifactTierMap[at] = _finBal(bmArt[at]);
  const byDiffBandMatrix = Object.create(null);
  for (const [mk, bk] of Object.entries(bmMatrix)) {
    const fb = _finBal(bk);
    byDiffBandMatrix[mk] = { clears: fb.clears, deaths: fb.deaths, p50TTK: fb.p50TTK, avgHitPct: fb.avgHitPct, gateRate: fb.gateRate };
  }
  const bySetMap = Object.create(null);
  for (const [sid, bk] of Object.entries(bmSet).sort((a, b) => b[1].samples - a[1].samples).slice(0, 14)) {
    bySetMap[sid] = _finBal(bk);
  }
  const byDeathSrcList = Object.entries(bmDeath).sort((a, b) => b[1].cnt - a[1].cnt).slice(0, 12).map(([source, v]) => ({
    source, cnt: v.cnt,
    pct: totalDeathEvents ? Number((v.cnt / totalDeathEvents * 100).toFixed(1)) : 0,
    avgStage: Number((v.sumSt / v.cnt).toFixed(1)),
    avgHitPct: v.hitCnt ? Number((v.sumHit / v.hitCnt).toFixed(1)) : 0
  }));
  const healthAlerts = [];
  for (const [band, v] of Object.entries(byStageBandMap)) {
    if (v.clears >= 3 && v.p50TTK > 0 && v.p50TTK < 4 && band !== 'S1-10' && band !== 'S11-25') {
      healthAlerts.push({ level: 'warn', dim: `关卡段 ${band}`, tag: '偏快/秒Boss', detail: `P50 TTK=${v.p50TTK}s (<4s)，输出可能溢出` });
    } else if (v.clears >= 3 && v.p50TTK > 45) {
      healthAlerts.push({ level: 'warn', dim: `关卡段 ${band}`, tag: '刮痧/血量偏高', detail: `P50 TTK=${v.p50TTK}s (>45s)` });
    }
    if (v.samples >= 3 && (v.avgHitPct >= 45 || v.gateRate >= 35)) {
      healthAlerts.push({ level: 'danger', dim: `关卡段 ${band}`, tag: '高危秒杀风险', detail: `均最高单击=${v.avgHitPct}%，防秒杀触发率=${v.gateRate}%` });
    }
  }
  if (byArtifactTierMap['0'] && byArtifactTierMap['4+'] && byArtifactTierMap['0'].avgDpsLog > 0 && byArtifactTierMap['4+'].avgDpsLog > 0) {
    const logDelta = Number((byArtifactTierMap['4+'].avgDpsLog - byArtifactTierMap['0'].avgDpsLog).toFixed(2));
    if (logDelta > 2.5) {
      healthAlerts.push({ level: 'warn', dim: '神器耦合(4+ vs 0)', tag: '多神器膨胀偏陡', detail: `DPS对数差 +${logDelta} (>2.5，约 ${Math.round(Math.pow(10, Math.min(6, logDelta)))}x)` });
    }
  }
  const fpsAnomalies = {
    total: fpsAnom.total,
    uniquePlayers: fpsAnom.uids.size,
    byDevice: fpsAnom.byDevice,
    byReason: fpsAnom.byReason,
    byStageBand: fpsAnom.byStageBand,
    avgFps: fpsAnom.fpsCnt ? Number((fpsAnom.sumAvgFps / fpsAnom.fpsCnt).toFixed(1)) : 0,
    avgLogicMs: fpsAnom.logicCnt ? Number((fpsAnom.sumLogicMs / fpsAnom.logicCnt).toFixed(1)) : 0,
    avgRenderMs: fpsAnom.renderCnt ? Number((fpsAnom.sumRenderMs / fpsAnom.renderCnt).toFixed(1)) : 0,
    recent: fpsAnom.recent.slice(-30).reverse()
  };
  if (fpsAnomalies.total >= 5) {
    healthAlerts.push({
      level: (fpsAnomalies.avgFps > 0 && fpsAnomalies.avgFps < 25) ? 'danger' : 'warn',
      dim: '帧率异常监控',
      tag: '掉帧/卡顿告警',
      detail: `累计 ${fpsAnomalies.total} 次（影响 ${fpsAnomalies.uniquePlayers} 人，桌面 ${fpsAnomalies.byDevice.desktop} / 移动 ${fpsAnomalies.byDevice.mobile}，均帧 ${fpsAnomalies.avgFps} FPS，逻辑 ${fpsAnomalies.avgLogicMs}ms / 渲染 ${fpsAnomalies.avgRenderMs}ms）`
    });
  }
  for (const [dk, fb] of Object.entries(fpsDist)) {
    const fTot = (fb.lt30 || 0) + (fb.mid || 0) + (fb.ok || 0);
    if (fTot >= 10 && (fb.lt30 / fTot) >= 0.15) {
      healthAlerts.push({
        level: 'warn',
        dim: `帧率分布(${dk === 'mobile' ? '移动端' : '桌面端'})`,
        tag: '<30FPS占比偏高',
        detail: `<30FPS 样本 ${fb.lt30}/${fTot} (${(fb.lt30 / fTot * 100).toFixed(1)}%)`
      });
    }
  }
  const balanceMaps = {
    updatedAt: new Date().toISOString(),
    byDiff: byDiffMap,
    byStageBand: byStageBandMap,
    byArtifactTier: byArtifactTierMap,
    byDiffBandMatrix,
    bySet: bySetMap,
    byDeathSrc: byDeathSrcList,
    healthAlerts
  };

  const resObj = {
    uniquePlayers: players.size,
    sessionPlayers: sessionPlayers.size,
    totalRuns: runs.total,
    runsByDiff: { ...runs.byDiff },
    deviceSplit,
    dailyTrend,
    stageFunnel,
    stageFunnelByDiff,
    byVer,
    fpsDist,
    fpsAnomalies,
    banRate: {
      sampledRuns: banCounts.runs,
      topBannedWeapons: Object.entries(banCounts.weapons).sort((a, b) => b[1] - a[1]).slice(0, 12),
      topBannedPassives: Object.entries(banCounts.passives).sort((a, b) => b[1] - a[1]).slice(0, 12),
      topBannedRelics: Object.entries(banCounts.relics).sort((a, b) => b[1] - a[1]).slice(0, 12)
    },
    retention: (() => {
      const days = Object.keys(daily).sort();
      const addDay = (d, n) => { const dt = new Date(d + 'T00:00:00Z'); if (Number.isNaN(dt.getTime())) return ''; dt.setUTCDate(dt.getUTCDate() + n); return dt.toISOString().slice(0, 10); };
      const calc = (offset) => {
        let base = 0, ret = 0;
        for (const [u, d0] of Object.entries(userFirstDay)) {
          const td = addDay(d0, offset);
          if (daily[td]) { base++; if (daily[td].dau.has(u)) ret++; }
        }
        return base ? { base, retained: ret, rate: Number((ret / base * 100).toFixed(1)) } : { base: 0, retained: 0, rate: 0 };
      };
      return { daysCovered: days.length, d1: calc(1), d3: calc(3), d7: calc(7) };
    })(),
    weaponPerf,
    topRelics,
    topFused,
    topDeaths,
    stagePacing: avgTTK,
    balanceMaps,
    topErrors,
    recentErrors: errors.slice(-20)
  };
  return resObj;
}

function _escHtml(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function renderBalanceBoardHtml(stats) {
  const bm = (stats && stats.balanceMaps) || { byDiff: {}, byStageBand: {}, byArtifactTier: {}, byDiffBandMatrix: {}, bySet: {}, byDeathSrc: [], healthAlerts: [] };
  const pill = (txt, cls = '') => `<span class="pill ${cls}">${_escHtml(txt)}</span>`;
  const statusTag = (v) => {
    if (v.avgHitPct >= 45 || v.gateRate >= 35) return pill('高危秒杀', 'bad');
    if (v.p50TTK > 45) return pill('偏刮痧', 'warn');
    if (v.p50TTK > 0 && v.p50TTK < 4) return pill('偏快', 'warn');
    return pill('健康', 'ok');
  };
  const alertsHtml = (bm.healthAlerts && bm.healthAlerts.length)
    ? bm.healthAlerts.map(a => `<div class="alert ${a.level === 'danger' ? 'bad' : 'warn'}"><b>${_escHtml(a.dim)}</b> ${pill(a.tag, a.level === 'danger' ? 'bad' : 'warn')} <span>${_escHtml(a.detail)}</span></div>`).join('')
    : '<div class="empty">当前样本未触发异常预警（TTK / 单击承伤 / 神器耦合均在阈值内）</div>';
  const diffRows = Object.entries(bm.byDiff || {}).map(([dk, v]) => `
    <tr><td><b>${_escHtml(dk.toUpperCase())}</b></td><td>${v.runs}</td><td>S${v.avgRunStage} / S${v.maxStage}</td><td>${v.p50TTK}s / ${v.p90TTK}s</td><td>${v.avgHitPct}%</td><td>${v.setFuseRate}%</td><td>${statusTag(v)}</td></tr>`).join('') || '<tr><td colspan="7" class="empty">暂无难度样本</td></tr>';
  const bandRows = Object.entries(bm.byStageBand || {}).map(([bk, v]) => `
    <tr><td><b>${_escHtml(bk)}</b></td><td>${v.clears}/${v.deaths}</td><td>${v.p50TTK}s / ${v.p90TTK}s</td><td>${v.avgStageSec}s</td><td>${v.avgHitPct}% (${v.gateRate}%)</td><td>${v.avgDpsLog} / ${v.avgEhpLog}</td><td>${statusTag(v)}</td></tr>`).join('') || '<tr><td colspan="7" class="empty">暂无分段样本</td></tr>';
  const artRows = Object.entries(bm.byArtifactTier || {}).map(([ak, v]) => `
    <tr><td><b>${_escHtml(ak)} 把</b></td><td>${v.samples}</td><td>S${v.avgStage}</td><td>${v.p50TTK}s</td><td>${v.avgDpsLog}</td><td>${v.avgHitPct}%</td></tr>`).join('') || '<tr><td colspan="6" class="empty">暂无神器分层样本</td></tr>';
  const deathRows = (bm.byDeathSrc || []).map(d => `
    <tr><td>${_escHtml(d.source)}</td><td>${d.cnt} (${d.pct}%)</td><td>S${d.avgStage}</td><td>${d.avgHitPct}%</td></tr>`).join('') || '<tr><td colspan="4" class="empty">暂无阵亡样本</td></tr>';
  const setRows = Object.entries(bm.bySet || {}).map(([sk, v]) => `
    <tr><td>${_escHtml(sk)}</td><td>${v.samples}</td><td>S${v.avgStage}</td><td>${v.p50TTK}s</td></tr>`).join('') || '<tr><td colspan="4" class="empty">暂无套装样本</td></tr>';
  const fa = (stats && stats.fpsAnomalies) || { total: 0, uniquePlayers: 0, byDevice: { desktop: 0, mobile: 0 }, byReason: {}, byStageBand: {}, avgFps: 0, avgLogicMs: 0, avgRenderMs: 0, recent: [] };
  const faReasons = Object.entries(fa.byReason || {}).map(([k, v]) => `${k}:${v}`).join(' · ') || '无';
  const faSummaryHtml = `<div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px;">`
    + pill(`异常总计 ${fa.total}`, fa.total >= 5 ? 'bad' : (fa.total > 0 ? 'warn' : 'ok'))
    + pill(`影响玩家 ${fa.uniquePlayers}`)
    + pill(`桌面 ${fa.byDevice?.desktop || 0} / 移动 ${fa.byDevice?.mobile || 0}`)
    + pill(`均帧 ${fa.avgFps || '-'} FPS`, fa.avgFps > 0 && fa.avgFps < 30 ? 'bad' : (fa.avgFps > 0 && fa.avgFps < 45 ? 'warn' : 'ok'))
    + pill(`逻辑 ${fa.avgLogicMs || 0}ms / 渲染 ${fa.avgRenderMs || 0}ms`)
    + pill(`原因: ${faReasons}`)
    + `</div>`;
  const faRows = (fa.recent || []).map(r => {
    const tStr = r.ts ? new Date(r.ts).toISOString().replace('T', ' ').slice(5, 19) : '-';
    const fpsCls = r.avgFps < 25 ? 'bad' : (r.avgFps < 35 ? 'warn' : 'ok');
    return `<tr><td>${_escHtml(tStr)}</td><td>${_escHtml(r.dev)}${r.screen ? ' ' + _escHtml(r.screen) : ''}</td><td>S${r.stage} · ${_escHtml((r.diff || '').toUpperCase())}</td><td>${pill(`${r.avgFps}/${r.minFps}`, fpsCls)}</td><td>${r.logicMs} / ${r.renderMs}ms${r.hitchMs ? ` (卡${r.hitchMs}ms)` : ''}</td><td>怪${r.enemies} · 地${r.zones} · 弹${r.projectiles}</td><td>${r.dpr}</td><td>${_escHtml(r.reason)}</td></tr>`;
  }).join('') || '<tr><td colspan="8" class="empty">暂无帧率异常上报（当前运行平稳）</td></tr>';
  const matrixRows = Object.entries(bm.byDiffBandMatrix || {}).sort().map(([mk, v]) => {
    const [d, b] = mk.split('|');
    return `<div class="mcell" data-diff="${_escHtml(d)}"><b>${_escHtml(d.toUpperCase())} · ${_escHtml(b)}</b><div>清${v.clears}/死${v.deaths} · TTK ${v.p50TTK}s · 单击${v.avgHitPct}%</div></div>`;
  }).join('') || '<div class="empty">暂无交叉矩阵样本</div>';
  return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>无限超载 · 轻量化数值平衡维度卡</title>
<style>
*{box-sizing:border-box}body{margin:0;padding:16px;background:#0b1020;color:#e6eefc;font:13px/1.45 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif}
.top{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:14px;padding-bottom:10px;border-bottom:1px solid #1e2a47}
.top h1{margin:0;font-size:17px;color:#7dd3fc}.meta{font-size:12px;color:#93a7cc}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(360px,1fr));gap:12px}
.card{background:#121a30;border:1px solid #223055;border-radius:10px;padding:12px 14px;box-shadow:0 4px 14px rgba(0,0,0,.25)}
.card.wide{grid-column:1 / -1}.card h2{margin:0 0 8px;font-size:14px;color:#ffd56b;display:flex;justify-content:space-between;align-items:center}
table{width:100%;border-collapse:collapse;font-size:12px}th,td{padding:5px 6px;border-bottom:1px solid #1c2744;text-align:left}th{color:#8fa6cf;font-weight:600}
.pill{display:inline-block;padding:1px 6px;border-radius:99px;font-size:11px;font-weight:600;background:#1f2d4f;color:#bfe0ff}
.pill.ok{background:#12382c;color:#6ef3c5}.pill.warn{background:#3d2f12;color:#ffd56b}.pill.bad{background:#421725;color:#ff8fa8}
.alert{padding:6px 8px;border-radius:7px;margin-bottom:6px;background:#1a223b;border-left:3px solid #ffd56b;font-size:12px}
.alert.bad{border-left-color:#ff6b98}.empty{color:#7f93b8;font-size:12px;padding:6px 0}
.mgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(195px,1fr));gap:8px}
.mcell{background:#0e1528;border:1px solid #202d4f;border-radius:7px;padding:7px 9px;font-size:11.5px;color:#c9d8f5}
.mcell b{display:block;color:#7dd3fc;margin-bottom:2px}
</style></head><body>
<div class="top">
  <h1>📊 无限超载 · 轻量化数值平衡监控（多映射维度卡）</h1>
  <div class="meta">独立玩家 <b>${stats.uniquePlayers || 0}</b> · 总局数 <b>${stats.totalRuns || 0}</b> · 更新 ${_escHtml((bm.updatedAt || '').replace('T', ' ').slice(0, 19))} UTC</div>
</div>
<div class="grid">
  <section class="card wide"><h2>🚦 自动平衡预警卡</h2>${alertsHtml}</section>
  <section class="card"><h2>📈 难度梯度卡 (N1–N6)</h2><table><thead><tr><th>难度</th><th>局数</th><th>均关/最高</th><th>TTK P50/P90</th><th>均单击%</th><th>6件融合率</th><th>状态</th></tr></thead><tbody>${diffRows}</tbody></table></section>
  <section class="card"><h2>🎯 关卡分段节奏卡</h2><table><thead><tr><th>分段</th><th>清/死</th><th>TTK P50/P90</th><th>单关秒</th><th>单击%(闸门%)</th><th>lgDPS/lgEHP</th><th>状态</th></tr></thead><tbody>${bandRows}</tbody></table></section>
  <section class="card"><h2>✨ 神器耦合梯度卡</h2><table><thead><tr><th>神器数</th><th>样本</th><th>均关</th><th>P50 TTK</th><th>均lgDPS</th><th>均单击%</th></tr></thead><tbody>${artRows}</tbody></table></section>
  <section class="card"><h2>☠️ 致死来源风险卡</h2><table><thead><tr><th>致死源</th><th>次数(占比)</th><th>均关</th><th>均单击%</th></tr></thead><tbody>${deathRows}</tbody></table></section>
  <section class="card"><h2>🧩 套装构筑表现卡</h2><table><thead><tr><th>套装</th><th>样本</th><th>均关</th><th>P50 TTK</th></tr></thead><tbody>${setRows}</tbody></table></section>
  <section class="card wide"><h2>🖥️ 帧率异常监控卡 (持续&lt;35FPS / 单帧&gt;120ms卡顿)</h2>${faSummaryHtml}<table><thead><tr><th>时间(UTC)</th><th>设备/分辨率</th><th>关卡/难度</th><th>均/最低FPS</th><th>逻辑/渲染</th><th>同屏实体</th><th>DPR</th><th>触发原因</th></tr></thead><tbody>${faRows}</tbody></table></section>
  <section class="card wide"><h2>🗺️ 难度 × 关卡段 交叉映射卡</h2><div class="mgrid">${matrixRows}</div></section>
</div></body></html>`;
}

function readBody(req, maxBytes) {
  return new Promise((resolve, reject) => {
    const cl = Number(req.headers['content-length']);
    if (Number.isFinite(cl) && cl > maxBytes) {
      req.pause();
      reject(new Error('payload_too_large'));
      return;
    }
    const chunks = [];
    let totalBytes = 0;
    let aborted = false;
    req.on('data', chunk => {
      if (aborted) return;
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      totalBytes += buf.length;
      if (totalBytes > maxBytes) {
        aborted = true;
        req.pause();
        reject(new Error('payload_too_large'));
        return;
      }
      chunks.push(buf);
    });
    req.on('end', () => { if (!aborted) resolve(Buffer.concat(chunks).toString('utf8')); });
    req.on('error', err => { if (!aborted) reject(err); });
    req.on('close', () => { if (!aborted && !req.complete) { aborted = true; reject(new Error('client_aborted')); } });
  });
}

const _saveLocks = new Map();

// 方案1：6 位一次性设备配对码（10 分钟有效，零外部依赖内存池）
const _pairCodes = new Map();
const MAX_PAIR_CODES = 2000;
const PAIR_TTL_MS = 10 * 60 * 1000;
setInterval(() => {
  const now = Date.now();
  for (const [k, v] of _pairCodes) { if (v.expiresAt <= now) _pairCodes.delete(k); }
}, 60000).unref();

function _buildSaveSummary(bundle, rev, updatedAt) {
  const run = bundle && bundle.run && typeof bundle.run === 'object' ? bundle.run : null;
  const meta = bundle && bundle.meta && typeof bundle.meta === 'object' ? bundle.meta : null;
  const eq = run && run.player && run.player.equip ? Object.values(run.player.equip).filter(Boolean) : [];
  const mythicCount = eq.filter(g => g && g.rarity === 'mythic').length;
  return {
    stage: run ? Number(run.stage || 0) : 0,
    lv: run && run.player ? Number(run.player.lv || 0) : 0,
    diff: run ? String(run.selectedDiffId || 'n1') : '',
    timeSec: run ? Math.round(Number(run.time || 0)) : 0,
    mythicCount,
    shards: meta ? Math.floor(Number(meta.shards || 0)) : 0,
    rev: Number(rev || 1),
    updatedAt: Number(updatedAt || Date.now())
  };
}

async function _readSavedRecord(uid) {
  const candidates = [
    { fp: path.join(SAVES_DIR, `${uid}.json.gz`), isGz: true },
    { fp: path.join(SAVES_DIR, `${uid}.bak1.json.gz`), isGz: true, isBackup: true },
    { fp: path.join(SAVES_DIR, `${uid}.bak2.json.gz`), isGz: true, isBackup: true },
    { fp: path.join(SAVES_DIR, `${uid}.bak3.json.gz`), isGz: true, isBackup: true },
    { fp: path.join(SAVES_DIR, `${uid}.json`), isGz: false }
  ];
  let sawCorrupt = false;
  for (const c of candidates) {
    try {
      const buf = await fsp.readFile(c.fp);
      const text = c.isGz ? (await gunzipAsync(buf, { maxOutputLength: 4 * 1024 * 1024 })).toString('utf8') : buf.toString('utf8');
      const record = JSON.parse(text);
      if (record && typeof record === 'object' && !Array.isArray(record)) {
        return { record, fp: c.fp, isGz: c.isGz, recoveredFromBackup: !!c.isBackup };
      }
      sawCorrupt = true;
    } catch (err) {
      if (err && err.code === 'ENOENT') continue;
      sawCorrupt = true;
    }
  }
  return sawCorrupt ? { corrupted: true } : null;
}

async function _writeSavedRecordAtomic(uid, obj, opts = {}) {
  const fpGz = path.join(SAVES_DIR, `${uid}.json.gz`);
  const bak1 = path.join(SAVES_DIR, `${uid}.bak1.json.gz`);
  const bak2 = path.join(SAVES_DIR, `${uid}.bak2.json.gz`);
  const bak3 = path.join(SAVES_DIR, `${uid}.bak3.json.gz`);
  const tmpFp = `${fpGz}.${process.pid}.${Date.now()}.${crypto.randomBytes(6).toString('hex')}.tmp`;
  const gzBuf = await gzipAsync(Buffer.from(JSON.stringify(obj), 'utf8'), { level: 6 });
  try {
    await fsp.writeFile(tmpFp, gzBuf);
    // 临时文件落盘成功后再轮转 3 份环形备份；若主档已损坏（恢复自备份或校验失败）跳过轮转，防止污染 bak1
    let shouldRotate = !opts.skipBackupRotate;
    if (shouldRotate) {
      try {
        const curBuf = await fsp.readFile(fpGz);
        const parsedCur = JSON.parse(zlib.gunzipSync(curBuf).toString('utf8'));
        if (!parsedCur || typeof parsedCur !== 'object' || Array.isArray(parsedCur)) shouldRotate = false;
      } catch {
        shouldRotate = false;
      }
    }
    if (shouldRotate) {
      try { await fsp.rename(bak2, bak3); } catch {}
      try { await fsp.rename(bak1, bak2); } catch {}
      try { await fsp.copyFile(fpGz, bak1); } catch {}
    }
    await fsp.rename(tmpFp, fpGz);
  } catch (err) {
    try { await fsp.unlink(tmpFp); } catch {}
    throw err;
  }
}

function _withUidLock(uid, fn) {
  const prev = _saveLocks.get(uid) || Promise.resolve();
  const next = prev.then(fn, fn);
  const cleanup = next.then(() => {}, () => {}).finally(() => {
    if (_saveLocks.get(uid) === cleanup) _saveLocks.delete(uid);
  });
  _saveLocks.set(uid, cleanup);
  return next;
}

const server = http.createServer(async (req, res) => {
 try {
  res.setHeader('Access-Control-Allow-Origin', ALLOWED_ORIGIN);
  res.setHeader('Vary', 'Origin');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Save-Secret');
  if (req.method === 'OPTIONS') { res.writeHead(204); res.end(); return; }

  let parsedUrl;
  try { parsedUrl = new URL(req.url, `http://127.0.0.1:${PORT}`); }
  catch { res.writeHead(400, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ ok: false, error: 'bad_url' })); return; }
  const pathname = parsedUrl.pathname;
  const ip = getClientIp(req);

  if (req.method === 'POST' && pathname === '/overload/api/telemetry') {
    if (!isAllowedOrigin(req)) {
      res.writeHead(403, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: false, error: 'forbidden_origin' }));
      return;
    }
    if (!checkRateLimit(ip, 'tel', 30)) {
      res.writeHead(429, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: false, error: 'rate_limited' }));
      return;
    }
    try {
      const body = await readBody(req, 64 * 1024);
      let data;
      try { data = JSON.parse(body); } catch { res.writeHead(400, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ ok: false, error: 'invalid_json' })); return; }
      if (!data || typeof data !== 'object' || Array.isArray(data)) { res.writeHead(400, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ ok: false, error: 'invalid_payload' })); return; }
      const rawItems = data.event === 'batch' && Array.isArray(data.items) ? data.items.slice(0, 25) : [data];
      const validItems = rawItems.map(sanitizeEvent).filter(Boolean);
      if (!validItems.length) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: false, error: 'invalid_event' }));
        return;
      }
      const written = appendEvents(validItems);
      if (!written) {
        res.writeHead(507, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: false, error: 'daily_quota_exceeded' }));
        return;
      }
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: true, count: validItems.length }));
    } catch (e) {
      const isLarge = e && e.message === 'payload_too_large';
      res.writeHead(isLarge ? 413 : 400, { 'Content-Type': 'application/json', ...(isLarge ? { Connection: 'close' } : {}) });
      res.end(JSON.stringify({ ok: false, error: isLarge ? 'payload_too_large' : 'bad_request' }));
      if (isLarge) res.on('finish', () => { try { req.destroy(); } catch {} });
    }
    return;
  }

  if (req.method === 'POST' && pathname === '/overload/api/feedback') {
    if (!isAllowedOrigin(req)) {
      res.writeHead(403, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: false, error: 'forbidden_origin' }));
      return;
    }
    if (!checkRateLimit(ip, 'feedback', 5)) {
      res.writeHead(429, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: false, error: 'rate_limited' }));
      return;
    }
    try {
      const body = await readBody(req, 16 * 1024);
      let data;
      try { data = JSON.parse(body); } catch { res.writeHead(400, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ ok: false, error: 'invalid_json' })); return; }
      if (!data || typeof data !== 'object' || Array.isArray(data)) { res.writeHead(400, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ ok: false, error: 'invalid_payload' })); return; }
      const kind = data.kind === 'auto_error' ? 'auto_error' : 'player_feedback';
      const category = sanitizeFeedbackText(data.category || '其他建议', 32) || '其他建议';
      const message = sanitizeFeedbackText(data.message != null ? data.message : data.text, 600);
      const detail = sanitizeFeedbackText(data.detail || '', 800);
      if (message.length < 2) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: false, error: 'empty_message' }));
        return;
      }
      const fp = sanitizeFeedbackText(data.fingerprint || `${kind}|${category}|${message.slice(0, 120)}`, 180);
      const now = Date.now();
      for (const [k, exp] of feedbackDedup.entries()) {
        if (exp <= now) feedbackDedup.delete(k);
      }
      const isDup = feedbackDedup.has(fp);
      if (!isDup) feedbackDedup.set(fp, now + FEEDBACK_DEDUP_TTL_MS);

      const ctxIn = (data.context && typeof data.context === 'object') ? data.context : {};
      const gameRaw = String(data.game || ctxIn.mode || '').toLowerCase();
      const urlRaw = String(ctxIn.url || '');
      const game = (gameRaw === 'survivor' || urlRaw.includes('/survivor') || detail.includes('[SURVIVOR_CTX]'))
        ? 'survivor'
        : 'chibi-dungeon';
      const fbId = 'fb_' + now.toString(36) + '_' + crypto.randomBytes(3).toString('hex');
      const record = {
        id: fbId,
        ts: new Date(now).toISOString(),
        game,
        kind,
        category,
        message,
        detail,
        recentErrors: Array.isArray(data.recentErrors) ? data.recentErrors.slice(0, 5).map(x => sanitizeFeedbackText(x, 260)) : [],
        context: {
          mode: game,
          url: sanitizeFeedbackText(urlRaw, 120),
          viewport: sanitizeFeedbackText(ctxIn.viewport || '', 32),
          dpr: sanitizeFeedbackText(ctxIn.dpr || '', 12),
          touch: Boolean(ctxIn.touch),
          stage: typeof ctxIn.stage === 'number' ? ctxIn.stage : null,
          wave: typeof ctxIn.wave === 'number' ? ctxIn.wave : null,
          level: typeof ctxIn.level === 'number' ? ctxIn.level : null,
          fps: typeof ctxIn.fps === 'number' ? ctxIn.fps : null,
          week: typeof ctxIn.week === 'number' ? ctxIn.week : null,
          region: sanitizeFeedbackText(ctxIn.region || '', 40),
          rosterLen: typeof ctxIn.rosterLen === 'number' ? ctxIn.rosterLen : null,
          screen: sanitizeFeedbackText(ctxIn.screen || '', 40)
        }
      };
      try {
        const dayFile = path.join(DATA_DIR, `feedback_${record.ts.slice(0, 10)}.jsonl`);
        fs.appendFileSync(dayFile, JSON.stringify(record) + '\n');
      } catch (e) {
        console.error('[feedback] file write failed:', e && e.message);
      }
      if (!isDup && GITHUB_FEEDBACK_TOKEN) {
        postGithubFeedbackIssue(record);
      }
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: true, id: fbId, game, saved: true, deduplicated: isDup, issueQueued: Boolean(!isDup && GITHUB_FEEDBACK_TOKEN) }));
    } catch (e) {
      const isLarge = e && e.message === 'payload_too_large';
      res.writeHead(isLarge ? 413 : 400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: false, error: isLarge ? 'payload_too_large' : 'bad_request' }));
    }
    return;
  }

  if (req.method === 'GET' && pathname === '/overload/api/feedback-queue') {
    if (!checkRateLimit(ip, 'feedback_queue', 30)) {
      res.writeHead(429, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: false, error: 'rate_limited' }));
      return;
    }
    const gameFilter = String(parsedUrl.searchParams.get('game') || 'all').toLowerCase();
    const statusFilter = String(parsedUrl.searchParams.get('status') || 'open').toLowerCase();
    const limit = Math.max(1, Math.min(100, Number(parsedUrl.searchParams.get('limit') || 30) || 30));
    let resolvedMap = {};
    try {
      const rp = path.join(DATA_DIR, 'feedback_resolved.json');
      if (fs.existsSync(rp)) resolvedMap = JSON.parse(fs.readFileSync(rp, 'utf8')) || {};
    } catch {}
    const items = [];
    try {
      const files = fs.readdirSync(DATA_DIR)
        .filter(f => /^feedback_\d{4}-\d{2}-\d{2}\.jsonl$/.test(f))
        .sort()
        .slice(-14)
        .reverse();
      for (const f of files) {
        const lines = fs.readFileSync(path.join(DATA_DIR, f), 'utf8').split('\n').filter(Boolean).reverse();
        for (const line of lines) {
          let r;
          try { r = JSON.parse(line); } catch { continue; }
          if (!r || !r.message) continue;
          const g = r.game || ((r.context && r.context.url && String(r.context.url).includes('/survivor')) || (r.detail && String(r.detail).includes('[SURVIVOR_CTX]')) ? 'survivor' : 'chibi-dungeon');
          if (gameFilter !== 'all' && g !== gameFilter) continue;
          const id = r.id || ('fb_' + crypto.createHash('sha1').update(`${r.ts}|${r.message}`).digest('hex').slice(0, 10));
          const isResolved = Boolean(resolvedMap[id]);
          const status = isResolved ? 'resolved' : 'open';
          if (statusFilter !== 'all' && status !== statusFilter) continue;
          const c = r.context || {};
          items.push({
            id,
            ts: r.ts || '',
            game: g,
            kind: r.kind || 'player_feedback',
            category: r.category || '其他建议',
            message: String(r.message).slice(0, 600),
            viewport: c.viewport || '',
            screen: c.screen || '',
            stage: c.stage ?? null,
            week: c.week ?? null,
            status
          });
          if (items.length >= limit) break;
        }
        if (items.length >= limit) break;
      }
    } catch (e) {
      console.error('[feedback-queue] read failed:', e && e.message);
    }
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify({ ok: true, game: gameFilter, status: statusFilter, count: items.length, items }));
    return;
  }

  if (req.method === 'POST' && pathname === '/overload/api/feedback-resolve') {
    if (!checkAdminAuth(req, parsedUrl)) {
      res.writeHead(401, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: false, error: 'unauthorized' }));
      return;
    }
    try {
      const body = await readBody(req, 4096);
      const data = JSON.parse(body);
      const id = sanitizeFeedbackText(data && data.id, 64);
      if (!id) { res.writeHead(400, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ ok: false, error: 'missing_id' })); return; }
      const rp = path.join(DATA_DIR, 'feedback_resolved.json');
      let resolvedMap = {};
      try { if (fs.existsSync(rp)) resolvedMap = JSON.parse(fs.readFileSync(rp, 'utf8')) || {}; } catch {}
      resolvedMap[id] = { resolvedAt: new Date().toISOString(), note: sanitizeFeedbackText(data.note || '', 200) };
      fs.writeFileSync(rp, JSON.stringify(resolvedMap, null, 2));
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: true, id, resolved: true }));
    } catch {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: false, error: 'bad_request' }));
    }
    return;
  }

  if (req.method === 'GET' && pathname === '/overload/api/release-status') {
    let status = {};
    let pullState = null;
    try {
      const sp = path.join(DATA_DIR, 'cloud_releases', 'status.json');
      if (fs.existsSync(sp)) status = JSON.parse(fs.readFileSync(sp, 'utf8')) || {};
    } catch {}
    try {
      const pp = path.join(DATA_DIR, 'cloud_releases', 'pull_state.json');
      if (fs.existsSync(pp)) pullState = JSON.parse(fs.readFileSync(pp, 'utf8')) || null;
    } catch {}
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify({ ok: true, mode: 'pull', releases: status, pull: pullState }));
    return;
  }

  if (req.method === 'POST' && pathname === '/overload/api/release-upload') {
    if (!RELEASE_TOKEN) {
      res.writeHead(503, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: false, error: 'release_upload_disabled' }));
      return;
    }
    const hdrTok = String(req.headers['x-release-token'] || '').trim();
    if (!safeEqual(hdrTok, RELEASE_TOKEN)) {
      res.writeHead(401, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: false, error: 'unauthorized' }));
      return;
    }
    const game = String(parsedUrl.searchParams.get('game') || '').toLowerCase();
    if (game !== 'survivor' && game !== 'chibi-dungeon') {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: false, error: 'invalid_game' }));
      return;
    }
    const rawName = path.basename(String(parsedUrl.searchParams.get('filename') || `${game}_${Date.now()}.zip`));
    const fname = rawName.replace(/[^a-zA-Z0-9._\-]/g, '_');
    if (!fname.toLowerCase().endsWith('.zip')) {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: false, error: 'zip_required' }));
      return;
    }
    const inboxDir = path.join(DATA_DIR, 'release_inbox', game);
    fs.mkdirSync(inboxDir, { recursive: true });
    const destPath = path.join(inboxDir, fname);
    const MAX_ZIP_BYTES = 38 * 1024 * 1024;
    let total = 0;
    let aborted = false;
    const chunks = [];
    try {
      await new Promise((resolve, reject) => {
        req.on('data', (chunk) => {
          total += chunk.length;
          if (total > MAX_ZIP_BYTES) {
            aborted = true;
            reject(new Error('payload_too_large'));
            req.destroy();
            return;
          }
          chunks.push(chunk);
        });
        req.on('end', resolve);
        req.on('error', reject);
      });
      if (aborted || total < 22) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: false, error: 'empty_or_invalid_zip' }));
        return;
      }
      const buf = Buffer.concat(chunks);
      if (buf[0] !== 0x50 || buf[1] !== 0x4b) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: false, error: 'bad_zip_magic' }));
        return;
      }
      fs.writeFileSync(destPath, buf);
      const worker = path.join(__dirname, 'tools', 'cloud_release_worker.py');
      const stagingDir = path.resolve(__dirname, '..', 'overload-staging');
      const pyBin = fs.existsSync('/usr/bin/python3.11') ? '/usr/bin/python3.11' : 'python3';
      const result = await new Promise((resolve) => {
        execFile(
          pyBin,
          ['-X', 'utf8', worker, '--game', game, '--zip', destPath, '--site-dir', __dirname, '--staging-dir', stagingDir, '--data-dir', DATA_DIR],
          { timeout: 180000, maxBuffer: 4 * 1024 * 1024 },
          (err, stdout, stderr) => {
            let parsed = null;
            try { parsed = JSON.parse(String(stdout || '').trim().split('\n').pop() || '{}'); } catch {}
            if (err) {
              resolve({ code: 422, body: parsed || { ok: false, deployed: false, error: String(stderr || err.message).slice(-500) } });
            } else {
              resolve({ code: 200, body: parsed || { ok: true, deployed: true } });
            }
          }
        );
      });
      res.writeHead(result.code, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify(result.body));
    } catch (e) {
      const isLarge = e && e.message === 'payload_too_large';
      if (!res.headersSent) {
        res.writeHead(isLarge ? 413 : 400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: false, error: isLarge ? 'payload_too_large' : String(e && e.message || 'upload_failed') }));
      }
    }
    return;
  }

  if (req.method === 'GET' && pathname === '/overload/api/balance-board') {
    if (!checkRateLimit(ip, 'stats', 30)) {
      res.writeHead(429, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: false, error: 'rate_limited' }));
      return;
    }
    if (!checkAdminAuth(req, parsedUrl)) {
      res.writeHead(401, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: false, error: 'unauthorized' }));
      return;
    }
    try {
      const buf = await computeStatsBuf();
      const html = renderBalanceBoardHtml(JSON.parse(buf.toString('utf8')));
      const outBuf = Buffer.from(html, 'utf8');
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Content-Length': outBuf.length });
      res.end(outBuf);
    } catch {
      res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('balance_board_failed');
    }
    return;
  }

  if (req.method === 'GET' && pathname === '/overload/api/stats') {
    if (!checkRateLimit(ip, 'stats', 30)) {
      res.writeHead(429, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: false, error: 'rate_limited' }));
      return;
    }
    if (!checkAdminAuth(req, parsedUrl)) {
      res.writeHead(401, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: false, error: 'unauthorized' }));
      return;
    }
    try {
      const buf = await computeStatsBuf();
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Content-Length': buf.length });
      res.end(buf);
    } catch {
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: false, error: 'stats_failed' }));
    }
    return;
  }

  if (pathname === '/overload/api/save' || pathname.startsWith('/overload/api/save/')) {
    if (!ENABLE_CLOUD_SAVE) {
      res.writeHead(403, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: false, error: 'cloud_save_disabled' }));
      return;
    }
    if (!isAllowedOrigin(req)) {
      res.writeHead(403, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: false, error: 'forbidden_origin' }));
      return;
    }

    // 1. 生成 6 位一次性跨设备配对码（10 分钟有效）
    if (req.method === 'POST' && pathname === '/overload/api/save/pair-create') {
      if (!isJsonContentType(req)) { res.writeHead(415, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ ok: false, error: 'unsupported_media_type' })); return; }
      if (!checkRateLimit(ip, 'pair_create', 10)) {
        res.writeHead(429, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: false, error: 'rate_limited' }));
        return;
      }
      try {
        const body = await readBody(req, 16 * 1024);
        let data;
        try { data = JSON.parse(body); } catch { res.writeHead(400, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ ok: false, error: 'invalid_json' })); return; }
        if (!data || typeof data !== 'object' || Array.isArray(data)) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ ok: false, error: 'invalid_payload' }));
          return;
        }
        const uid = sanitizeIdToken(data.uid, 48);
        const secret = String(req.headers['x-save-secret'] || data.saveSecret || '').trim();
        if (!uid || uid === 'pair-create' || uid === 'pair-claim' || secret.length < 16 || secret.length > 256) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ ok: false, error: 'invalid_uid_or_secret' }));
          return;
        }
        const existing = await _withUidLock(uid, () => _readSavedRecord(uid));
        if (existing && existing.corrupted) {
          res.writeHead(500, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ ok: false, error: 'corrupted_save' }));
          return;
        }
        if (!existing || !existing.record || typeof existing.record !== 'object') {
          res.writeHead(404, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ ok: false, error: 'save_not_found_upload_first' }));
          return;
        }
        const _secHash = crypto.createHash('sha256').update(secret).digest('hex');
        const _okSec = existing.record.saveSecretHash ? safeEqual(existing.record.saveSecretHash, _secHash) : safeEqual(existing.record.saveSecret, secret);
        if (!_okSec) {
          res.writeHead(403, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ ok: false, error: 'secret_mismatch' }));
          return;
        }
        const now = Date.now();
        if (_pairCodes.size >= MAX_PAIR_CODES) {
          for (const [k, v] of _pairCodes) { if (v.expiresAt <= now) _pairCodes.delete(k); }
          if (_pairCodes.size >= MAX_PAIR_CODES) {
            const firstKey = _pairCodes.keys().next().value;
            if (firstKey !== undefined) _pairCodes.delete(firstKey);
          }
        }
        let code = '';
        for (let tries = 0; tries < 20; tries++) {
          const cand = String(crypto.randomInt(100000, 1000000));
          if (!_pairCodes.has(cand)) { code = cand; break; }
        }
        if (!code) { res.writeHead(503, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ ok: false, error: 'code_pool_busy' })); return; }
        const expiresAt = now + PAIR_TTL_MS;
        _pairCodes.set(code, { uid, saveSecret: secret, expiresAt });
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: true, code, expiresAt, ttlSec: Math.round(PAIR_TTL_MS / 1000) }));
      } catch (err) {
        if (!res.headersSent) {
          const isTooBig = err && (err.message === 'payload_too_large' || err.message === 'body_too_large' || err.code === 'PAYLOAD_TOO_LARGE');
          const isCorrupt = err && err.code === 'CORRUPTED_SAVE';
          const stCode = isTooBig ? 413 : (isCorrupt ? 500 : 400);
          res.writeHead(stCode, isTooBig ? { 'Content-Type': 'application/json', 'Connection': 'close' } : { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ ok: false, error: isTooBig ? 'payload_too_large' : (isCorrupt ? 'corrupted_save' : 'bad_request') }));
          if (isTooBig) res.on('finish', () => { try { req.destroy(); } catch {} });
        }
      }
      return;
    }

    // 2. 新设备输入 6 位配对码领取云存档与凭证（一次性作废，严格限速防爆破）
    if (req.method === 'POST' && pathname === '/overload/api/save/pair-claim') {
      if (!isJsonContentType(req)) { res.writeHead(415, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ ok: false, error: 'unsupported_media_type' })); return; }
      if (!checkRateLimit(ip, 'pair_claim', 6)) {
        res.writeHead(429, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: false, error: 'rate_limited' }));
        return;
      }
      try {
        const body = await readBody(req, 4 * 1024);
        let data;
        try { data = JSON.parse(body); } catch { res.writeHead(400, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ ok: false, error: 'invalid_json' })); return; }
        if (!data || typeof data !== 'object' || Array.isArray(data)) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ ok: false, error: 'invalid_payload' }));
          return;
        }
        const code = String(data.code || '').replace(/[^0-9]/g, '').slice(0, 6);
        const entry = _pairCodes.get(code);
        if (!code || code.length !== 6 || !entry || entry.claiming || entry.expiresAt <= Date.now()) {
          if (entry && entry.expiresAt <= Date.now()) _pairCodes.delete(code);
          res.writeHead(404, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ ok: false, error: 'invalid_or_expired_code' }));
          return;
        }
        entry.claiming = true;
        try {
          const existing = await _withUidLock(entry.uid, () => _readSavedRecord(entry.uid));
          if (existing && existing.corrupted) {
            res.writeHead(500, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ ok: false, error: 'corrupted_save' }));
            return;
          }
          if (!existing || !existing.record || typeof existing.record !== 'object') {
            _pairCodes.delete(code);
            res.writeHead(404, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ ok: false, error: 'not_found' }));
            return;
          }
          const saved = existing.record;
          const rev = Number(saved.rev || 1);
          const payload = JSON.stringify({
            ok: true,
            uid: saved.uid,
            saveSecret: entry.saveSecret,
            rev,
            updatedAt: saved.updatedAt,
            summary: _buildSaveSummary(saved.bundle || {}, rev, saved.updatedAt),
            bundle: saved.bundle
          });
          _pairCodes.delete(code); // 完整构建响应后再一次性消耗配对码
          res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(payload);
        } finally {
          if (_pairCodes.get(code) === entry) entry.claiming = false;
        }
      } catch (err) {
        if (!res.headersSent) {
          const isTooBig = err && (err.message === 'payload_too_large' || err.message === 'body_too_large' || err.code === 'PAYLOAD_TOO_LARGE');
          const isCorrupt = err && err.code === 'CORRUPTED_SAVE';
          const stCode = isTooBig ? 413 : (isCorrupt ? 500 : 400);
          res.writeHead(stCode, isTooBig ? { 'Content-Type': 'application/json', 'Connection': 'close' } : { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ ok: false, error: isTooBig ? 'payload_too_large' : (isCorrupt ? 'corrupted_save' : 'bad_request') }));
          if (isTooBig) res.on('finish', () => { try { req.destroy(); } catch {} });
        }
      }
      return;
    }

    if (!checkRateLimit(ip, 'save', 20)) {
      res.writeHead(429, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: false, error: 'rate_limited' }));
      return;
    }

    // 3. 上传云存档（Gzip 原子落盘 + 3 份环形备份 + rev 乐观锁防多端互盖）
    if (req.method === 'POST' && pathname === '/overload/api/save') {
      if (!isJsonContentType(req)) { res.writeHead(415, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ ok: false, error: 'unsupported_media_type' })); return; }
      try {
        const body = await readBody(req, 768 * 1024);
        let data;
        try { data = JSON.parse(body); } catch { res.writeHead(400, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ ok: false, error: 'invalid_json' })); return; }
        if (!data || typeof data !== 'object' || Array.isArray(data)) { res.writeHead(400, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ ok: false, error: 'invalid_payload' })); return; }
        const uid = sanitizeIdToken(data.uid, 48);
        const secret = String(req.headers['x-save-secret'] || data.saveSecret || '').trim();
        if (!uid || uid === 'pair-create' || uid === 'pair-claim' || secret.length < 16 || secret.length > 256) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ ok: false, error: 'invalid_uid_or_secret' }));
          return;
        }
        if (!data.bundle || typeof data.bundle !== 'object' || Array.isArray(data.bundle) || !data.bundle.schema) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ ok: false, error: 'invalid_bundle' }));
          return;
        }
        const baseRev = (data.baseRev !== undefined && data.baseRev !== null) ? Number(data.baseRev) : null;
        const force = !!data.force;
        await _withUidLock(uid, async () => {
          const existing = await _readSavedRecord(uid);
          if (existing && existing.corrupted) {
            res.writeHead(500, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ ok: false, error: 'corrupted_save' }));
            return;
          }
          const _exExists = !!(existing && existing.record);
          if (!_exExists && _saveFileCount >= 5000) { res.writeHead(507, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ ok: false, error: 'save_quota_exceeded' })); return; }
          let prevRev = 0;
          if (_exExists) {
            const prev = existing.record;
            const _secHash = crypto.createHash('sha256').update(secret).digest('hex');
            const _okSec = prev.saveSecretHash ? safeEqual(prev.saveSecretHash, _secHash) : safeEqual(prev.saveSecret, secret);
            if (!_okSec) {
              res.writeHead(403, { 'Content-Type': 'application/json' });
              res.end(JSON.stringify({ ok: false, error: 'secret_mismatch' }));
              return;
            }
            prevRev = Number(prev.rev || 1);
            if (!force && (baseRev === null || !Number.isFinite(baseRev) || prevRev > baseRev)) {
              res.writeHead(409, { 'Content-Type': 'application/json; charset=utf-8' });
              res.end(JSON.stringify({
                ok: false,
                error: 'rev_conflict',
                cloudRev: prevRev,
                updatedAt: prev.updatedAt,
                cloudSummary: _buildSaveSummary(prev.bundle, prevRev, prev.updatedAt)
              }));
              return;
            }
          }
          const nextRev = prevRev + 1;
          const nowTs = Date.now();
          const _saveSecretHash = crypto.createHash('sha256').update(secret).digest('hex');
          await _writeSavedRecordAtomic(uid, {
            uid,
            saveSecretHash: _saveSecretHash,
            rev: nextRev,
            updatedAt: nowTs,
            bundle: data.bundle
          }, { skipBackupRotate: !!(existing && existing.recoveredFromBackup) });
          if (!_exExists) _saveFileCount++;
          res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({
            ok: true,
            uid,
            rev: nextRev,
            updatedAt: nowTs,
            summary: _buildSaveSummary(data.bundle, nextRev, nowTs)
          }));
        });
      } catch (e) {
        const isLarge = e && e.message === 'payload_too_large';
        const isIo = e && (e.code === 'ENOSPC' || e.code === 'EACCES' || e.code === 'EMFILE' || e.code === 'EIO' || e.code === 'EROFS');
        if (!res.headersSent) {
          res.writeHead(isLarge ? 413 : (isIo ? 500 : 400), { 'Content-Type': 'application/json', ...(isLarge ? { Connection: 'close' } : {}) });
          res.end(JSON.stringify({ ok: false, error: isLarge ? 'payload_too_large' : (isIo ? 'save_write_failed' : 'bad_request') }));
        }
        if (isLarge) res.on('finish', () => { try { req.destroy(); } catch {} });
      }
      return;
    }

    // 4. 拉取云存档
    if (req.method === 'GET' && pathname.startsWith('/overload/api/save/') && pathname !== '/overload/api/save/pair-create' && pathname !== '/overload/api/save/pair-claim') {
      const uid = sanitizeIdToken(pathname.slice('/overload/api/save/'.length), 48);
      const secret = String(req.headers['x-save-secret'] || '').trim();
      if (!uid || secret.length < 16 || secret.length > 256) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: false, error: 'invalid_uid_or_secret' }));
        return;
      }
      const existing = await _withUidLock(uid, () => _readSavedRecord(uid));
      if (!uid || !existing) {
        res.writeHead(404, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: false, error: 'not_found' }));
        return;
      }
      if (existing.corrupted) {
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: false, error: 'corrupted_save' }));
        return;
      }
      try {
        const saved = existing.record;
        const _secHash = crypto.createHash('sha256').update(secret).digest('hex');
        const _okSec = saved.saveSecretHash ? safeEqual(saved.saveSecretHash, _secHash) : safeEqual(saved.saveSecret, secret);
        if (!_okSec) {
          res.writeHead(403, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ ok: false, error: 'secret_mismatch' }));
          return;
        }
        const rev = Number(saved.rev || 1);
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({
          ok: true,
          uid: saved.uid,
          rev,
          updatedAt: saved.updatedAt,
          summary: _buildSaveSummary(saved.bundle, rev, saved.updatedAt),
          bundle: saved.bundle
        }));
      } catch {
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: false, error: 'corrupted_save' }));
      }
      return;
    }
  }

  const knownMethodAllow = {
    '/overload/api/telemetry': 'POST, OPTIONS',
    '/overload/api/feedback': 'POST, OPTIONS',
    '/overload/api/feedback-queue': 'GET, OPTIONS',
    '/overload/api/feedback-resolve': 'POST, OPTIONS',
    '/overload/api/release-upload': 'POST, OPTIONS',
    '/overload/api/release-status': 'GET, OPTIONS',
    '/overload/api/stats': 'GET, OPTIONS',
    '/overload/api/balance-board': 'GET, OPTIONS',
    '/overload/api/save': 'POST, OPTIONS',
    '/overload/api/save/pair-create': 'POST, OPTIONS',
    '/overload/api/save/pair-claim': 'POST, OPTIONS'
  };
  const allowHdr = knownMethodAllow[pathname] || (pathname.startsWith('/overload/api/save/') ? 'GET, OPTIONS' : null);
  if (allowHdr) {
    res.writeHead(405, { 'Content-Type': 'application/json', 'Allow': allowHdr });
    res.end(JSON.stringify({ ok: false, error: 'method_not_allowed' }));
    return;
  }
  res.writeHead(404); res.end('Not Found');
 } catch (err) {
  if (!res.headersSent) {
    res.writeHead(500, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: false, error: 'internal_error' }));
  }
 }
});

server.headersTimeout = 15000;
server.requestTimeout = 30000;
const HOST = process.env.HOST || '127.0.0.1';
server.listen(PORT, HOST, () => {
  console.log(`Overload telemetry server listening on http://${HOST}:${PORT} (origin=${ALLOWED_ORIGIN}, adminToken=${ADMIN_TOKEN ? 'ON' : 'OFF'}, cloudSave=${ENABLE_CLOUD_SAVE ? 'ON' : 'OFF'})`);
});

let _shuttingDown = false;
function _gracefulShutdown() {
  if (_shuttingDown) return;
  _shuttingDown = true;
  const serverClosed = new Promise(resolve => {
    try { server.close(() => resolve()); } catch { resolve(); }
  });
  const drain = (async () => {
    await serverClosed;
    for (let i = 0; i < 16; i++) {
      const pending = [_appendChain, ..._saveLocks.values()];
      await Promise.allSettled(pending);
      if (_saveLocks.size === 0) break;
    }
  })();
  Promise.race([
    drain,
    new Promise(resolve => setTimeout(resolve, 5000))
  ]).finally(() => process.exit(0));
}
process.on('SIGTERM', _gracefulShutdown);
process.on('SIGINT', _gracefulShutdown);

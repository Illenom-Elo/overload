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
const fs = require('fs');
const fsp = fs.promises;
const readline = require('readline');
const path = require('path');
const crypto = require('crypto');
const zlib = require('zlib');

const PORT = Number(process.env.PORT || 3880);
const DATA_DIR = process.env.DATA_DIR || path.resolve(__dirname, 'overload_data');
const SAVES_DIR = path.join(DATA_DIR, 'saves');
const ALLOWED_ORIGIN = (process.env.ALLOWED_ORIGIN || 'https://dshwake.ltd').replace(/\/+$/, '');
const ADMIN_TOKEN = (process.env.ADMIN_TOKEN || '').trim();
const ENABLE_CLOUD_SAVE = String(process.env.ENABLE_CLOUD_SAVE ?? 'true').toLowerCase() !== 'false';
const MAX_DAILY_BYTES = Number(process.env.MAX_DAILY_BYTES || 50 * 1024 * 1024); // 50MB/天防刷盘
const ALLOWED_EVENTS = new Set(['session_start', 'run_start', 'stage_clear', 'run_end', 'run_heartbeat', 'client_error']);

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
try { _saveFileCount = fs.readdirSync(SAVES_DIR).filter(f => f.endsWith('.json')).length; } catch { _saveFileCount = 0; }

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
  _dailyBytesMap.set(fp, curBytes + addBytes);
  _appendChain = _appendChain.then(() => fsp.appendFile(fp, lines, 'utf8')).catch(() => {});
  return true;
}

function sanitizeEvent(it) {
  if (!it || typeof it !== 'object' || Array.isArray(it)) return null;
  if (!ALLOWED_EVENTS.has(it.event)) return null;
  const uid = String(it.uid || '').replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 48);
  if (!uid) return null;
  const out = { event: it.event, uid };
  if (it.runId != null) out.runId = String(it.runId).replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 64);
  if (it.diff != null) out.diff = String(it.diff).replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 24);
  if (it.startWeapon != null) out.startWeapon = String(it.startWeapon).replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 40);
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
  if (it.avgFps != null && Number.isFinite(Number(it.avgFps))) out.avgFps = Math.max(0, Math.min(240, Math.round(Number(it.avgFps))));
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
  if (Array.isArray(it.relics)) out.relics = it.relics.slice(0, 40).map(r => _pickStr(r, 32)).filter(Boolean);
  if (Array.isArray(it.passives)) out.passives = it.passives.slice(0, 28).map(p => _pickStr(p, 32)).filter(Boolean);
  else if (it.passives && typeof it.passives === 'object') out.passives = Object.keys(it.passives).slice(0, 28).map(p => _pickStr(p, 32)).filter(Boolean);
  if (Array.isArray(it.bannedWeapons)) out.bannedWeapons = it.bannedWeapons.slice(0, 24).map(w => _pickStr(w, 32)).filter(Boolean);
  if (Array.isArray(it.bannedPassives)) out.bannedPassives = it.bannedPassives.slice(0, 48).map(p => _pickStr(p, 32)).filter(Boolean);
  if (Array.isArray(it.bannedRelics)) out.bannedRelics = it.bannedRelics.slice(0, 36).map(r => _pickStr(r, 32)).filter(Boolean);
  if (it.waveTrait != null) out.waveTrait = String(it.waveTrait).slice(0, 40);
  if (it.metaTotalLv != null && Number.isFinite(Number(it.metaTotalLv))) out.metaTotalLv = Math.max(0, Math.min(5000, Math.round(Number(it.metaTotalLv))));
  if (it.sets && typeof it.sets === 'object' && !Array.isArray(it.sets)) {
    const cleanSets = {};
    for (const [sk, sv] of Object.entries(it.sets).slice(0, 12)) {
      const k = String(sk).replace(/[^a-zA-Z0-9_]/g, '').slice(0, 32);
      if (k && Number(sv) >= 2) cleanSets[k] = Math.min(12, Math.round(Number(sv)));
    }
    if (Object.keys(cleanSets).length) out.sets = cleanSets;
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

async function computeStatsAsync() {
  const dirFiles = await fsp.readdir(DATA_DIR).catch(() => []);
  const files = dirFiles.filter(f => f.startsWith('telemetry_') && f.endsWith('.jsonl')).sort().slice(-14);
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
  const banCounts = { weapons: {}, passives: {}, relics: {}, runs: 0 };
  const byVer = {};
  const fpsDist = { desktop: { lt30: 0, mid: 0, ok: 0 }, mobile: { lt30: 0, mid: 0, ok: 0 } };
  const userFirstDay = {};
  const errors = [];

  for (const f of files) {
    const day = f.replace('telemetry_', '').replace('.jsonl', '');
    daily[day] ||= { dau: new Set(), sessions: 0, runs: 0 };
    const fp = path.join(DATA_DIR, f);
    const rl = readline.createInterface({ input: fs.createReadStream(fp, { encoding: 'utf8' }), crlfDelay: Infinity });
    for await (const rawLine of rl) {
      const line = rawLine.trim();
      if (!line) continue;
      try {
        const ev = JSON.parse(line);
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
        if (ev.avgFps > 0) { const fb = fpsDist[dev] || fpsDist.desktop; if (ev.avgFps < 30) fb.lt30++; else if (ev.avgFps < 45) fb.mid++; else fb.ok++; }
        const rid = ev.runId && ev.runId !== 'none' ? ev.runId : `${ev.uid || 'anon'}_${ev.serverTs || 0}`;
        if (ev.event === 'session_start') {
          daily[day].sessions++;
          if (ev.uid) sessionPlayers.add(ev.uid);
        } else if (ev.event === 'run_start') {
          runs.total++; daily[day].runs++; byDevice[dev].runs++;
          const dk = ev.diff || 'unknown';
          runs.byDiff[dk] = (runs.byDiff[dk] || 0) + 1;
          runTracker[rid] ||= { weapon: ev.startWeapon || 'unknown', maxStage: 1, scored: false, dev };
          if (ev.startWeapon) runTracker[rid].weapon = ev.startWeapon;
        } else if (ev.event === 'stage_clear') {
          const st = Number(ev.stage || 1);
          const k = `${ev.diff || 'n1'}_S${st}`;
          stageTTK[k] ||= { cnt: 0, ttkCnt: 0, secCnt: 0, sumTTK: 0, sumSec: 0 };
          stageTTK[k].cnt++;
          if (ev.bossTTK > 0) { stageTTK[k].sumTTK += Number(ev.bossTTK); stageTTK[k].ttkCnt++; }
          if (ev.stageSec > 0 && ev.stageSec <= 3600) { stageTTK[k].sumSec += Number(ev.stageSec); stageTTK[k].secCnt++; }
          if (ev.bossTTK > 0 && ev.bossTTK <= 600) { (stageTTK[k].ttks ||= []).push(Number(ev.bossTTK)); }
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
          if (Array.isArray(ev.relics)) for (const r of ev.relics) { relicPick[r] ||= { cnt: 0, sumSt: 0 }; relicPick[r].cnt++; relicPick[r].sumSt += st; }
          if (Array.isArray(ev.fused)) for (const fid of ev.fused) { fusedPick[fid] ||= { cnt: 0, sumSt: 0 }; fusedPick[fid].cnt++; fusedPick[fid].sumSt += st; }
        } else if (ev.event === 'client_error') {
          byDevice[dev].errors++;
          const ek = `${ev.src || 'unknown'}|${(ev.msg || '').slice(0, 80)}`;
          errAgg[ek] ||= { src: ev.src || 'unknown', msg: (ev.msg || '').slice(0, 120), cnt: 0, uvs: new Set(), lastTs: 0 };
          errAgg[ek].cnt++; if (ev.uid) errAgg[ek].uvs.add(ev.uid); errAgg[ek].lastTs = Math.max(errAgg[ek].lastTs, ev.serverTs || 0);
          errors.push({ ts: ev.serverTs, stage: ev.stage, mode: ev.mode, dev, ver: ev.ver || '', msg: ev.msg, src: ev.src });
          if (errors.length > 20) errors.shift();
        }
      } catch {}
    }
  }
  const funnelMilestones = [1, 5, 10, 20, 30, 50, 80, 100, 150, 200, 300, 500, 600];
  const stageFunnel = {};
  const stageFunnelByDiff = {};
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

  const avgTTK = {};
  for (const [k, v] of Object.entries(stageTTK)) {
    const arr = (v.ttks || []).slice().sort((a, b) => a - b);
    const p50 = arr.length ? Number(arr[Math.floor(arr.length * 0.5)].toFixed(1)) : 0;
    const p90 = arr.length ? Number(arr[Math.min(arr.length - 1, Math.floor(arr.length * 0.9))].toFixed(1)) : 0;
    avgTTK[k] = { clears: v.cnt, avgBossTTK: v.ttkCnt ? Number((v.sumTTK / v.ttkCnt).toFixed(1)) : 0, p50BossTTK: p50, p90BossTTK: p90, avgStageSec: v.secCnt ? Number((v.sumSec / v.secCnt).toFixed(1)) : 0 };
  }
  const weaponPerf = {};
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
    banRate: {
      sampledRuns: banCounts.runs,
      topBannedWeapons: Object.entries(banCounts.weapons).sort((a, b) => b[1] - a[1]).slice(0, 12),
      topBannedPassives: Object.entries(banCounts.passives).sort((a, b) => b[1] - a[1]).slice(0, 12),
      topBannedRelics: Object.entries(banCounts.relics).sort((a, b) => b[1] - a[1]).slice(0, 12)
    },
    retention: (() => {
      const days = Object.keys(daily).sort();
      const addDay = (d, n) => { const dt = new Date(d + 'T00:00:00Z'); dt.setUTCDate(dt.getUTCDate() + n); return dt.toISOString().slice(0, 10); };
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
    topErrors,
    recentErrors: errors.slice(-20)
  };
  return resObj;
}

function readBody(req, maxBytes) {
  return new Promise((resolve, reject) => {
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
  const fpGz = path.join(SAVES_DIR, `${uid}.json.gz`);
  const fpJson = path.join(SAVES_DIR, `${uid}.json`);
  try {
    const buf = await fsp.readFile(fpGz);
    return { record: JSON.parse(zlib.gunzipSync(buf).toString('utf8')), fp: fpGz, isGz: true };
  } catch {}
  try {
    const raw = await fsp.readFile(fpJson, 'utf8');
    return { record: JSON.parse(raw), fp: fpJson, isGz: false };
  } catch {}
  return null;
}

async function _writeSavedRecordAtomic(uid, obj) {
  const fpGz = path.join(SAVES_DIR, `${uid}.json.gz`);
  const bak1 = path.join(SAVES_DIR, `${uid}.bak1.json.gz`);
  const bak2 = path.join(SAVES_DIR, `${uid}.bak2.json.gz`);
  const bak3 = path.join(SAVES_DIR, `${uid}.bak3.json.gz`);
  // 轮转 3 份环形备份
  try { await fsp.rename(bak2, bak3); } catch {}
  try { await fsp.rename(bak1, bak2); } catch {}
  try { await fsp.copyFile(fpGz, bak1); } catch {}
  const tmpFp = `${fpGz}.${process.pid}.${Date.now()}.${crypto.randomBytes(6).toString('hex')}.tmp`;
  const gzBuf = zlib.gzipSync(Buffer.from(JSON.stringify(obj), 'utf8'), { level: 6 });
  try {
    await fsp.writeFile(tmpFp, gzBuf);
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
      if (!checkRateLimit(ip, 'pair_create', 10)) {
        res.writeHead(429, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: false, error: 'rate_limited' }));
        return;
      }
      try {
        const body = await readBody(req, 16 * 1024);
        let data;
        try { data = JSON.parse(body); } catch { res.writeHead(400, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ ok: false, error: 'invalid_json' })); return; }
        const uid = String(data.uid || '').replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 48);
        const secret = String(req.headers['x-save-secret'] || data.saveSecret || '').trim();
        if (!uid || secret.length < 16) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ ok: false, error: 'invalid_uid_or_secret' }));
          return;
        }
        const existing = await _readSavedRecord(uid);
        if (!existing) {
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
      } catch {
        if (!res.headersSent) { res.writeHead(400, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ ok: false, error: 'bad_request' })); }
      }
      return;
    }

    // 2. 新设备输入 6 位配对码领取云存档与凭证（一次性作废，严格限速防爆破）
    if (req.method === 'POST' && pathname === '/overload/api/save/pair-claim') {
      if (!checkRateLimit(ip, 'pair_claim', 6)) {
        res.writeHead(429, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: false, error: 'rate_limited' }));
        return;
      }
      try {
        const body = await readBody(req, 4 * 1024);
        let data;
        try { data = JSON.parse(body); } catch { res.writeHead(400, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ ok: false, error: 'invalid_json' })); return; }
        const code = String(data.code || '').replace(/[^0-9]/g, '').slice(0, 6);
        const entry = _pairCodes.get(code);
        if (!code || code.length !== 6 || !entry || entry.expiresAt <= Date.now()) {
          if (entry && entry.expiresAt <= Date.now()) _pairCodes.delete(code);
          res.writeHead(404, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ ok: false, error: 'invalid_or_expired_code' }));
          return;
        }
        _pairCodes.delete(code); // 一次性消耗
        const existing = await _readSavedRecord(entry.uid);
        if (!existing) {
          res.writeHead(404, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ ok: false, error: 'not_found' }));
          return;
        }
        const saved = existing.record;
        const rev = Number(saved.rev || 1);
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({
          ok: true,
          uid: saved.uid,
          saveSecret: entry.saveSecret,
          rev,
          updatedAt: saved.updatedAt,
          summary: _buildSaveSummary(saved.bundle, rev, saved.updatedAt),
          bundle: saved.bundle
        }));
      } catch {
        if (!res.headersSent) { res.writeHead(400, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ ok: false, error: 'bad_request' })); }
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
      try {
        const body = await readBody(req, 768 * 1024);
        let data;
        try { data = JSON.parse(body); } catch { res.writeHead(400, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ ok: false, error: 'invalid_json' })); return; }
        if (!data || typeof data !== 'object' || Array.isArray(data)) { res.writeHead(400, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ ok: false, error: 'invalid_payload' })); return; }
        const uid = String(data.uid || '').replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 48);
        const secret = String(req.headers['x-save-secret'] || data.saveSecret || '').trim();
        if (!uid || secret.length < 16) {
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
          const _exExists = !!existing;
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
            if (!force && baseRev !== null && Number.isFinite(baseRev) && prevRev > baseRev) {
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
          });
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
        if (!res.headersSent) {
          res.writeHead(isLarge ? 413 : 400, { 'Content-Type': 'application/json', ...(isLarge ? { Connection: 'close' } : {}) });
          res.end(JSON.stringify({ ok: false, error: isLarge ? 'payload_too_large' : 'bad_request' }));
        }
        if (isLarge) res.on('finish', () => { try { req.destroy(); } catch {} });
      }
      return;
    }

    // 4. 拉取云存档
    if (req.method === 'GET' && pathname.startsWith('/overload/api/save/')) {
      const uid = pathname.slice('/overload/api/save/'.length).replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 48);
      const secret = String(req.headers['x-save-secret'] || '').trim();
      const existing = uid ? await _readSavedRecord(uid) : null;
      if (!uid || !existing) {
        res.writeHead(404, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: false, error: 'not_found' }));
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
server.listen(PORT, '127.0.0.1', () => {
  console.log(`Overload telemetry server listening on http://127.0.0.1:${PORT} (origin=${ALLOWED_ORIGIN}, adminToken=${ADMIN_TOKEN ? 'ON' : 'OFF'}, cloudSave=${ENABLE_CLOUD_SAVE ? 'ON' : 'OFF'})`);
});
#!/usr/bin/env node
/**
 * P0/P1 Darkest Dungeon Boutique Gate (Static + VM, Portable — zero hardcoded paths).
 * Enforces:
 *   Gate 1 (icon_zero_emoji):
 *     - dd_skill_icons.js exists and exports DDSkillIcons.renderSkillIcon / renderActionIcon / renderStanceIcon.
 *     - All 12 heroes x 5 skills = 60 skills resolve to unique custom <svg> markup via DDSkillIcons.renderSkillIcon(sk.id) with 0 raw Unicode Emoji.
 *     - Basic combat action buttons (#btnHudMoveFwd, #btnHudMoveBack, #btnHudPass, #btnHudFlee) & stance pills wire DDSkillIcons with 0 raw Unicode Emoji.
 *   Gate 2 (skills_60_naming_and_bilingual):
 *     - Zero legacy 5-char filler skill names (e.g. 俯冲砸地爆 / 裂地冲锋撞 / 喷火龙息扫 / 展翼硬鳞甲 / 巨龙震地吼).
 *     - All 60 skills have unique non-empty ZH `name` and unique non-empty EN `en_name`/`nameEn` with 0 CJK leaks.
 *     - All 12 heroes' EN descriptions/passives (if present) have 0 CJK leaks and 0 `2T`/`DoT` jargon.
 *   Gate 3 (legacy_base_skill_names_zero_residue):
 *     - Scans all non-bundle runtime JS files in chibi-dungeon/dd_rpg/*.js (stripping comments) and asserts
 *       ZERO occurrences of deprecated legacy base skill names or colloquialisms.
 *   Gate 4 (advanced_skills_naming_length_and_bilingual):
 *     - Stage 1 (12x5 = 60): ZH non-empty, unique, <= 4 chars; EN non-empty, unique, 0 CJK.
 *     - Evo Matrix (12x2 = 24): ZH non-empty, unique, <= 4 chars; EN non-empty, unique, 0 CJK.
 *     - Stage 2 (12x5 = 60): ZH non-empty, unique, <= 5 chars, NO trailing `觉醒` filler suffix; EN non-empty, unique, 0 CJK.
 */
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const REPO = path.resolve(__dirname, '..');
const DD = path.join(REPO, 'chibi-dungeon', 'dd_rpg');

function readText(p) {
  return fs.readFileSync(p, 'utf8');
}

function stripJsComments(src) {
  // Remove block comments and line comments outside string literals
  return src.replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`|\/\*[\s\S]*?\*\/|\/\/[^\r\n]*/g, (m) => {
    if (m.startsWith('//') || m.startsWith('/*')) return '';
    return m;
  });
}

const EMOJI_RX = /(?:\p{Extended_Pictographic}|[\u2600-\u27BF\uFE0F])/u;
const CJK_RX = /[\u4e00-\u9fff]/;
const JARGON_RX = /\b\d+T\b|\bDoT\b/i;

const BANNED_LEGACY_SKILL_NAMES = [
  '喷火龙息扫',
  '展翼硬鳞甲',
  '俯冲砸地爆',
  '巨龙震地吼',
  '裂地冲锋撞',
  '甩尾拍浪击',
  '猫影分身扑',
  '猫步连抓冲',
  '烧炬日冕罚',
  '向阳花瓣火',
  '燃血点亮灯',
  '火炬耀斑爆',
  '暖阳护心盾',
  '法棍架势刺',
  '水幕潮墙盾',
  '惊涛鲸尾斩',
  '深海深海寒流扫',
  '深海寒流扫',
  '炽翼龙息焰',
  '焚典日冕罚',
  '燃血利牙咬',
  '红酒血幕洒',
  '破浪音波刺',
  '恩加德突刺',
  '吐口水',
  '救场祈祷',
  '逆鳞坠天爆',
  '腾空龙鳞甲',
  '向阳齐燃火',
  '燃血明炬照',
  '昼阳破晓刺',
  '海妖寒潮音',
  '撤步银钩锁',
  '月光照明弹',
  '法棍突刺',
  '沸血反击斩',
  '双星牵引索',
  '机群集火令',
];

const ctx = { window: {}, globalThis: {} };
ctx.window = ctx;
ctx.globalThis = ctx;
vm.runInNewContext(readText(path.join(DD, 'dd_heroes_db.js')), ctx);
const iconsPath = path.join(DD, 'dd_skill_icons.js');
if (fs.existsSync(iconsPath)) {
  vm.runInNewContext(readText(iconsPath), ctx);
}
for (const fname of ['dd_evo_stage2_b1.js', 'dd_evo_stage2_b2.js', 'dd_evo_stage2_b3.js', 'dd_skill_evolution.js', 'dd_hero_evo_matrix.js']) {
  const fp = path.join(DD, fname);
  if (fs.existsSync(fp)) {
    vm.runInNewContext(readText(fp), ctx);
  }
}

const heroes = ctx.DD_HEROES || [];
const DDSkillIcons = ctx.DDSkillIcons || null;

// --- GATE 1: 60/60 Custom SVG Skill Icons + Stance & Action SVG Wiring + Zero Emoji ---
let totalSkills = 0;
let customSvgCount = 0;
let heroes5of5Unique = 0;
const skillEmojiHits = [];
const missingSvgHits = [];

for (const h of heroes) {
  const seen = new Set();
  for (const sk of (h.skills || [])) {
    totalSkills++;
    const rendered = (DDSkillIcons && typeof DDSkillIcons.renderSkillIcon === 'function')
      ? String(DDSkillIcons.renderSkillIcon(sk.id) || '').trim()
      : '';
    if (!rendered || !/<svg[\s>]/i.test(rendered)) {
      missingSvgHits.push(`${h.id}.${sk.id}`);
      continue;
    }
    if (EMOJI_RX.test(rendered)) {
      skillEmojiHits.push(`${h.id}.${sk.id}`);
      continue;
    }
    customSvgCount++;
    seen.add(rendered);
  }
  if ((h.skills || []).length === 5 && seen.size === 5) heroes5of5Unique++;
}

const hudSrc = readText(path.join(DD, 'dd_app_combat_hud.js'));
const hudUsesRenderSkillIcon = /DDSkillIcons\.renderSkillIcon/.test(hudSrc);
const hudUsesRenderActionIcon = /DDSkillIcons\.renderActionIcon/.test(hudSrc);
const hudUsesRenderStanceIcon = /DDSkillIcons\.renderStanceIcon/.test(hudSrc) || /DDSkillIcons\.renderStanceIcon/.test(readText(path.join(DD, 'dd_combat_tooltip.js')));

const utilBtnEmojiHits = [];
for (const btnId of ['btnHudMoveFwd', 'btnHudMoveBack', 'btnHudPass', 'btnHudFlee']) {
  const m = hudSrc.match(new RegExp(`<button[^>]*id="${btnId}"[^>]*>[\\s\\S]*?<\\/button>`));
  if (!m) {
    utilBtnEmojiHits.push(`${btnId}:missing`);
  } else if (!/renderActionIcon/.test(m[0]) && EMOJI_RX.test(m[0])) {
    utilBtnEmojiHits.push(btnId);
  }
}

const gate1Pass = (
  Boolean(DDSkillIcons) &&
  heroes.length === 12 &&
  totalSkills === 60 &&
  missingSvgHits.length === 0 &&
  skillEmojiHits.length === 0 &&
  customSvgCount === 60 &&
  heroes5of5Unique === 12 &&
  hudUsesRenderSkillIcon &&
  hudUsesRenderActionIcon &&
  hudUsesRenderStanceIcon &&
  utilBtnEmojiHits.length === 0
);

// --- GATE 2: 60 Skill Naming Quality & ZH/EN Bilingual Parity ---
const legacyNameHits = [];
const missingEnNameHits = [];
const enCjkLeakHits = [];
const dupZhNames = [];
const dupEnNames = [];
const jargonHits = [];
const seenZh = new Set();
const seenEn = new Set();

for (const h of heroes) {
  const fp = h.fixedPassive || {};
  if (JARGON_RX.test(String(fp.desc || ''))) jargonHits.push(`${h.id}.passive`);
  if (fp.en_name && CJK_RX.test(String(fp.en_name))) enCjkLeakHits.push(`${h.id}.passive.en_name`);
  if (fp.en_desc && CJK_RX.test(String(fp.en_desc))) enCjkLeakHits.push(`${h.id}.passive.en_desc`);

  for (const sk of (h.skills || [])) {
    const zh = String(sk.name || '').trim();
    const en = String(sk.en_name || sk.nameEn || '').trim();
    const enDesc = String(sk.en_desc || sk.descEn || '').trim();

    if (BANNED_LEGACY_SKILL_NAMES.includes(zh)) {
      legacyNameHits.push(`${h.id}.${sk.id}:${zh}`);
    }
    if (!zh) {
      legacyNameHits.push(`${h.id}.${sk.id}:EMPTY_ZH`);
    } else if (seenZh.has(zh)) {
      dupZhNames.push(`${h.id}.${sk.id}:${zh}`);
    } else {
      seenZh.add(zh);
    }

    if (!en) {
      missingEnNameHits.push(`${h.id}.${sk.id}`);
    } else {
      if (CJK_RX.test(en)) enCjkLeakHits.push(`${h.id}.${sk.id}.en_name:${en}`);
      if (seenEn.has(en.toLowerCase())) dupEnNames.push(`${h.id}.${sk.id}:${en}`);
      else seenEn.add(en.toLowerCase());
    }

    if (enDesc && CJK_RX.test(enDesc)) {
      enCjkLeakHits.push(`${h.id}.${sk.id}.en_desc`);
    }
    if (JARGON_RX.test(String(sk.desc || ''))) {
      jargonHits.push(`${h.id}.${sk.id}`);
    }
  }
}

const gate2Pass = (
  heroes.length === 12 &&
  totalSkills === 60 &&
  legacyNameHits.length === 0 &&
  missingEnNameHits.length === 0 &&
  enCjkLeakHits.length === 0 &&
  dupZhNames.length === 0 &&
  dupEnNames.length === 0 &&
  jargonHits.length === 0
);

// --- GATE 3 (P1): Full-Repo Legacy Base Skill Name Zero-Residue across dd_rpg/*.js ---
const legacyResidueHits = [];
const ddJsFiles = fs.readdirSync(DD)
  .filter((f) => f.endsWith('.js') && !f.endsWith('.bundle.js'))
  .sort();

for (const fname of ddJsFiles) {
  const codeOnly = stripJsComments(readText(path.join(DD, fname)));
  for (const banned of BANNED_LEGACY_SKILL_NAMES) {
    if (codeOnly.includes(banned)) {
      legacyResidueHits.push(`${fname}:${banned}`);
    }
  }
}

const gate3Pass = legacyResidueHits.length === 0;

// --- GATE 4 (P1): Advanced Skill Naming Length & ZH/EN Uniqueness (Stage1 60, EvoMatrix 24, Stage2 60) ---
const activeHeroIds = heroes.map((h) => h.id);
const evoApi = ctx.DDSkillEvolution || {};
const matApi = ctx.DDHeroEvoMatrix || {};
const matMap = matApi.HERO_EVO_MATRIX || {};
const matEnMap = matApi.EVO_EN_MAP || {};

function checkTier(items, maxZhLen, banWakeSuffix) {
  const seenZ = new Set();
  const seenE = new Set();
  const lenViolations = [];
  const wakeSuffixHits = [];
  const missingZh = [];
  const missingEn = [];
  const cjkInEn = [];
  const dupZ = [];
  const dupE = [];

  for (const it of items) {
    const zh = String(it.zh || '').trim();
    const en = String(it.en || '').trim();
    if (!zh) {
      missingZh.push(it.key);
    } else {
      const charLen = Array.from(zh).length;
      if (charLen > maxZhLen) lenViolations.push(`${it.key}:${zh}(${charLen})`);
      if (banWakeSuffix && /觉醒$/.test(zh)) wakeSuffixHits.push(`${it.key}:${zh}`);
      if (seenZ.has(zh)) dupZ.push(`${it.key}:${zh}`);
      else seenZ.add(zh);
    }
    if (!en) {
      missingEn.push(it.key);
    } else {
      if (CJK_RX.test(en)) cjkInEn.push(`${it.key}:${en}`);
      if (seenE.has(en.toLowerCase())) dupE.push(`${it.key}:${en}`);
      else seenE.add(en.toLowerCase());
    }
  }

  return {
    total: items.length,
    uniqueZh: seenZ.size,
    uniqueEn: seenE.size,
    lenViolations,
    wakeSuffixHits,
    missingZh,
    missingEn,
    cjkInEn,
    dupZ,
    dupE,
    pass: (
      lenViolations.length === 0 &&
      wakeSuffixHits.length === 0 &&
      missingZh.length === 0 &&
      missingEn.length === 0 &&
      cjkInEn.length === 0 &&
      dupZ.length === 0 &&
      dupE.length === 0
    ),
  };
}

const s1Items = [];
const s2Items = [];
const matItems = [];

for (const hid of activeHeroIds) {
  const s1List = typeof evoApi.getHeroStage1List === 'function' ? (evoApi.getHeroStage1List(hid) || []) : [];
  for (let i = 0; i < s1List.length; i++) {
    const x = s1List[i] || {};
    const card = typeof evoApi.getStyleSpec === 'function' ? (evoApi.getStyleSpec(hid, i, null) || {}) : {};
    s1Items.push({
      key: `${hid}.s1[${i}](${x.id || i})`,
      zh: x.zh || x.name || '',
      en: x.en || x.en_name || x.nameEn || card.titleEn || card.en || '',
    });
  }

  const s2List = typeof evoApi.getHeroStage2List === 'function' ? (evoApi.getHeroStage2List(hid) || []) : [];
  for (let i = 0; i < s2List.length; i++) {
    const x = s2List[i] || {};
    s2Items.push({
      key: `${hid}.s2[${i}](${x.id || i})`,
      zh: x.zh || x.name || '',
      en: x.en || x.nameEn || x.en_name || '',
    });
  }

  const branches = matMap[hid] || {};
  const bKeys = Array.isArray(branches) ? branches.map((b, idx) => [String(idx), b]) : Object.entries(branches);
  for (const [bk, b] of bKeys) {
    if (!b || typeof b !== 'object') continue;
    const enEntry = (b.evoId && matEnMap[b.evoId]) || (b.id && matEnMap[b.id]) || {};
    matItems.push({
      key: `${hid}.mat.${bk}`,
      zh: b.zh || b.name || b.title || '',
      en: b.en || b.en_name || b.nameEn || enEntry.nameEn || enEntry.name || enEntry.en || enEntry.title || '',
    });
  }
}

const s1Res = checkTier(s1Items, 4, false);
const matRes = checkTier(matItems, 4, false);
const s2Res = checkTier(s2Items, 5, true);

const gate4Pass = (
  s1Items.length === 60 && s1Res.pass &&
  matItems.length === 24 && matRes.pass &&
  s2Items.length === 60 && s2Res.pass
);


// ---------------------------------------------------------------------------
// Gate 5: Structured VFX Driving (No Log-Substring Guessing) + Unified act-* + Audio Dedup
// ---------------------------------------------------------------------------
const hudSrcG5 = fs.readFileSync(path.join(DD, 'dd_app_combat_hud.js'), 'utf8');
const audSrcG5 = fs.readFileSync(path.join(DD, 'dd_audio_sfx.js'), 'utf8');
const ceSrcG5 = fs.readFileSync(path.join(DD, 'dd_combat_engine.js'), 'utf8');

const forbiddenLogVfxHits = [];
for (const pat of [
  /_lMsg\([^)]*\)\.includes\(\s*['"]暴击['"]\s*\)/g,
  /_lMsg\([^)]*\)\.includes\(\s*['"]闪避['"]\s*\)/g,
  /_lMsg\([^)]*\)\.includes\(\s*['"]反击['"]\s*\)/g,
]) {
  const m = hudSrcG5.match(pat);
  if (m) forbiddenLogVfxHits.push(...m);
}
const usesHitMapPerTarget = /hitMap/.test(hudSrcG5) && /targetUid/.test(hudSrcG5);
const hasUnifiedActAnimConst = /ALL_ACT_ANIM_CLASSES/.test(hudSrcG5) && (hudSrcG5.match(/ALL_ACT_ANIM_CLASSES/g) || []).length >= 3;
const audHitCount = (audSrcG5.match(/DDEvents\.on\(\s*['"]combat:hit['"]/g) || []).length;
const audDodgeCount = (audSrcG5.match(/DDEvents\.on\(\s*['"]combat:dodge['"]/g) || []).length;
const audKillCount = (audSrcG5.match(/DDEvents\.on\(\s*['"]combat:kill['"]/g) || []).length;
const audCritHealCount = (audSrcG5.match(/DDEvents\.on\(\s*['"]combat:crit_heal['"]/g) || []).length;

const gate5Pass = (
  forbiddenLogVfxHits.length === 0 &&
  usesHitMapPerTarget &&
  hasUnifiedActAnimConst &&
  audHitCount === 1 &&
  audDodgeCount === 1 &&
  audKillCount === 1 &&
  audCritHealCount === 1
);

// ---------------------------------------------------------------------------
// Gate 6: Heal / Crit Heal / Shield / HoT Dedicated VFX & Event Wiring
// ---------------------------------------------------------------------------
const hasCritHealWiring = /combat:crit_heal/.test(ceSrcG5) && /critHeal/.test(hudSrcG5);
const hasShieldVfxWiring = (
  /shield_gain|combat:shield_gain|vfx_shield_gain/i.test(ceSrcG5 + hudSrcG5) &&
  /shield_absorb|combat:shield_absorb|vfx_shield_absorb/i.test(ceSrcG5 + hudSrcG5) &&
  /shield_break|shield_shatter|combat:shield_break|combat:shield_shatter|vfx_shield_break|vfx_shield_shatter/i.test(ceSrcG5 + hudSrcG5)
);
const hasHotTickWiring = /combat:hot_tick/.test(ceSrcG5) && /hot_tick|vfx_hot_tick/i.test(hudSrcG5 + audSrcG5);
const gate6Pass = hasCritHealWiring && hasShieldVfxWiring && hasHotTickWiring;

// ---------------------------------------------------------------------------
// Gate 7: 140 Boss Equipment Anti-Homogenization (DD Trinket Mod Standard)
// ---------------------------------------------------------------------------
const eqCtx = { window: {}, globalThis: {}, console, Math, Object, Array, String, Number, Boolean, Set, Map, JSON, RegExp, isFinite, isNaN };
eqCtx.window = eqCtx; eqCtx.globalThis = eqCtx;
vm.createContext(eqCtx);
vm.runInContext(fs.readFileSync(path.join(DD, 'dd_equipment_db.js'), 'utf8'), eqCtx);
for (const ugf of fs.readdirSync(DD).filter(f => /^dd_unique_gear_.*\.js$/.test(f)).sort()) {
  vm.runInContext(fs.readFileSync(path.join(DD, ugf), 'utf8'), eqCtx);
}
const allEq = eqCtx.DD_EQUIPMENT || (eqCtx.DDEquip && eqCtx.DDEquip.DD_EQUIPMENT) || [];
const bossEq = allEq.filter(e => e && e.dropSource === 'boss');
const statSigCounts = new Map();
let bossWithNegCount = 0;
const TRADEOFF_POS_KEYS = new Set(['stressTakenPct', 'dmgTakenPct', 'stressTaken', 'vulnTakenPct', 'selfBleed', 'selfBurn']);
for (const it of bossEq) {
  const st = it.stats || {};
  const sig = JSON.stringify(Object.keys(st).sort().map(k => [k, st[k]]));
  statSigCounts.set(sig, (statSigCounts.get(sig) || 0) + 1);
  const hasNeg = Object.entries(st).some(([k, v]) => (typeof v === 'number' && v < 0) || (TRADEOFF_POS_KEYS.has(k) && typeof v === 'number' && v > 0));
  if (hasNeg) bossWithNegCount++;
}
const maxDupBossStats = statSigCounts.size ? Math.max(...statSigCounts.values()) : 999;

// 21/21 myt_* vs imp_* implicit pairs: 0 identical static stats
const mytMap = eqCtx.DD_MYTHIC_IMPLICIT_BY_ID || {};
const impMap = eqCtx.DD_IMPLICIT_BY_ID || {};
let mytImpPairsChecked = 0;
let mytImpIdenticalStats = 0;
for (const [k, v] of Object.entries(mytMap)) {
  if (!k.startsWith('myt_')) continue;
  const impKey = 'imp_' + k.slice(4);
  const impVal = impMap[impKey];
  if (!impVal) continue;
  mytImpPairsChecked++;
  const s1 = JSON.stringify(Object.keys(v.stats || {}).sort().map(x => [x, (v.stats || {})[x]]));
  const s2 = JSON.stringify(Object.keys(impVal.stats || {}).sort().map(x => [x, (impVal.stats || {})[x]]));
  if (s1 === s2) mytImpIdenticalStats++;
}

// 140/140 unique Boss mechanics wired + ZH/EN desc + anti-cluster
const ugEntries = [];
for (const [gName, mKey] of [
  ['DDUniqueGearNf', 'NF_GEAR_MECHS'],
  ['DDUniqueGearCm', 'CM_GEAR_MECHS'],
  ['DDUniqueGearMed', 'MED_GEAR_MECHS'],
  ['DDUniqueGearAc', 'AC_GEAR_MECHS'],
  ['DDUniqueGearYomi', 'YOMI_GEAR_MECHS'],
  ['DDUniqueGearMe', 'ME_GEAR_MECHS'],
  ['DDUniqueGearRlyeh', 'RLYEH_GEAR_MECHS'],
]) {
  const mod = eqCtx[gName];
  if (mod && mod[mKey]) {
    const m = mod[mKey];
    if (Array.isArray(m)) ugEntries.push(...m);
    else ugEntries.push(...Object.values(m));
  }
}
let ugMissingDesc = 0;
const ugPrimCounts = new Map();
for (const u of ugEntries) {
  if (!u || !u.descZh && !u.zh && !u.desc) ugMissingDesc++;
  else if (!u.descEn && !u.en && !u.en_desc) ugMissingDesc++;
  const pKey = String(u.uniqueMechId || u.id || (typeof u.run === 'function' ? u.run.toString().replace(/\s+/g, ' ').slice(0, 120) : ''));
  if (pKey) ugPrimCounts.set(pKey, (ugPrimCounts.get(pKey) || 0) + 1);
}
const maxUgPrimCluster = ugPrimCounts.size ? Math.max(...ugPrimCounts.values()) : 0;
const gate7Pass = (
  bossEq.length === 140 &&
  maxDupBossStats <= 3 &&
  bossWithNegCount >= 98 &&
  mytImpPairsChecked >= 21 &&
  mytImpIdenticalStats === 0 &&
  ugEntries.length >= 140 &&
  ugMissingDesc === 0 &&
  maxUgPrimCluster < 5
);

// --- Gate 8 (Regional Set Overhaul): 100% Boss Regional Set Drop + 2/4/6 Thresholds + Unified UI ---
const allRegions7 = [
  'northern_frost', 'celtic_mists', 'mediterranean_hades',
  'ancient_cradle', 'yomi_hyakki', 'mesoamerica_eclipse', 'rlyeh_abyss'
];
const regionSetsMap = eqCtx.DD_SET_BY_ID || eqCtx.DD_REGION_SETS || {};
const regionSetIdsByRegion = {};
for (const [sid, sdef] of Object.entries(regionSetsMap)) {
  if (!sdef || !sdef.region) continue;
  if (!regionSetIdsByRegion[sdef.region]) regionSetIdsByRegion[sdef.region] = new Set();
  regionSetIdsByRegion[sdef.region].add(sid);
}
let bossRollTotal = 0;
let bossRollValidRegionSet = 0;
let bossRollCrossRegion = 0;
let bossRollNullSet = 0;
if (typeof eqCtx.rollLootDrop === 'function') {
  let seed = 1337;
  const detRng = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  for (const reg of allRegions7) {
    const allowed = regionSetIdsByRegion[reg] || new Set();
    for (let k = 0; k < 10; k++) {
      bossRollTotal++;
      const rolled = eqCtx.rollLootDrop(reg, 'boss', null, detRng);
      const itemObj = (rolled && typeof rolled === 'object') ? rolled : (eqCtx.DD_EQUIP_BY_ID && eqCtx.DD_EQUIP_BY_ID[rolled]);
      const sid = itemObj && (itemObj.setId || itemObj.infusedSetId);
      if (!sid) bossRollNullSet++;
      else if (allowed.has(sid)) bossRollValidRegionSet++;
      else bossRollCrossRegion++;
    }
  }
}

let tier4ActivatesSetProc = false;
let tier6ActivatesUltimate = false;
let testedSetId = '';
if (typeof eqCtx.computeEquipmentBonuses === 'function') {
  const nfSets = Array.from(regionSetIdsByRegion.northern_frost || []);
  testedSetId = nfSets[0] || Object.keys(regionSetsMap)[0] || '';
  if (testedSetId) {
    const slots6 = ['weapon_l', 'weapon_r', 'hat', 'clothes', 'pants', 'shoes'];
    const baseEq = (eqCtx.DD_EQUIPMENT || []).find(e => e && e.id) || { id: 'northern_frost_eq_01', stats: { dmg: 5 } };
    const mkMap = (n) => {
      const m = {};
      for (let i = 0; i < n; i++) {
        m[slots6[i]] = Object.assign({}, baseEq, { id: baseEq.id + '_g8_' + i, slot: slots6[i], setId: testedSetId });
      }
      return m;
    };
    const b4 = eqCtx.computeEquipmentBonuses(mkMap(4));
    const b6 = eqCtx.computeEquipmentBonuses(mkMap(6));
    tier4ActivatesSetProc = Boolean(b4 && Array.isArray(b4.setProcs) && b4.setProcs.length >= 1);
    tier6ActivatesUltimate = Boolean(b6 && Array.isArray(b6.set8Effects) && b6.set8Effects.length >= 1);
  }
}

const stale8pcUiHits = [];
const stale8pcRe = /(?:8\s*件套|8\s*件终极|2\s*\/\s*4\s*\/\s*6\s*\/\s*8|8-?pc\s*(?:ultimate|set|bonus))/gi;
for (const f of ddJsFiles) {
  if (f.endsWith('.bundle.js')) continue;
  const txt = fs.readFileSync(path.join(DD, f), 'utf8');
  const m = txt.match(stale8pcRe);
  if (m) stale8pcUiHits.push({ file: path.basename(f), sample: m.slice(0, 3) });
}
const gate8Pass = (
  bossRollTotal === 70 &&
  bossRollValidRegionSet === 70 &&
  bossRollCrossRegion === 0 &&
  bossRollNullSet === 0 &&
  tier4ActivatesSetProc &&
  tier6ActivatesUltimate &&
  stale8pcUiHits.length === 0
);

// --- Gate 9 (Minimalist Depth): Enemy Intent + Elite/Boss Break Shield (Normal=0, Elite=2, Boss=3) ---
let g9NormalShield = -1;
let g9EliteShield = -1;
let g9BossShield = -1;
let g9HasIntent = false;
let g9BreakStunAndVulnOk = false;
let g9BreakRecoveryOk = false;
let g9Err = '';
try {
  const cCtx = {
    window: {},
    console: { log() {}, warn() {}, error() {} },
    Math,
    Date,
    setTimeout,
    clearTimeout,
  };
  cCtx.globalThis = cCtx;
  cCtx.window = cCtx;
  const loadIn = (rel) => {
    const fp = path.join(DD, rel);
    if (fs.existsSync(fp)) vm.runInNewContext(fs.readFileSync(fp, 'utf8'), cCtx);
  };
  loadIn('dd_regions.js');
  loadIn('dd_reactions.js');
  loadIn('dd_heroes_db.js');
  loadIn('dd_equipment_db.js');
  loadIn('dd_monsters_db.js');
  loadIn('dd_combat_engine.js');
  const DDC = cCtx.DDCombat;
  const heroes4 = (cCtx.DD_HEROES || []).slice(0, 4);
  const mons = cCtx.DD_MONSTERS || [];
  const normM = mons.find(m => m && m.tier === 'normal');
  const eliteM = mons.find(m => m && m.tier === 'elite');
  const bossM = mons.find(m => m && m.tier === 'boss');
  if (DDC && typeof DDC.createCombatState === 'function' && heroes4.length === 4 && normM && eliteM && bossM) {
    const st = DDC.createCombatState({ heroesCfg: heroes4, enemyTemplates: [normM, eliteM], seed: 2026 });
    const stBoss = DDC.createCombatState({ heroesCfg: heroes4, enemyTemplates: [bossM], seed: 2027 });
    const eNorm = st.enemies.find(e => e && e.tier === 'normal');
    const eElite = st.enemies.find(e => e && e.tier === 'elite');
    const eBoss = stBoss.enemies.find(e => e && e.tier === 'boss');
    g9NormalShield = Number(eNorm && eNorm.breakShieldMax);
    g9EliteShield = Number(eElite && eElite.breakShieldMax);
    g9BossShield = Number(eBoss && eBoss.breakShieldMax);
    g9HasIntent = st.enemies.every(e => e && !e.dead && e.nextIntent && typeof e.nextIntent === 'object');
    // Test shaving Elite breakShield to 0 -> triggers stun + +25% vuln, and recovers
    if (eElite && g9EliteShield === 2) {
      const actor = st.heroes[0];
      const _resEntries = Object.entries(eElite.res || {}).filter(([, v]) => typeof v === 'number').sort((a, b) => a[1] - b[1]);
      const weakElem = (_resEntries.length && _resEntries[0][1] <= 25) ? _resEntries[0][0] : 'burn';
      if (eElite.res && (typeof eElite.res[weakElem] !== 'number' || eElite.res[weakElem] > 25)) eElite.res[weakElem] = 20;
      const probeSk = {
        id: 'g9_break_probe',
        name: '破防探针',
        type: 'attack',
        dmgMul: 0.35,
        acc: 200,
        elem: weakElem,
        fromRanks: [1, 2, 3, 4],
        targetRanks: [1, 2, 3, 4],
        effects: []
      };
      DDC.executeSkill(st, actor, probeSk, eElite.uid);
      DDC.executeSkill(st, actor, probeSk, eElite.uid);
      const isBroken = Boolean(eElite.isBroken || eElite.broken || (eElite.breakShield === 0 && (eElite.stunned || eElite.breakStunned || (Array.isArray(eElite.statuses) && eElite.statuses.some(s => /stun|break|vuln/i.test(String(s && (s.type || s.id || ''))))))));
      const hasVuln = Boolean(eElite.isBroken || 
        Number(eElite.breakVulnPct || eElite.vulnPct || 0) >= 25 ||
        (Array.isArray(eElite.mods) && eElite.mods.some(m => m && /vuln|break|dmgTaken/i.test(String(m.stat || m.tag || m.id || '')) && Number(m.val || 0) >= 25)) ||
        (Array.isArray(eElite.statuses) && eElite.statuses.some(s => s && /break|vuln/i.test(String(s.type || s.id || ''))))
      );
      g9BreakStunAndVulnOk = isBroken && hasVuln;
      // Tick broken enemy's turn to verify Break stun skip + shield recovery
      if (typeof DDC.processTurnStart === 'function') {
        DDC.processTurnStart(st, eElite);
      } else if (typeof DDC.startTurn === 'function') {
        DDC.startTurn(st, eElite);
      }
      g9BreakRecoveryOk = Number(eElite.breakShield) === g9EliteShield && !eElite.isBroken;
    }
  }
} catch (err) {
  g9Err = String(err && err.message || err);
}
const gate9Pass = (
  g9NormalShield === 0 &&
  g9EliteShield === 2 &&
  g9BossShield === 3 &&
  g9HasIntent &&
  g9BreakStunAndVulnOk &&
  g9BreakRecoveryOk
);

// --- Gate 10 (Regional Set 2pc Soul Mechs & combat:set_proc Bidirectional Wiring) ---
const regSetsList = Array.isArray(eqCtx.DD_SETS) ? eqCtx.DD_SETS : Object.values(eqCtx.DD_SET_BY_ID || {});
let set2pcTotal = regSetsList.length;
let set2pcWithMech = 0;
let set2pcMissingEn = 0;
const set2pcSigs = new Set();
const setMechsPath = path.join(DD, 'dd_set_mechs.js');
const setMechsSrc = fs.existsSync(setMechsPath) ? fs.readFileSync(setMechsPath, 'utf8') : '';
const combatEngSrc = fs.readFileSync(path.join(DD, 'dd_combat_engine.js'), 'utf8');
const combatHudSrc = fs.readFileSync(path.join(DD, 'dd_app_combat_hud.js'), 'utf8');
const set2pcMap = eqCtx.DD_REGIONAL_SET_2P_PROCS || eqCtx.DD_SET_2PC_MECHS || (eqCtx.DDSetMechs && eqCtx.DDSetMechs.SET_2PC_MECHS) || {};

for (const s of regSetsList) {
  if (!s || !s.id) continue;
  const m2 = s.setProc2 || s.b2Mech || s.soul2pc || s.mech2pc || set2pcMap[s.id];
  const hasDescZh = Boolean((m2 && (m2.descZh || m2.zh || m2.desc)) || (s.b2 && (s.b2.mechZh || s.b2.descZh)));
  const hasDescEn = Boolean((m2 && (m2.descEn || m2.en || m2.en_desc)) || (s.b2 && (s.b2.mechEn || s.b2.descEn)));
  const idOrCode = String((m2 && (m2.id || m2.type || m2.descZh || m2.zh)) || (s.b2 && (s.b2.mechId || s.b2.mechZh)) || '').trim();
  const wiredInEngine = setMechsSrc.includes(s.id) || combatEngSrc.includes(s.id);
  if (idOrCode && hasDescZh && wiredInEngine) {
    set2pcWithMech++;
    set2pcSigs.add(idOrCode);
  }
  if (!hasDescEn) set2pcMissingEn++;
}

const setProcEmitted = /emit\s*\(\s*['"]combat:set_proc['"]/.test(combatEngSrc) || /emit\s*\(\s*['"]combat:set_proc['"]/.test(setMechsSrc);
let setProcListened = /on\s*\(\s*['"]combat:set_proc['"]/.test(combatHudSrc);
if (!setProcListened) {
  for (const f of ddJsFiles) {
    if (f.endsWith('.bundle.js')) continue;
    const t = fs.readFileSync(path.join(DD, f), 'utf8');
    if (/on\s*\(\s*['"]combat:set_proc['"]/.test(t)) { setProcListened = true; break; }
  }
}
const setProcNoFalseCritVignette = !/combat:set_proc[\s\S]{0,400}crit-vignette/.test(combatHudSrc);

const gate10Pass = (
  set2pcTotal === 21 &&
  set2pcWithMech === 21 &&
  set2pcSigs.size >= 18 &&
  set2pcMissingEn === 0 &&
  setProcEmitted &&
  setProcListened &&
  setProcNoFalseCritVignette
);

const report = {
  passed: gate1Pass && gate2Pass && gate3Pass && gate4Pass && gate5Pass && gate6Pass && gate7Pass && gate8Pass && gate9Pass && gate10Pass,
  strict: process.argv.includes('--strict'),
  gate1_icon_zero_emoji: {
    pass: gate1Pass,
    heroes: heroes.length,
    totalSkills,
    customSvgCount,
    heroes5of5Unique,
    missingSvgCount: missingSvgHits.length,
    skillEmojiCount: skillEmojiHits.length,
    hudUsesRenderSkillIcon,
    hudUsesRenderActionIcon,
    hudUsesRenderStanceIcon,
    utilBtnEmojiHits,
  },
  gate2_skills_60_naming_bilingual: {
    pass: gate2Pass,
    totalSkills,
    uniqueZhCount: seenZh.size,
    uniqueEnCount: seenEn.size,
    legacyNameCount: legacyNameHits.length,
    missingEnNameCount: missingEnNameHits.length,
    enCjkLeakCount: enCjkLeakHits.length,
    dupZhNames,
    dupEnNames,
    jargonHits,
  },
  gate3_legacy_base_skill_zero_residue: {
    pass: gate3Pass,
    scannedFiles: ddJsFiles.length,
    residueCount: legacyResidueHits.length,
    sample: legacyResidueHits.slice(0, 20),
  },
  gate5_structured_vfx_and_audio_dedup: {
    pass: gate5Pass,
    forbiddenLogVfxHits,
    usesHitMapPerTarget,
    hasUnifiedActAnimConst,
    audHitCount,
    audDodgeCount,
    audKillCount,
    audCritHealCount,
  },
  gate6_heal_shield_hot_vfx_wiring: {
    pass: gate6Pass,
    hasCritHealWiring,
    hasShieldVfxWiring,
    hasHotTickWiring,
  },
  gate10_21sets_2pc_soul_mechs_and_set_proc_event: {
    pass: gate10Pass,
    set2pcTotal,
    set2pcWithMech,
    unique2pcSigs: set2pcSigs.size,
    set2pcMissingEn,
    setProcEmitted,
    setProcListened,
    setProcNoFalseCritVignette,
  },
  gate9_enemy_intent_and_break_mechanics: {
    pass: gate9Pass,
    normalShieldMax: g9NormalShield,
    eliteShieldMax: g9EliteShield,
    bossShieldMax: g9BossShield,
    hasNextIntent: g9HasIntent,
    breakStunAndVulnOk: g9BreakStunAndVulnOk,
    breakRecoveryOk: g9BreakRecoveryOk,
    error: g9Err,
  },
  gate8_regional_set_246_drop_and_threshold: {
    pass: gate8Pass,
    bossRollTotal,
    bossRollValidRegionSet,
    bossRollCrossRegion,
    bossRollNullSet,
    testedSetId,
    tier4ActivatesSetProc,
    tier6ActivatesUltimate,
    stale8pcUiHits,
  },
  gate7_boss_equipment_anti_homogenization: {
    pass: gate7Pass,
    bossEqCount: bossEq.length,
    uniqueStatSigs: statSigCounts.size,
    maxDupBossStats,
    bossWithNegCount,
    mytImpPairsChecked,
    mytImpIdenticalStats,
    uniqueGearMechCount: ugEntries.length,
    ugMissingDesc,
    maxUgPrimCluster,
  },
  gate4_advanced_skills_naming_and_bilingual: {
    pass: gate4Pass,
    stage1: {
      total: s1Res.total,
      uniqueZh: s1Res.uniqueZh,
      uniqueEn: s1Res.uniqueEn,
      lenViolationsCount: s1Res.lenViolations.length,
      lenViolationsSample: s1Res.lenViolations.slice(0, 10),
      missingEnCount: s1Res.missingEn.length,
      cjkInEnCount: s1Res.cjkInEn.length,
      dupZhCount: s1Res.dupZ.length,
      dupEnCount: s1Res.dupE.length,
      pass: s1Items.length === 60 && s1Res.pass,
    },
    evo_matrix: {
      total: matRes.total,
      uniqueZh: matRes.uniqueZh,
      uniqueEn: matRes.uniqueEn,
      lenViolationsCount: matRes.lenViolations.length,
      lenViolationsSample: matRes.lenViolations.slice(0, 10),
      missingEnCount: matRes.missingEn.length,
      cjkInEnCount: matRes.cjkInEn.length,
      dupZhCount: matRes.dupZ.length,
      dupEnCount: matRes.dupE.length,
      pass: matItems.length === 24 && matRes.pass,
    },
    stage2: {
      total: s2Res.total,
      uniqueZh: s2Res.uniqueZh,
      uniqueEn: s2Res.uniqueEn,
      lenViolationsCount: s2Res.lenViolations.length,
      lenViolationsSample: s2Res.lenViolations.slice(0, 10),
      wakeSuffixCount: s2Res.wakeSuffixHits.length,
      wakeSuffixSample: s2Res.wakeSuffixHits.slice(0, 10),
      missingEnCount: s2Res.missingEn.length,
      cjkInEnCount: s2Res.cjkInEn.length,
      dupZhCount: s2Res.dupZ.length,
      dupEnCount: s2Res.dupE.length,
      pass: s2Items.length === 60 && s2Res.pass,
    },
  },
};


// M6_B194_R358: Full-Repo Darkest Dungeon Pure-Mechanics Copy, <=42c Length & ZH<->EN Numeric Parity Gate
const _copyDir = path.resolve(__dirname, '..', 'chibi-dungeon/dd_rpg');
const _ZH_FLUFF_RE = /可顺势|顺势(?!横斩)|高额|大幅|巨额|微回|微量|少量|大量|极佳|堪称|轻松|低血时|残血时|残血目标|部分护甲|一定几率|一定概率|显著提升|显著提高|关键时刻|半血|强拍激昂态/;
const _EN_FLUFF_RE = /\b(huge DMG|heavy Armor|heavy Bleed|heavy Blight|heavy Burn|scaling Regen|wounded foe|pierce defenses|heavily heal|minor heal|massive DMG|massive damage|greatly)\b/i;
const _fluffViolations = [];
for (const _fn of fs.readdirSync(_copyDir).filter(f => f.endsWith('.js') && !f.includes('bundle'))) {
  const _lines = fs.readFileSync(path.join(_copyDir, _fn), 'utf8').split('\n');
  _lines.forEach((l, idx) => {
    const t = l.trim();
    if (t.startsWith('//') || t.startsWith('*') || t.startsWith('/*')) return;
    if (_ZH_FLUFF_RE.test(t) || _EN_FLUFF_RE.test(t)) {
      _fluffViolations.push(`${_fn}:L${idx + 1}:${(t.match(_ZH_FLUFF_RE) || t.match(_EN_FLUFF_RE))[0]}`);
    }
  });
}
const _numParityViolations = [];
const _heroDescOver42 = [];
const _extPct = (s) => [...new Set((String(s || '').match(/\d+(?:\.\d+)?%/g) || []))].sort().join(',');
const _hCtx = {}; try { new Function('window','globalThis', fs.readFileSync(path.join(_copyDir, 'dd_heroes_db.js'),'utf8'))(_hCtx, _hCtx); } catch(_) {}
if (_hCtx.DD_HEROES) {
  for (const h of (Array.isArray(_hCtx.DD_HEROES) ? _hCtx.DD_HEROES : Object.values(_hCtx.DD_HEROES))) {
    if (h.fixedPassive && h.fixedPassive.desc && h.fixedPassive.desc.length > 42) {
      _heroDescOver42.push(`passive:${h.id}(${h.fixedPassive.desc.length})`);
    }
    for (const sk of (h.skills || [])) {
      if (sk.desc && sk.desc.length > 42) _heroDescOver42.push(`skill:${h.id}.${sk.id}(${sk.desc.length})`);
      const zp = _extPct(sk.desc), ep = _extPct(sk.en_desc);
      if (zp !== ep) _numParityViolations.push(`hero:${h.id}.${sk.id} (${zp} vs ${ep})`);
    }
  }
}
report.fullRepoCopyGate = {
  fluffViolationsCount: _fluffViolations.length,
  fluffSample: _fluffViolations.slice(0, 10),
  heroPctParityViolationsCount: _numParityViolations.length,
  heroPctParitySample: _numParityViolations.slice(0, 10),
  heroDescOver42Count: _heroDescOver42.length,
  heroDescOver42Sample: _heroDescOver42.slice(0, 10),
  pass: _fluffViolations.length === 0 && _numParityViolations.length === 0 && _heroDescOver42.length === 0,
};
if (!report.fullRepoCopyGate.pass) report.passed = false;

console.log(JSON.stringify(report, null, 2));
if (process.argv.includes('--strict') && !report.passed) {
  process.exit(1);
}

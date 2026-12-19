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

const report = {
  passed: gate1Pass && gate2Pass && gate3Pass && gate4Pass && gate5Pass && gate6Pass && gate7Pass,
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

console.log(JSON.stringify(report, null, 2));
if (process.argv.includes('--strict') && !report.passed) {
  process.exit(1);
}

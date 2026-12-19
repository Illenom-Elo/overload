#!/usr/bin/env node
/**
 * P0 Darkest Dungeon Boutique Gate (Static + VM, Portable — zero hardcoded paths).
 * Enforces:
 *   Gate 1 (icon_zero_emoji):
 *     - dd_skill_icons.js exists and exports DDSkillIcons.renderSkillIcon / renderActionIcon / renderStanceIcon.
 *     - All 12 heroes x 5 skills = 60 skills resolve to unique custom <svg> markup via DDSkillIcons.renderSkillIcon(sk.id) with 0 raw Unicode Emoji.
 *     - Basic combat action buttons (#btnHudMoveFwd, #btnHudMoveBack, #btnHudPass, #btnHudFlee) & stance pills wire DDSkillIcons with 0 raw Unicode Emoji.
 *   Gate 2 (skills_60_naming_and_bilingual):
 *     - Zero legacy 5-char filler skill names (e.g. 俯冲砸地爆 / 裂地冲锋撞 / 喷火龙息扫 / 展翼硬鳞甲 / 巨龙震地吼).
 *     - All 60 skills have unique non-empty ZH `name` and unique non-empty EN `en_name`/`nameEn` with 0 CJK leaks.
 *     - All 12 heroes' EN descriptions/passives (if present) have 0 CJK leaks and 0 `2T`/`DoT` jargon.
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
];

const ctx = { window: {}, globalThis: {} };
ctx.window = ctx;
ctx.globalThis = ctx;
vm.runInNewContext(readText(path.join(DD, 'dd_heroes_db.js')), ctx);
const iconsPath = path.join(DD, 'dd_skill_icons.js');
if (fs.existsSync(iconsPath)) {
  vm.runInNewContext(readText(iconsPath), ctx);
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

const report = {
  passed: gate1Pass && gate2Pass,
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
};

console.log(JSON.stringify(report, null, 2));
if (process.argv.includes('--strict') && !report.passed) {
  process.exit(1);
}

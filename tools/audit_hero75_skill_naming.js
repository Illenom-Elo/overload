#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const repoRoot = path.resolve(__dirname, '..');
const coreBundlePath = path.join(repoRoot, 'chibi-dungeon/dd_rpg/dd_core_data.bundle.js');
const combatBundlePath = path.join(repoRoot, 'chibi-dungeon/dd_rpg/dd_combat_systems.bundle.js');

const ctx = { window: {}, globalThis: {} };
ctx.window = ctx;
ctx.globalThis = ctx;

vm.runInNewContext(fs.readFileSync(coreBundlePath, 'utf8'), ctx);
try {
  vm.runInNewContext(fs.readFileSync(combatBundlePath, 'utf8'), ctx);
} catch (_e) {
  // Ignore browser-only hooks if any; skill mutation hooks run before DOM hooks
}

const heroes = Array.isArray(ctx.DD_HEROES) ? ctx.DD_HEROES : [];
const RE_VALID = /^[\u4e00-\u9fa5]{4,5}$/;
const RE_FORBIDDEN = /[【】\[\]·・\s]/;

const failures = [];
const seenSkills = new Map();
const seenPassives = new Map();
const skillNameById = new Map();
let totalSkills = 0;
let totalPassives = 0;

if (heroes.length !== 12) {
  failures.push(`Expected 12 heroes, got ${heroes.length}`);
}

for (const h of heroes) {
  const skills = Array.isArray(h.skills) ? h.skills : [];
  if (skills.length !== 5) {
    failures.push(`Hero ${h.id} expected 5 base skills, got ${skills.length}`);
  }
  for (const sk of skills) {
    totalSkills++;
    const nm = String((sk && sk.name) || '');
    skillNameById.set(sk.id, nm);
    if (!RE_VALID.test(nm)) {
      failures.push(`${h.id}.${sk.id} invalid length/charset: "${nm}"`);
    }
    if (RE_FORBIDDEN.test(nm)) {
      failures.push(`${h.id}.${sk.id} contains forbidden punctuation/prefix: "${nm}"`);
    }
    if (seenSkills.has(nm)) {
      failures.push(`Duplicate skill name "${nm}" in ${seenSkills.get(nm)} and ${h.id}.${sk.id}`);
    } else {
      seenSkills.set(nm, `${h.id}.${sk.id}`);
    }
  }

  // M5_R91: All 15 heroes' fixedPassive.name must also be 4-5 pure CJK chars, unique, zero 【固定】/·
  totalPassives++;
  const fpName = String((h.fixedPassive && h.fixedPassive.name) || '');
  if (!RE_VALID.test(fpName)) {
    failures.push(`${h.id}.fixedPassive.name invalid length/charset: "${fpName}"`);
  }
  if (RE_FORBIDDEN.test(fpName)) {
    failures.push(`${h.id}.fixedPassive.name contains forbidden punctuation/prefix: "${fpName}"`);
  }
  if (seenPassives.has(fpName)) {
    failures.push(`Duplicate fixedPassive.name "${fpName}" in ${seenPassives.get(fpName)} and ${h.id}`);
  } else {
    seenPassives.set(fpName, h.id);
  }
  if (seenSkills.has(fpName)) {
    failures.push(`fixedPassive.name "${fpName}" in ${h.id} collides with active skill ${seenSkills.get(fpName)}`);
  }
}

// M5_R91: Verify all 75 HERO_SKILL_ACTION_MAP labelZh entries in dd_app_combat_hud.js match DD_HEROES
const hudSrc = fs.readFileSync(path.join(repoRoot, 'chibi-dungeon/dd_rpg/dd_app_combat_hud.js'), 'utf8');
let hudSyncedCount = 0;
const hudActionRe = /\b([a-z]{2,3}_[1-5]):\s*\{[^}]*?labelZh:\s*'(?:[^\s']+\s+)?([^']+)'/g;
let hm;
while ((hm = hudActionRe.exec(hudSrc)) !== null) {
  const sid = hm[1];
  const labelName = hm[2].trim();
  if (skillNameById.has(sid)) {
    hudSyncedCount++;
    const expected = skillNameById.get(sid);
    if (labelName !== expected) {
      failures.push(`HERO_SKILL_ACTION_MAP.${sid} labelZh "${labelName}" !== DD_HEROES "${expected}"`);
    }
  }
}
if (hudSyncedCount !== 60) {
  failures.push(`Expected 75 HERO_SKILL_ACTION_MAP entries in dd_app_combat_hud.js, found ${hudSyncedCount}`);
}

// Verify 0 stale pre-M5_R73 skill names & zero 【固定】 / 固定技能： remain across source modules
const STALE_NAMES = [
  '鲸尾击', '潮幕盾', '代承苦', '净潮茶', '寒流扫',
  '泄压甲', '逆鳞爆', '龙威吼', '逆鳞冲',
  '焚书', '燃血照', '圣焰爆', '暖炉盾',
  '星界影', '昼阳刺', '夜幕星', '双相步', '维度索',
  '燃血牙', '血幕宴', '沸血狂', '血杯爆',
  '霜雷超导爆弹', '神经毒素瘫痪网', '异常瘟疫扩散', '相位极性反转弹', '过载反应终爆',
  '潮汐回响咏叹', '珊瑚双拍齐奏', '海妖寒潮回响', '贝壳共鸣终章',
  '赏金月轮狙杀', '银月悬赏印记', '新月弹幕齐射', '月光信号照明弹', '女仆撤步钩锁',
  '暗夜狐火论文', '熄灯学术讲座', '九尾秘典窃魂', '幽影狐雾幻境', '寒霜狐尾点穴',
  '感电机蜂部署', '机群集火指令', '烈焰哨兵部署', '灵阵献祭急救', '蜂群过载终结引爆',
  '青花碎瓷爆裂', '瓷片暗器·鉴宝', '青花烟幕护阵',
  '长棍突刺·恩加德', '三连西洋剑华尔兹', '断头台处决斩', '优雅后撤格挡', '剑意凝神换步',
  '宿命咒缚锁链', '抗性剥离血阵', '蚀命转嫁疗愈', '血咒灌注契约', '厄运反噬爆裂',
  '猎龙重弩贯杀', '钢铁意志固守', '寒铁捕兽重夹', '篝火守夜鼓舞', '近身猎刀剥皮',
  '兔耳魅惑之吻', '小丑华尔兹安可', '飞刀杂耍乱舞', '迷情香氛全体魅影', '兔女郎谢幕爆裂',
  '燃血照亮', '焚书灼穿', '固定技能：', '【固定】',
];
const checkedFiles = [
  'chibi-dungeon/dd_rpg/dd_heroes_db.js',
  'chibi-dungeon/dd_rpg/dd_app_combat_hud.js',
  'chibi-dungeon/dd_rpg/dd_combat_engine.js',
  'chibi-dungeon/dd_rpg/dd_b1_rework_flame_vamp.js',
  'chibi-dungeon/dd_rpg/dd_b1_rework_whale_dragon.js',
  'chibi-dungeon/dd_rpg/dd_b2_primitives_cat_wenxin.js',
  'chibi-dungeon/dd_rpg/dd_skill_evolution.js',
  'chibi-dungeon/dd_rpg/dd_evo_stage2_b1.js',
  'chibi-dungeon/dd_rpg/dd_evo_stage2_b2.js',
  'chibi-dungeon/dd_rpg/dd_evo_stage2_b3.js',
];
let staleHits = 0;
const NEW_NAMES = Array.from(seenSkills.keys()).concat(Array.from(seenPassives.keys()));
for (const rel of checkedFiles) {
  let cleaned = fs.readFileSync(path.join(repoRoot, rel), 'utf8');
  for (const nn of NEW_NAMES) cleaned = cleaned.split(nn).join('');
  for (const old of STALE_NAMES) {
    if (cleaned.includes(old)) {
      staleHits++;
      failures.push(`Stale skill/passive name "${old}" found in ${rel}`);
    }
  }
}

const report = {
  passed: failures.length === 0 && totalSkills === 60 && seenSkills.size === 60 && totalPassives === 12 && seenPassives.size === 12 && hudSyncedCount === 60 && staleHits === 0,
  heroCount: heroes.length,
  totalSkills,
  uniqueSkillNames: seenSkills.size,
  totalPassives,
  uniquePassiveNames: seenPassives.size,
  hudSyncedCount,
  staleHits,
  pattern: '^[\\u4e00-\\u9fa5]{4,5}$',
  failures,
};

console.log(JSON.stringify(report, null, 2));
process.exit(report.passed ? 0 : 1);

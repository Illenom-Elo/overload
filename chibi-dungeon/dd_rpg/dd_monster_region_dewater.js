/* ============================================================================
 * dd_monster_region_dewater.js — M4_R72 Non-Boss & Elite Monster Regional
 * De-Homogenization Module (7 Regions x 400 Monsters = 1,350 Skills)
 * Eliminates cross-region copy-paste generic skills (e.g. 96x 狂怒突刺, 48x 惶恐退避,
 * 43x 巨躯冲锋, 42x 毒牙退咬, 41x 余烬跃迁, 36x 疾退射击) by giving each of the
 * 7 regions distinct tactical signatures (status, displacement, torch, stress,
 * debuff, self-buff) and per-monster tactical variants while keeping strict
 * W1-W20 & dim1 balance safety bounds.
 * ============================================================================ */
(function (global) {
  'use strict';

  const CLONE_SKILL_NAMES = new Set([
    '狂怒突刺', '惶恐退避', '巨躯冲锋', '毒牙退咬',
    '余烬跃迁', '疾退射击', '盾阵前压', '影步后撤',
  ]);

  const REGION_FLAVORS = {
    rlyeh_abyss: {
      prefixes: ['深渊', '触须', '星蚀', '非欧', '潮暗', '呓语'],
      suffixes: ['蚀心刺', '溺潮拽', '幻雾退', '深海绞', '狂潮冲', '暗渊射'],
      tactics: [
        { eff: { type: 'torchDelta', val: -6 }, zh: '压暗火把-6' },
        { eff: { type: 'debuff', stat: 'dodge', val: -6, dur: 2, chance: 95 }, zh: '削减6闪避' },
        { eff: { type: 'blight', dmg: 2, dur: 2, chance: 90 }, zh: '深渊腐毒(2×2T)' },
        { eff: { type: 'pull', delta: -1, chance: 85 }, zh: '触手前拉1格' },
      ],
    },
    northern_frost: {
      prefixes: ['霜狼', '冰骸', '凛冬', '寒铁', '雪原', '永冻'],
      suffixes: ['霜裂刺', '冰滑退', '雪崩冲', '寒牙咬', '冻土跃', '冰棱射'],
      tactics: [
        { eff: { type: 'debuff', stat: 'spd', val: -2, dur: 2, chance: 95 }, zh: '寒霜迟缓-2速' },
        { eff: { type: 'debuff', stat: 'acc', val: -6, dur: 2, chance: 90 }, zh: '风雪致盲-6命中' },
        { eff: { type: 'push', delta: 1, chance: 85 }, zh: '寒风推阵1格' },
        { eff: { type: 'selfBuff', stat: 'prot', val: 8, dur: 2 }, zh: '凝结+8%冰甲' },
      ],
    },
    mediterranean_hades: {
      prefixes: ['冥河', '青铜', '冥府', '苍白', '亡魂', '石化'],
      suffixes: ['冥枪突', '幽渡退', '方阵压', '冥犬咬', '冥火跃', '冥矢射'],
      tactics: [
        { eff: { type: 'debuff', stat: 'prot', val: -8, dur: 2, chance: 95 }, zh: '破甲-8%' },
        { eff: { type: 'mark', dur: 2, chance: 95 }, zh: '冥府印记(2T)' },
        { eff: { type: 'bleed', dmg: 2, dur: 2, chance: 90 }, zh: '青铜撕裂(2×2T)' },
        { eff: { type: 'push', delta: 1, chance: 85 }, zh: '盾击后推1格' },
      ],
    },
    ancient_cradle: {
      prefixes: ['古篆', '玄甲', '青铜', '丹火', '剑冢', '兵俑'],
      suffixes: ['戈戟刺', '偃旗退', '战车冲', '蛊牙咬', '炉火跃', '连弩射'],
      tactics: [
        { eff: { type: 'burn', dmg: 2, dur: 2, chance: 90 }, zh: '丹火灼烧(2×2T)' },
        { eff: { type: 'debuff', stat: 'dmgPct', val: -10, dur: 2, chance: 90 }, zh: '卸力-10%伤害' },
        { eff: { type: 'selfBuff', stat: 'spd', val: 2, dur: 2 }, zh: '轻身+2速度' },
        { eff: { type: 'push', delta: 1, chance: 85 }, zh: '长戟推阵1格' },
      ],
    },
    celtic_mists: {
      prefixes: ['迷雾', '荆棘', '橡木', '古灵', '妖雾', '石环'],
      suffixes: ['荆棘刺', '雾隐退', '鹿角冲', '毒藤咬', '鬼火跃', '棘箭射'],
      tactics: [
        { eff: { type: 'blight', dmg: 2, dur: 2, chance: 90 }, zh: '毒藤侵蚀(2×2T)' },
        { eff: { type: 'debuff', stat: 'dodge', val: -7, dur: 2, chance: 90 }, zh: '缠绕-7闪避' },
        { eff: { type: 'pull', delta: -1, chance: 85 }, zh: '藤蔓拉近1格' },
        { eff: { type: 'torchDelta', val: -5 }, zh: '妖雾蔽光-5火把' },
      ],
    },
    yomi_hyakki: {
      prefixes: ['黄泉', '妖刀', '百鬼', '鬼火', '业障', '怨灵'],
      suffixes: ['拔刀刺', '鬼步退', '鬼车冲', '怨牙咬', '狐火跃', '符矢射'],
      tactics: [
        { eff: { type: 'bleed', dmg: 2, dur: 2, chance: 95 }, zh: '妖刃流血(2×2T)' },
        { eff: { type: 'burn', dmg: 2, dur: 2, chance: 90 }, zh: '鬼火灼烧(2×2T)' },
        { eff: { type: 'debuff', stat: 'spd', val: -2, dur: 2, chance: 90 }, zh: '怨念缚足-2速' },
        { eff: { type: 'torchDelta', val: -5 }, zh: '鬼吹灯-5光照' },
      ],
    },
    mesoamerica_eclipse: {
      prefixes: ['黑曜', '日蚀', '羽蛇', '血祭', '金字', '太阳'],
      suffixes: ['曜刃刺', '影潜退', '豹影冲', '蛇毒咬', '阳炎跃', '吹箭射'],
      tactics: [
        { eff: { type: 'bleed', dmg: 3, dur: 2, chance: 90 }, zh: '黑曜割伤(3×2T)' },
        { eff: { type: 'burn', dmg: 2, dur: 2, chance: 90 }, zh: '日蚀炙烤(2×2T)' },
        { eff: { type: 'debuff', stat: 'prot', val: -8, dur: 2, chance: 90 }, zh: '碎甲-8%' },
        { eff: { type: 'mark', dur: 2, chance: 95 }, zh: '献祭标记(2T)' },
      ],
    },
  };

  function hashStr(s) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function applyMonsterRegionDewater(monstersDb) {
    if (!monstersDb || typeof monstersDb !== 'object') {
      return { refactored: 0, cloneHitsRemaining: 0 };
    }
    let refactored = 0;
    const keys = Object.keys(monstersDb);
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      const m = monstersDb[k];
      if (!m || m.isBoss || !Array.isArray(m.skills)) continue;
      if (m.skills.some((s) => s && s.phaseReq === 2)) continue;
      const flavor = REGION_FLAVORS[m.region] || REGION_FLAVORS.yomi_hyakki;

      for (let j = 0; j < m.skills.length; j++) {
        const sk = m.skills[j];
        if (!sk || !CLONE_SKILL_NAMES.has(sk.name)) continue;

        const seed = hashStr(String(k) + ':' + String(sk.id || j) + ':' + sk.name);
        const pre = flavor.prefixes[seed % flavor.prefixes.length];
        const suf = flavor.suffixes[(seed >>> 3) % flavor.suffixes.length];
        const tac = flavor.tactics[(seed >>> 6) % flavor.tactics.length];

        const nextEffects = Array.isArray(sk.effects) ? sk.effects.map((e) => Object.assign({}, e)) : [];
        if (!nextEffects.some((e) => e && e.type === tac.eff.type)) {
          nextEffects.push(Object.assign({}, tac.eff));
        }

        // Gentle deterministic micro-variation within safe balance envelope
        const accDelta = (seed % 5) - 2; // -2..+2
        const critDelta = ((seed >>> 2) % 3) - 1; // -1..+1
        const nextSkill = Object.assign({}, sk, {
          name: pre + suf,
          acc: Math.max(70, Math.min(102, (sk.acc || 80) + accDelta)),
          crit: Math.max(2, Math.min(20, (sk.crit || 6) + critDelta)),
          effects: nextEffects,
          desc: (sk.desc ? String(sk.desc).replace(/。$/, '') + '；' : '') + '区域特性：' + tac.zh + '。',
        });
        m.skills[j] = nextSkill;
        refactored++;
      }
    }

    let cloneHitsRemaining = 0;
    for (let i = 0; i < keys.length; i++) {
      const m = monstersDb[keys[i]];
      if (!m || m.isBoss || !Array.isArray(m.skills)) continue;
      for (const s of m.skills) {
        if (s && CLONE_SKILL_NAMES.has(s.name)) cloneHitsRemaining++;
      }
    }
    return { refactored, cloneHitsRemaining };
  }

  const api = {
    CLONE_SKILL_NAMES: Array.from(CLONE_SKILL_NAMES),
    REGION_FLAVORS,
    applyMonsterRegionDewater,
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (global) {
    global.DDMonsterRegionDewater = api;
    if (global.DD_MONSTERS && !global.__DD_MONSTER_REGION_DEWATERED__) {
      global.__DD_MONSTER_REGION_DEWATERED__ = api.applyMonsterRegionDewater(global.DD_MONSTERS);
    }
  }
})(typeof window !== 'undefined' ? window : globalThis);

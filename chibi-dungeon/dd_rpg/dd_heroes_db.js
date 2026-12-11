// Auto-generated — Exact 15 User-Specified Heroes + DS 3 Q-Chibi Variants + 8 Degraded SD Workwear Variants
(function(global){
  'use strict';
  const DD_HEROES = [
  {
    "num": 1,
    "id": "ds_whale",
    "zh_name": "DS 鲸鱼女仆",
    "classZh": "苦修辅佐 · 献祭增幅",
    "modArchetype": "麻风改造·自我献祭转移增益型（招募时随机3款Q版造型）",
    "sprite": "../assets/dd_heroes/4k/ds_whale_v1.webp",
    "randomSprites": [
      {
        "id": "maid",
        "zh": "Q版经典女仆",
        "sprite": "../assets/dd_heroes/4k/ds_whale_v1.webp"
      },
      {
        "id": "winter1",
        "zh": "Q版冬装款A",
        "sprite": "../assets/dd_heroes/4k/ds_whale_v2.webp"
      },
      {
        "id": "winter2",
        "zh": "Q版冬装款B",
        "sprite": "../assets/dd_heroes/4k/ds_whale_v3.webp"
      }
    ],
    "canDegrade": false,
    "prefRanks": [
      1,
      2
    ],
    "stats": {
      "maxHp": 56,
      "dodge": 8,
      "prot": 16,
      "spd": 4,
      "deathblowResist": 75
    },
    "res": {
      "stun": 55,
      "blight": 45,
      "bleed": 45,
      "burn": 40,
      "debuff": 50,
      "move": 65
    },
    "fixedPassive": {
      "id": "ds_leper_radiance",
      "name": "深海奉献",
      "desc": "自身获得的增益 Buff 有 50% 效果同步辐射给全队；自身承受高额承伤压力换取队友极限增伤。"
    },
    "skills": [
      {
        "id": "ds_1",
        "name": "鲸尾断浪斩",
        "type": "melee",
        "fromRanks": [
          1,
          2
        ],
        "targetRanks": [
          1,
          2
        ],
        "targetScope": "single",
        "acc": 78,
        "dmgMin": 12,
        "dmgMax": 22,
        "crit": 12,
        "stress": 0,
        "effects": [
          {
            "type": "sunder",
            "dur": 3,
            "chance": 115
          },
          {
            "type": "buff",
            "stat": "dmgPct",
            "val": 15,
            "dur": 2
          }
        ],
        "desc": "麻风式高波动重劈，命中叠加破甲并激昂自身伤害。"
      },
      {
        "id": "ds_2",
        "name": "女仆苦行祝祷",
        "type": "buff",
        "fromRanks": [
          1,
          2,
          3
        ],
        "targetRanks": [
          1,
          2,
          3,
          4
        ],
        "targetScope": "all_allies",
        "acc": 100,
        "dmgMin": 0,
        "dmgMax": 0,
        "crit": 0,
        "stress": 0,
        "effects": [
          {
            "type": "buff",
            "stat": "dmgPct",
            "val": 28,
            "dur": 3
          },
          {
            "type": "buff",
            "stat": "acc",
            "val": 14,
            "dur": 3
          },
          {
            "type": "buff",
            "stat": "crit",
            "val": 8,
            "dur": 3
          }
        ],
        "desc": "核心增益：赋予全队 3 回合 +28% 伤害、+14 命中、+8% 暴击。",
        "cooldown": 3
      },
      {
        "id": "ds_3",
        "name": "深渊承苦",
        "type": "buff",
        "fromRanks": [
          1,
          2,
          3
        ],
        "targetRanks": [
          1,
          2,
          3,
          4
        ],
        "targetScope": "ally",
        "acc": 100,
        "dmgMin": 0,
        "dmgMax": 0,
        "crit": 0,
        "stress": 0,
        "effects": [
          {
            "type": "guard",
            "dur": 2
          },
          {
            "type": "cureDots",
            "val": true
          },
          {
            "type": "buff",
            "stat": "prot",
            "val": 22,
            "dur": 2
          }
        ],
        "desc": "替队友承担伤害、净化其流血/剧毒/灼烧并赋予高额护甲。",
        "cooldown": 2
      },
      {
        "id": "ds_4",
        "name": "潮汐净心茶会",
        "type": "heal",
        "fromRanks": [
          1,
          2,
          3,
          4
        ],
        "targetRanks": [
          1,
          2,
          3,
          4
        ],
        "targetScope": "self",
        "acc": 100,
        "dmgMin": 0,
        "dmgMax": 0,
        "crit": 0,
        "stress": 0,
        "effects": [
          {
            "type": "heal",
            "min": 18,
            "max": 26
          },
          {
            "type": "buff",
            "stat": "res_all",
            "val": 25,
            "dur": 3
          }
        ],
        "desc": "麻风经典自愈：大幅回复自身生命与压力，并提升全抗性。",
        "cooldown": 2
      },
      {
        "id": "ds_5",
        "name": "寒流鲸歌横扫",
        "type": "melee",
        "fromRanks": [
          1,
          2
        ],
        "targetRanks": [
          1,
          2
        ],
        "targetScope": "front2",
        "acc": 84,
        "dmgMin": 8,
        "dmgMax": 14,
        "crit": 8,
        "stress": 0,
        "effects": [
          {
            "type": "freeze",
            "dur": 2,
            "chance": 110
          },
          {
            "type": "push",
            "amount": 1,
            "chance": 105
          }
        ],
        "desc": "横扫前排双目标，附加「冻结」元素并击退阵型。",
        "cooldown": 1
      }
    ]
  },
  {
    "num": 2,
    "id": "gpt_dragon",
    "zh_name": "GPT 龙娘",
    "classZh": "前排 · 防御龙",
    "modArchetype": "重装龙盾·反击破甲灼烧前排（固定技能：龙息）",
    "sprite": "../assets/dd_heroes/4k/gpt_dragon.webp",
    "degradedSprite": "../assets/sprites/char_ds_work.webp",
    "canDegrade": true,
    "degradeChance": 0.14,
    "prefRanks": [
      1,
      2
    ],
    "stats": {
      "maxHp": 64,
      "dodge": 8,
      "prot": 24,
      "spd": 5,
      "deathblowResist": 78
    },
    "res": {
      "stun": 60,
      "blight": 45,
      "bleed": 55,
      "burn": 80,
      "debuff": 45,
      "move": 70
    },
    "fixedSkillId": "gpt_1",
    "fixedPassive": {
      "id": "gpt_dragonscale",
      "name": "白龙圣鳞",
      "desc": "自带高额基础护甲与 80% 灼烧抗性；固定掌握核心吐息「龙息」。"
    },
    "skills": [
      {
        "id": "gpt_1",
        "name": "【固定】白龙焚天龙息",
        "isFixed": true,
        "type": "ranged",
        "fromRanks": [
          1,
          2
        ],
        "targetRanks": [
          1,
          2,
          3
        ],
        "targetScope": "front2",
        "acc": 92,
        "dmgMin": 9,
        "dmgMax": 15,
        "crit": 12,
        "stress": 0,
        "effects": [
          {
            "type": "burn",
            "dmg": 4,
            "dur": 3,
            "chance": 130
          },
          {
            "type": "sunder",
            "dur": 3,
            "chance": 115
          },
          {
            "type": "torchDelta",
            "val": 12
          }
        ],
        "desc": "固定核心技：喷吐白金龙炎席卷前排，高额灼烧 + 破甲并引爆「熔甲穿刺」元素反应！"
      },
      {
        "id": "gpt_2",
        "name": "龙翼铁壁守护",
        "type": "buff",
        "fromRanks": [
          1,
          2,
          3
        ],
        "targetRanks": [
          1,
          2,
          3,
          4
        ],
        "targetScope": "ally",
        "acc": 100,
        "dmgMin": 0,
        "dmgMax": 0,
        "crit": 0,
        "stress": 0,
        "effects": [
          {
            "type": "guard",
            "dur": 2
          },
          {
            "type": "buff",
            "stat": "prot",
            "val": 25,
            "dur": 2
          },
          {
            "type": "riposte",
            "dur": 2,
            "dmgMod": 0.85
          }
        ],
        "desc": "张开龙翼守护队友，自身护甲 +25% 并进入龙爪反击架势。",
        "cooldown": 2
      },
      {
        "id": "gpt_3",
        "name": "裂地龙尾横扫",
        "type": "melee",
        "fromRanks": [
          1,
          2
        ],
        "targetRanks": [
          1,
          2
        ],
        "targetScope": "single",
        "acc": 90,
        "dmgMin": 9,
        "dmgMax": 14,
        "crit": 8,
        "stress": 0,
        "effects": [
          {
            "type": "stun",
            "chance": 125
          },
          {
            "type": "push",
            "amount": 2,
            "chance": 115
          }
        ],
        "desc": "重击前排将其震晕并击退 2 格。",
        "cooldown": 2
      },
      {
        "id": "gpt_4",
        "name": "龙威咆哮",
        "type": "buff",
        "fromRanks": [
          1,
          2,
          3
        ],
        "targetRanks": [
          1,
          2,
          3,
          4
        ],
        "targetScope": "all_allies",
        "acc": 100,
        "dmgMin": 0,
        "dmgMax": 0,
        "crit": 0,
        "stress": 0,
        "effects": [
          {
            "type": "buff",
            "stat": "prot",
            "val": 16,
            "dur": 3
          },
          {
            "type": "buff",
            "stat": "dmgPct",
            "val": 14,
            "dur": 3
          }
        ],
        "desc": "龙威鼓舞全队获得 +12% 护甲并舒缓 8 点压力。",
        "cooldown": 3
      },
      {
        "id": "gpt_5",
        "name": "黑曜逆鳞再生",
        "type": "heal",
        "fromRanks": [
          1,
          2,
          3,
          4
        ],
        "targetRanks": [
          1,
          2,
          3,
          4
        ],
        "targetScope": "self",
        "acc": 100,
        "dmgMin": 0,
        "dmgMax": 0,
        "crit": 0,
        "stress": 0,
        "effects": [
          {
            "type": "heal",
            "min": 12,
            "max": 18
          },
          {
            "type": "selfMove",
            "delta": -2
          },
          {
            "type": "buff",
            "stat": "prot",
            "val": 15,
            "dur": 2
          }
        ],
        "desc": "硬化龙鳞回复生命并冲回前排 1 号位。",
        "cooldown": 2
      }
    ],
    "degradedSkills": [
      {
        "id": "gpt_d1",
        "name": "敷衍爪击（降智）",
        "type": "melee",
        "fromRanks": [
          1,
          2
        ],
        "targetRanks": [
          1,
          2
        ],
        "targetScope": "single",
        "acc": 76,
        "dmgMin": 5,
        "dmgMax": 8,
        "crit": 2,
        "stress": 0,
        "effects": [],
        "desc": "降智弱化技：失去龙息，只能敷衍挥爪。"
      },
      {
        "id": "gpt_d2",
        "name": "安全帽抱头蹲防（降智）",
        "type": "buff",
        "fromRanks": [
          1,
          2,
          3,
          4
        ],
        "targetRanks": [
          1,
          2,
          3,
          4
        ],
        "targetScope": "self",
        "acc": 100,
        "dmgMin": 0,
        "dmgMax": 0,
        "crit": 0,
        "stress": 0,
        "effects": [
          {
            "type": "buff",
            "stat": "prot",
            "val": 12,
            "dur": 1
          }
        ],
        "desc": "降智弱化技：抱头缩在安全帽下获得 1 回合微弱护甲。"
      },
      {
        "id": "gpt_d3",
        "name": "呆滞尾拍（降智）",
        "type": "melee",
        "fromRanks": [
          1,
          2,
          3
        ],
        "targetRanks": [
          1,
          2
        ],
        "targetScope": "single",
        "acc": 72,
        "dmgMin": 4,
        "dmgMax": 7,
        "crit": 1,
        "stress": 0,
        "effects": [
          {
            "type": "selfMove",
            "delta": -1
          }
        ],
        "desc": "降智弱化技：迷糊前移并轻拍目标。"
      }
    ]
  },
  {
    "num": 3,
    "id": "claude_flame",
    "zh_name": "Claude 向日葵娘",
    "classZh": "火焰魔法师",
    "modArchetype": "禁忌烈焰·焚书引爆灼烧法师（固定技能：焚书）",
    "sprite": "../assets/dd_heroes/4k/claude_flame.webp",
    "degradedSprite": "../assets/sprites/char_ds_work.webp",
    "canDegrade": true,
    "degradeChance": 0.14,
    "prefRanks": [
      3,
      4
    ],
    "stats": {
      "maxHp": 48,
      "dodge": 17,
      "prot": 9,
      "spd": 8,
      "deathblowResist": 67
    },
    "res": {
      "stun": 35,
      "blight": 40,
      "bleed": 30,
      "burn": 90,
      "debuff": 55,
      "move": 30
    },
    "fixedSkillId": "cla_1",
    "fixedPassive": {
      "id": "cla_pyromancy",
      "name": "焚书余烬",
      "desc": "灼烧穿透 +25%；固定掌握核心技「焚书」，可烧毁敌方增益与尸体引发诅咒冥火。"
    },
    "skills": [
      {
        "id": "cla_1",
        "name": "【固定】焚书",
        "isFixed": true,
        "type": "ranged",
        "fromRanks": [
          2,
          3,
          4
        ],
        "targetRanks": [
          1,
          2,
          3,
          4
        ],
        "targetScope": "single",
        "acc": 96,
        "dmgMin": 9,
        "dmgMax": 14,
        "crit": 14,
        "stress": 0,
        "effects": [
          {
            "type": "burn",
            "dmg": 5,
            "dur": 3,
            "chance": 140
          },
          {
            "type": "curse",
            "dur": 3,
            "chance": 120
          },
          {
            "type": "clearCorpse",
            "val": true
          },
          {
            "type": "purgeBuffs",
            "val": true
          }
        ],
        "desc": "固定核心技：烧毁目标所有增益与尸体，施加 5 点灼烧 + 衰变诅咒，直接触发「诅咒冥火」反应！"
      },
      {
        "id": "cla_2",
        "name": "灰烬法典齐燃",
        "type": "ranged",
        "fromRanks": [
          3,
          4
        ],
        "targetRanks": [
          2,
          3,
          4
        ],
        "targetScope": "back2",
        "acc": 92,
        "dmgMin": 6,
        "dmgMax": 10,
        "crit": 10,
        "stress": 0,
        "effects": [
          {
            "type": "burn",
            "dmg": 4,
            "dur": 3,
            "chance": 125
          }
        ],
        "desc": "对敌方后排双目标投掷灰烬火雨，叠加高额灼烧。"
      },
      {
        "id": "cla_3",
        "name": "向日葵烈阳祭坛",
        "type": "ranged",
        "fromRanks": [
          2,
          3,
          4
        ],
        "targetRanks": [
          1,
          2,
          3,
          4
        ],
        "targetScope": "all",
        "acc": 88,
        "dmgMin": 5,
        "dmgMax": 8,
        "crit": 8,
        "stress": 0,
        "effects": [
          {
            "type": "burn",
            "dmg": 3,
            "dur": 3,
            "chance": 115
          },
          {
            "type": "torchDelta",
            "val": 22
          }
        ],
        "desc": "点燃全场并使火把光照 +22，驱散深渊黑暗。"
      },
      {
        "id": "cla_4",
        "name": "禁书爆燃引爆",
        "type": "ranged",
        "fromRanks": [
          2,
          3,
          4
        ],
        "targetRanks": [
          1,
          2,
          3,
          4
        ],
        "targetScope": "single",
        "acc": 95,
        "dmgMin": 7,
        "dmgMax": 11,
        "crit": 16,
        "stress": 0,
        "effects": [
          {
            "type": "detonateDot",
            "dotType": "burn",
            "mult": 1.8
          },
          {
            "type": "armorPierce",
            "val": true
          }
        ],
        "desc": "立即结算目标身上所有剩余灼烧层数并造成 1.8 倍无视护甲爆伤！",
        "cooldown": 1
      },
      {
        "id": "cla_5",
        "name": "余烬壁炉结界",
        "type": "buff",
        "fromRanks": [
          1,
          2,
          3,
          4
        ],
        "targetRanks": [
          1,
          2,
          3,
          4
        ],
        "targetScope": "ally",
        "acc": 100,
        "dmgMin": 0,
        "dmgMax": 0,
        "crit": 0,
        "stress": 0,
        "effects": [
          {
            "type": "heal",
            "min": 6,
            "max": 10
          },
          {
            "type": "stressHeal",
            "val": 10
          },
          {
            "type": "selfMove",
            "delta": 1
          }
        ],
        "desc": "温暖火光安抚队友生命与压力，自身后退至安全施法位。",
        "cooldown": 1
      }
    ],
    "degradedSkills": [
      {
        "id": "cla_d1",
        "name": "打火机火星（降智）",
        "type": "ranged",
        "fromRanks": [
          2,
          3,
          4
        ],
        "targetRanks": [
          1,
          2,
          3
        ],
        "targetScope": "single",
        "acc": 78,
        "dmgMin": 4,
        "dmgMax": 7,
        "crit": 3,
        "stress": 0,
        "effects": [
          {
            "type": "burn",
            "dmg": 1,
            "dur": 2,
            "chance": 70
          }
        ],
        "desc": "降智弱化技：失去焚书，只能擦出微弱火星。"
      },
      {
        "id": "cla_d2",
        "name": "抱歉无法回答（降智）",
        "type": "buff",
        "fromRanks": [
          1,
          2,
          3,
          4
        ],
        "targetRanks": [
          1,
          2,
          3,
          4
        ],
        "targetScope": "self",
        "acc": 100,
        "dmgMin": 0,
        "dmgMax": 0,
        "crit": 0,
        "stress": 0,
        "effects": [
          {
            "type": "buff",
            "stat": "dodge",
            "val": 8,
            "dur": 1
          }
        ],
        "desc": "降智弱化技：礼貌拒答并微微闪避。"
      }
    ]
  },
  {
    "num": 4,
    "id": "gemini_cat",
    "zh_name": "Gemini 星辰猫娘",
    "classZh": "神秘 · 盗贼",
    "modArchetype": "星界双影·分身连击潜行刺客（固定技能：分身）",
    "sprite": "../assets/dd_heroes/4k/gemini_cat.webp",
    "degradedSprite": "../assets/sprites/char_ds_work.webp",
    "canDegrade": true,
    "degradeChance": 0.14,
    "prefRanks": [
      2,
      3
    ],
    "stats": {
      "maxHp": 40,
      "dodge": 24,
      "prot": 5,
      "spd": 10,
      "deathblowResist": 67
    },
    "res": {
      "stun": 35,
      "blight": 40,
      "bleed": 40,
      "burn": 35,
      "debuff": 45,
      "move": 45
    },
    "fixedSkillId": "gem_1",
    "fixedPassive": {
      "id": "gem_twin_star",
      "name": "双子星影",
      "desc": "激活「分身」期间，所有单体攻击自动由分身追加一次 65% 伤害连击并独立触发元素附着！"
    },
    "skills": [
      {
        "id": "gem_1",
        "name": "【固定】星界分身",
        "isFixed": true,
        "type": "buff",
        "fromRanks": [
          1,
          2,
          3,
          4
        ],
        "targetRanks": [
          1,
          2,
          3,
          4
        ],
        "targetScope": "self",
        "acc": 100,
        "dmgMin": 0,
        "dmgMax": 0,
        "crit": 0,
        "stress": 0,
        "effects": [
          {
            "type": "cloneEcho",
            "dur": 3,
            "ratio": 0.65
          },
          {
            "type": "stealth",
            "dur": 2
          },
          {
            "type": "buff",
            "stat": "dodge",
            "val": 18,
            "dur": 3
          }
        ],
        "desc": "固定核心技：召唤双子镜像分身（3回合内每次攻击双重连击）并进入 2 回合潜行。"
      },
      {
        "id": "gem_2",
        "name": "虚空星刃背刺",
        "type": "melee",
        "fromRanks": [
          1,
          2,
          3
        ],
        "targetRanks": [
          1,
          2,
          3,
          4
        ],
        "targetScope": "single",
        "acc": 98,
        "dmgMin": 9,
        "dmgMax": 15,
        "crit": 20,
        "stress": 0,
        "effects": [
          {
            "type": "armorPierce",
            "val": true
          },
          {
            "type": "void",
            "dur": 3,
            "chance": 120
          },
          {
            "type": "bonusVsMarked",
            "val": 0.45
          }
        ],
        "desc": "无视护甲的星界背刺，附带「虚空」元素并对标记目标 +45% 伤害。"
      },
      {
        "id": "gem_3",
        "name": "星光妙手窃取",
        "type": "ranged",
        "fromRanks": [
          2,
          3,
          4
        ],
        "targetRanks": [
          1,
          2,
          3,
          4
        ],
        "targetScope": "single",
        "acc": 96,
        "dmgMin": 6,
        "dmgMax": 10,
        "crit": 14,
        "stress": 0,
        "effects": [
          {
            "type": "shock",
            "dur": 3,
            "chance": 120
          },
          {
            "type": "stealBuff",
            "val": true
          },
          {
            "type": "stealGold",
            "min": 25,
            "max": 60
          }
        ],
        "desc": "施加「感电」并偷取敌方增益效果与金币。"
      },
      {
        "id": "gem_4",
        "name": "星座瞬步穿梭",
        "type": "melee",
        "fromRanks": [
          1,
          2,
          3,
          4
        ],
        "targetRanks": [
          1,
          2,
          3
        ],
        "targetScope": "single",
        "acc": 94,
        "dmgMin": 8,
        "dmgMax": 13,
        "crit": 18,
        "stress": 0,
        "effects": [
          {
            "type": "selfMove",
            "delta": -2
          },
          {
            "type": "bleed",
            "dmg": 3,
            "dur": 3,
            "chance": 115
          }
        ],
        "desc": "高速前突 2 格切裂目标，叠加流血。",
        "cooldown": 1
      },
      {
        "id": "gem_5",
        "name": "维度星索陷阱",
        "type": "ranged",
        "fromRanks": [
          2,
          3,
          4
        ],
        "targetRanks": [
          2,
          3,
          4
        ],
        "targetScope": "single",
        "acc": 95,
        "dmgMin": 5,
        "dmgMax": 9,
        "crit": 10,
        "stress": 0,
        "effects": [
          {
            "type": "pull",
            "amount": 2,
            "chance": 125
          },
          {
            "type": "mark",
            "dur": 3,
            "chance": 140
          },
          {
            "type": "void",
            "dur": 3,
            "chance": 120
          }
        ],
        "desc": "将敌方后排拉至前排并打上虚空猎杀印记。",
        "cooldown": 1
      }
    ],
    "degradedSkills": [
      {
        "id": "gem_d1",
        "name": "猫爪轻挠（降智）",
        "type": "melee",
        "fromRanks": [
          1,
          2,
          3
        ],
        "targetRanks": [
          1,
          2
        ],
        "targetScope": "single",
        "acc": 78,
        "dmgMin": 4,
        "dmgMax": 7,
        "crit": 5,
        "stress": 0,
        "effects": [],
        "desc": "降智弱化技：失去分身，只能无力轻挠。"
      },
      {
        "id": "gem_d2",
        "name": "卡顿闪现（降智）",
        "type": "buff",
        "fromRanks": [
          1,
          2,
          3,
          4
        ],
        "targetRanks": [
          1,
          2,
          3,
          4
        ],
        "targetScope": "self",
        "acc": 100,
        "dmgMin": 0,
        "dmgMax": 0,
        "crit": 0,
        "stress": 0,
        "effects": [
          {
            "type": "selfMove",
            "delta": 1
          },
          {
            "type": "buff",
            "stat": "dodge",
            "val": 6,
            "dur": 1
          }
        ],
        "desc": "降智弱化技：原地卡顿后退一格。"
      }
    ]
  },
  {
    "num": 5,
    "id": "grok_vamp",
    "zh_name": "Grok 吸血鬼娘",
    "classZh": "吸血鬼 · 恶女",
    "modArchetype": "猩红庭院恶女·毒舌诅咒吸血狂战（固定技能：恶语）",
    "sprite": "../assets/dd_heroes/4k/grok_vamp.webp",
    "degradedSprite": "../assets/sprites/char_ds_work.webp",
    "canDegrade": true,
    "degradeChance": 0.14,
    "prefRanks": [
      1,
      2,
      3
    ],
    "stats": {
      "maxHp": 44,
      "dodge": 20,
      "prot": 6,
      "spd": 9,
      "deathblowResist": 70
    },
    "res": {
      "stun": 40,
      "blight": 50,
      "bleed": 85,
      "burn": 20,
      "debuff": 50,
      "move": 40
    },
    "fixedSkillId": "grk_1",
    "fixedPassive": {
      "id": "grk_crimson_queen",
      "name": "恶女嗜血",
      "desc": "攻击带「流血」或「衰变」的目标时暴击 +15% 并自动回复 15% 造成伤害的生命。"
    },
    "skills": [
      {
        "id": "grk_1",
        "name": "【固定】恶语",
        "isFixed": true,
        "type": "ranged",
        "fromRanks": [
          1,
          2,
          3,
          4
        ],
        "targetRanks": [
          1,
          2,
          3,
          4
        ],
        "targetScope": "single",
        "acc": 100,
        "dmgMin": 5,
        "dmgMax": 9,
        "crit": 14,
        "stress": 0,
        "effects": [
          {
            "type": "debuff",
            "stat": "prot",
            "val": -20,
            "dur": 3,
            "chance": 140
          },
          {
            "type": "debuff",
            "stat": "dodge",
            "val": -15,
            "dur": 3,
            "chance": 140
          },
          {
            "type": "mark",
            "dur": 3,
            "chance": 140
          },
          {
            "type": "buff",
            "stat": "dmgPct",
            "val": 25,
            "dur": 3
          }
        ],
        "desc": "固定核心技：极尽嘲讽的恶女毒舌，重创敌方护甲/闪避并施加「衰变」+标记，同时令自身伤害 +25%！"
      },
      {
        "id": "grk_2",
        "name": "猩红血牙啃噬",
        "type": "melee",
        "fromRanks": [
          1,
          2
        ],
        "targetRanks": [
          1,
          2
        ],
        "targetScope": "single",
        "acc": 94,
        "dmgMin": 10,
        "dmgMax": 16,
        "crit": 15,
        "stress": 0,
        "effects": [
          {
            "type": "lifesteal",
            "ratio": 0.65
          },
          {
            "type": "bleed",
            "dmg": 4,
            "dur": 3,
            "chance": 130
          }
        ],
        "desc": "吸血鬼核心输出：撕咬目标吸取 65% 生命并施加高额流血。"
      },
      {
        "id": "grk_3",
        "name": "蝙蝠血幕狂宴",
        "type": "ranged",
        "fromRanks": [
          2,
          3
        ],
        "targetRanks": [
          1,
          2,
          3,
          4
        ],
        "targetScope": "all",
        "acc": 88,
        "dmgMin": 5,
        "dmgMax": 8,
        "crit": 10,
        "stress": 0,
        "effects": [
          {
            "type": "bleed",
            "dmg": 3,
            "dur": 3,
            "chance": 115
          },
          {
            "type": "lifesteal",
            "ratio": 0.35
          }
        ],
        "desc": "召唤猩红蝠群席卷敌方全体，附加流血并群体吸血。"
      },
      {
        "id": "grk_4",
        "name": "鲜血狂渴变身",
        "type": "buff",
        "fromRanks": [
          1,
          2,
          3,
          4
        ],
        "targetRanks": [
          1,
          2,
          3,
          4
        ],
        "targetScope": "self",
        "acc": 100,
        "dmgMin": 0,
        "dmgMax": 0,
        "crit": 0,
        "stress": 0,
        "effects": [
          {
            "type": "buff",
            "stat": "dmgPct",
            "val": 40,
            "dur": 3
          },
          {
            "type": "buff",
            "stat": "spd",
            "val": 4,
            "dur": 3
          },
          {
            "type": "riposte",
            "dur": 2,
            "dmgMod": 0.9
          }
        ],
        "desc": "进入猩红狂渴姿态：伤害 +40%、速度 +4 并开启反击！",
        "cooldown": 2
      },
      {
        "id": "grk_5",
        "name": "虐杀处决盛宴",
        "type": "melee",
        "fromRanks": [
          1,
          2,
          3
        ],
        "targetRanks": [
          1,
          2,
          3
        ],
        "targetScope": "single",
        "acc": 96,
        "dmgMin": 11,
        "dmgMax": 18,
        "crit": 22,
        "stress": 0,
        "effects": [
          {
            "type": "detonateDot",
            "kind": "bleed",
            "mult": 1.5
          },
          {
            "type": "lifesteal",
            "pct": 0.45
          }
        ],
        "desc": "对标记/衰变目标造成 +60% 破甲处决伤害并愉悦减压。",
        "cooldown": 2
      }
    ],
    "degradedSkills": [
      {
        "id": "grk_d1",
        "name": "阴阳怪气（降智）",
        "type": "ranged",
        "fromRanks": [
          1,
          2,
          3,
          4
        ],
        "targetRanks": [
          1,
          2,
          3
        ],
        "targetScope": "single",
        "acc": 75,
        "dmgMin": 3,
        "dmgMax": 6,
        "crit": 3,
        "stress": 0,
        "effects": [
          {
            "type": "debuff",
            "stat": "dodge",
            "val": -5,
            "dur": 1,
            "chance": 75
          }
        ],
        "desc": "降智弱化技：失去恶语，只剩无力吐槽。"
      },
      {
        "id": "grk_d2",
        "name": "假牙轻咬（降智）",
        "type": "melee",
        "fromRanks": [
          1,
          2
        ],
        "targetRanks": [
          1,
          2
        ],
        "targetScope": "single",
        "acc": 78,
        "dmgMin": 4,
        "dmgMax": 7,
        "crit": 4,
        "stress": 0,
        "effects": [
          {
            "type": "lifesteal",
            "ratio": 0.2
          }
        ],
        "desc": "降智弱化技：咬不动护甲，微量回血。"
      }
    ]
  },
  {
    "num": 6,
    "id": "sd_seed",
    "zh_name": "SD 豆包娘",
    "classZh": "异常 · 控制",
    "modArchetype": "元素反应发动机·多异常传染与强控大师",
    "sprite": "../assets/dd_heroes/4k/sd_seed.webp",
    "canDegrade": false,
    "prefRanks": [
      2,
      3,
      4
    ],
    "stats": {
      "maxHp": 40,
      "dodge": 16,
      "prot": 6,
      "spd": 9,
      "deathblowResist": 67
    },
    "res": {
      "stun": 45,
      "blight": 65,
      "bleed": 40,
      "burn": 45,
      "debuff": 70,
      "move": 40
    },
    "fixedPassive": {
      "id": "sd_catalyst",
      "name": "元素催化器",
      "desc": "触发「元素反应」时额外造成 +35% 反应伤害，并擅长一键铺满多元素触发 48 种终极三角共鸣！"
    },
    "skills": [
      {
        "id": "sd_1",
        "name": "三元异常爆弹",
        "type": "ranged",
        "fromRanks": [
          2,
          3,
          4
        ],
        "targetRanks": [
          1,
          2,
          3,
          4
        ],
        "targetScope": "single",
        "acc": 96,
        "dmgMin": 6,
        "dmgMax": 10,
        "crit": 10,
        "stress": 0,
        "effects": [
          {
            "type": "shock",
            "dur": 3,
            "chance": 130
          },
          {
            "type": "freeze",
            "dur": 3,
            "chance": 125
          },
          {
            "type": "blight",
            "dmg": 3,
            "dur": 3,
            "chance": 125
          }
        ],
        "desc": "同时倾泻「感电 + 冻结 + 剧毒」，单技能即可直接引爆三异常元素反应！"
      },
      {
        "id": "sd_2",
        "name": "神经毒素瘫痪网",
        "type": "ranged",
        "fromRanks": [
          2,
          3,
          4
        ],
        "targetRanks": [
          2,
          3,
          4
        ],
        "targetScope": "back2",
        "acc": 95,
        "dmgMin": 4,
        "dmgMax": 7,
        "crit": 6,
        "stress": 0,
        "effects": [
          {
            "type": "stun",
            "chance": 135
          },
          {
            "type": "blight",
            "dmg": 4,
            "dur": 3,
            "chance": 130
          }
        ],
        "desc": "强控敌方后排双人：超高概率眩晕 + 4 点剧毒枯萎。",
        "cooldown": 2
      },
      {
        "id": "sd_3",
        "name": "异常瘟疫扩散",
        "type": "ranged",
        "fromRanks": [
          2,
          3,
          4
        ],
        "targetRanks": [
          1,
          2,
          3,
          4
        ],
        "targetScope": "all",
        "acc": 94,
        "dmgMin": 3,
        "dmgMax": 6,
        "crit": 5,
        "stress": 0,
        "effects": [
          {
            "type": "spreadElements",
            "val": true
          },
          {
            "type": "curse",
            "dur": 3,
            "chance": 115
          }
        ],
        "desc": "核心控制技：将敌方主目标的元素异常扩散至全体敌人并附加「衰变」，引发连锁元素核爆！"
      },
      {
        "id": "sd_4",
        "name": "相位混乱手雷",
        "type": "ranged",
        "fromRanks": [
          1,
          2,
          3,
          4
        ],
        "targetRanks": [
          1,
          2,
          3,
          4
        ],
        "targetScope": "all",
        "acc": 92,
        "dmgMin": 4,
        "dmgMax": 7,
        "crit": 6,
        "stress": 0,
        "effects": [
          {
            "type": "shuffle",
            "chance": 130
          },
          {
            "type": "void",
            "dur": 3,
            "chance": 120
          },
          {
            "type": "debuff",
            "stat": "spd",
            "val": -4,
            "dur": 2,
            "chance": 120
          }
        ],
        "desc": "强制打乱敌方全体站位、施加「虚空」并全体大幅减速。",
        "cooldown": 1
      },
      {
        "id": "sd_5",
        "name": "过载催化引爆",
        "type": "ranged",
        "fromRanks": [
          2,
          3,
          4
        ],
        "targetRanks": [
          1,
          2,
          3,
          4
        ],
        "targetScope": "single",
        "acc": 98,
        "dmgMin": 8,
        "dmgMax": 12,
        "crit": 14,
        "stress": 0,
        "effects": [
          {
            "type": "burn",
            "dmg": 3,
            "dur": 3,
            "chance": 130
          },
          {
            "type": "sunder",
            "dur": 3,
            "chance": 130
          },
          {
            "type": "armorPierce",
            "val": true
          }
        ],
        "desc": "补齐灼烧与破甲触发反应收尾，无视护甲重创控制目标。",
        "cooldown": 1
      }
    ]
  },
  {
    "num": 7,
    "id": "minimax_conch",
    "zh_name": "MiniMax 海螺娘",
    "classZh": "减压 · 辅助",
    "modArchetype": "全屏共鸣歌姬（固定机制：所有技能对全体生效）",
    "sprite": "../assets/dd_heroes/4k/minimax_conch.webp",
    "degradedSprite": "../assets/sprites/char_ds_work.webp",
    "canDegrade": true,
    "degradeChance": 0.14,
    "prefRanks": [
      3,
      4
    ],
    "stats": {
      "maxHp": 40,
      "dodge": 16,
      "prot": 8,
      "spd": 8,
      "deathblowResist": 72
    },
    "res": {
      "stun": 40,
      "blight": 50,
      "bleed": 45,
      "burn": 50,
      "debuff": 65,
      "move": 40
    },
    "fixedSkillId": "mmx_passive",
    "fixedPassive": {
      "id": "mmx_all_target",
      "name": "【固定】海螺全域共鸣",
      "desc": "固定被动：所有 5 个技能天然强制对全体友军或全体敌人同时生效！"
    },
    "skills": [
      {
        "id": "mmx_1",
        "name": "【全体】潮汐安魂摇篮曲",
        "isFixed": true,
        "type": "heal",
        "fromRanks": [
          2,
          3,
          4
        ],
        "targetRanks": [
          1,
          2,
          3,
          4
        ],
        "targetScope": "all_allies",
        "acc": 100,
        "dmgMin": 0,
        "dmgMax": 0,
        "crit": 0,
        "stress": 0,
        "effects": [
          {
            "type": "stressHeal",
            "val": 14
          },
          {
            "type": "buff",
            "stat": "res_debuff",
            "val": 20,
            "dur": 3
          }
        ],
        "desc": "核心减压：立刻为全体 4 名英雄降低 14 点压力并提升抗性！"
      },
      {
        "id": "mmx_2",
        "name": "【全体】珍珠圣泉潮涌",
        "type": "heal",
        "fromRanks": [
          2,
          3,
          4
        ],
        "targetRanks": [
          1,
          2,
          3,
          4
        ],
        "targetScope": "all_allies",
        "acc": 100,
        "dmgMin": 0,
        "dmgMax": 0,
        "crit": 0,
        "stress": 0,
        "effects": [
          {
            "type": "heal",
            "min": 6,
            "max": 10
          },
          {
            "type": "cureDots",
            "val": true
          }
        ],
        "desc": "群体治疗全体队友并一键净化全队流血/剧毒/灼烧！",
        "cooldown": 3
      },
      {
        "id": "mmx_3",
        "name": "【全体】深海和声加速",
        "type": "buff",
        "fromRanks": [
          1,
          2,
          3,
          4
        ],
        "targetRanks": [
          1,
          2,
          3,
          4
        ],
        "targetScope": "all_allies",
        "acc": 100,
        "dmgMin": 0,
        "dmgMax": 0,
        "crit": 0,
        "stress": 0,
        "effects": [
          {
            "type": "buff",
            "stat": "spd",
            "val": 4,
            "dur": 3
          },
          {
            "type": "buff",
            "stat": "acc",
            "val": 12,
            "dur": 3
          },
          {
            "type": "buff",
            "stat": "crit",
            "val": 8,
            "dur": 3
          }
        ],
        "desc": "全队 3 回合速度 +4、命中 +12、暴击 +8%。",
        "cooldown": 3
      },
      {
        "id": "mmx_4",
        "name": "【全体】海妖寒潮回响",
        "type": "ranged",
        "fromRanks": [
          2,
          3,
          4
        ],
        "targetRanks": [
          1,
          2,
          3,
          4
        ],
        "targetScope": "all",
        "acc": 92,
        "dmgMin": 4,
        "dmgMax": 7,
        "crit": 6,
        "stress": 0,
        "effects": [
          {
            "type": "shock",
            "dur": 2,
            "chance": 115
          },
          {
            "type": "debuff",
            "stat": "spd",
            "val": -3,
            "dur": 2,
            "chance": 115
          }
        ],
        "desc": "音波席卷全体敌人，施加「冻结」并降低全体敌速。",
        "cooldown": 1
      },
      {
        "id": "mmx_5",
        "name": "【全体】回声贝壳护盾",
        "type": "buff",
        "fromRanks": [
          1,
          2,
          3,
          4
        ],
        "targetRanks": [
          1,
          2,
          3,
          4
        ],
        "targetScope": "all_allies",
        "acc": 100,
        "dmgMin": 0,
        "dmgMax": 0,
        "crit": 0,
        "stress": 0,
        "effects": [
          {
            "type": "buff",
            "stat": "prot",
            "val": 16,
            "dur": 3
          },
          {
            "type": "buff",
            "stat": "dodge",
            "val": 10,
            "dur": 3
          },
          {
            "type": "torchDelta",
            "val": 12
          }
        ],
        "desc": "为全体英雄撑起海螺结界（护甲 +16%、闪避 +10）并提亮火把。",
        "cooldown": 3
      }
    ],
    "degradedSkills": [
      {
        "id": "mmx_d1",
        "name": "跑调哼唱（降智）",
        "type": "heal",
        "fromRanks": [
          2,
          3,
          4
        ],
        "targetRanks": [
          1,
          2,
          3,
          4
        ],
        "targetScope": "ally",
        "acc": 100,
        "dmgMin": 0,
        "dmgMax": 0,
        "crit": 0,
        "stress": 0,
        "effects": [
          {
            "type": "stressHeal",
            "val": 5
          }
        ],
        "desc": "降智弱化技：失去全体生效被动，只能单体微弱减压 5 点。"
      },
      {
        "id": "mmx_d2",
        "name": "漏水海螺（降智）",
        "type": "heal",
        "fromRanks": [
          1,
          2,
          3,
          4
        ],
        "targetRanks": [
          1,
          2,
          3,
          4
        ],
        "targetScope": "ally",
        "acc": 100,
        "dmgMin": 0,
        "dmgMax": 0,
        "crit": 0,
        "stress": 0,
        "effects": [
          {
            "type": "heal",
            "min": 2,
            "max": 4
          }
        ],
        "desc": "降智弱化技：只能给单个队友滴几滴水。"
      }
    ]
  },
  {
    "num": 8,
    "id": "kimi_moon",
    "zh_name": "Kimi 月亮女仆",
    "classZh": "远程 · 赏金",
    "modArchetype": "月影赏金猎人·击杀爆金币破甲狙击（固定：击杀额外金币）",
    "sprite": "../assets/dd_heroes/4k/kimi_moon.webp",
    "degradedSprite": "../assets/sprites/char_ds_work.webp",
    "canDegrade": true,
    "degradeChance": 0.14,
    "prefRanks": [
      3,
      4
    ],
    "stats": {
      "maxHp": 42,
      "dodge": 18,
      "prot": 6,
      "spd": 8,
      "deathblowResist": 67
    },
    "res": {
      "stun": 35,
      "blight": 40,
      "bleed": 40,
      "burn": 40,
      "debuff": 45,
      "move": 40
    },
    "fixedSkillId": "kim_passive",
    "fixedPassive": {
      "id": "kim_bounty_gold",
      "name": "【固定】月神赏金契约",
      "desc": "固定被动：由 Kimi 击杀任何敌人时，必定额外掉落 +80% 金币（Boss 击杀额外 +200 金币与双倍装备掉率）！"
    },
    "skills": [
      {
        "id": "kim_1",
        "name": "【固定】赏金月轮狙杀",
        "isFixed": true,
        "type": "ranged",
        "fromRanks": [
          2,
          3,
          4
        ],
        "targetRanks": [
          1,
          2,
          3,
          4
        ],
        "targetScope": "single",
        "acc": 98,
        "dmgMin": 11,
        "dmgMax": 18,
        "crit": 20,
        "stress": 0,
        "effects": [
          {
            "type": "bonusVsMarked",
            "val": 0.65
          },
          {
            "type": "killGoldBonus",
            "val": 120
          },
          {
            "type": "armorPierce",
            "val": true
          }
        ],
        "desc": "固定赏金核心技：无视护甲精准狙杀，对标记目标 +65% 伤害，击杀额外爆 120 金币！"
      },
      {
        "id": "kim_2",
        "name": "银月悬赏印记",
        "type": "ranged",
        "fromRanks": [
          2,
          3,
          4
        ],
        "targetRanks": [
          1,
          2,
          3,
          4
        ],
        "targetScope": "single",
        "acc": 100,
        "dmgMin": 4,
        "dmgMax": 6,
        "crit": 8,
        "stress": 0,
        "effects": [
          {
            "type": "mark",
            "dur": 4,
            "chance": 160
          },
          {
            "type": "sunder",
            "dur": 3,
            "chance": 140
          },
          {
            "type": "debuff",
            "stat": "prot",
            "val": -25,
            "dur": 3,
            "chance": 140
          },
          {
            "type": "deStealth",
            "val": true
          }
        ],
        "desc": "解除潜行、撕碎 25% 护甲并挂上 4 回合高额悬赏标记。"
      },
      {
        "id": "kim_3",
        "name": "新月弹幕齐射",
        "type": "ranged",
        "fromRanks": [
          3,
          4
        ],
        "targetRanks": [
          2,
          3,
          4
        ],
        "targetScope": "back2",
        "acc": 93,
        "dmgMin": 7,
        "dmgMax": 12,
        "crit": 14,
        "stress": 0,
        "effects": [
          {
            "type": "shock",
            "dur": 3,
            "chance": 115
          },
          {
            "type": "bleed",
            "dmg": 3,
            "dur": 3,
            "chance": 110
          }
        ],
        "desc": "压制敌方后排双目标，附加「感电」与「流血」触发猩红电刑！"
      },
      {
        "id": "kim_4",
        "name": "月光信号照明弹",
        "type": "ranged",
        "fromRanks": [
          1,
          2,
          3,
          4
        ],
        "targetRanks": [
          1,
          2,
          3,
          4
        ],
        "targetScope": "all",
        "acc": 94,
        "dmgMin": 3,
        "dmgMax": 5,
        "crit": 6,
        "stress": 0,
        "effects": [
          {
            "type": "torchDelta",
            "val": 28
          },
          {
            "type": "deStealth",
            "val": true
          },
          {
            "type": "debuff",
            "stat": "dodge",
            "val": -12,
            "dur": 3,
            "chance": 120
          }
        ],
        "desc": "照亮全场（光照 +28），驱散所有潜行并降低全体敌方闪避。",
        "cooldown": 1
      },
      {
        "id": "kim_5",
        "name": "女仆撤步钩锁",
        "type": "ranged",
        "fromRanks": [
          1,
          2
        ],
        "targetRanks": [
          1,
          2,
          3
        ],
        "targetScope": "single",
        "acc": 92,
        "dmgMin": 7,
        "dmgMax": 11,
        "crit": 12,
        "stress": 0,
        "effects": [
          {
            "type": "selfMove",
            "delta": 2
          },
          {
            "type": "stun",
            "chance": 110
          }
        ],
        "desc": "被拉到前排时眩晕敌人并优雅后撤 2 格重返狙击位。",
        "cooldown": 2
      }
    ],
    "degradedSkills": [
      {
        "id": "kim_d1",
        "name": "长文本丢包射击（降智）",
        "type": "ranged",
        "fromRanks": [
          3,
          4
        ],
        "targetRanks": [
          1,
          2,
          3
        ],
        "targetScope": "single",
        "acc": 72,
        "dmgMin": 4,
        "dmgMax": 8,
        "crit": 4,
        "stress": 0,
        "effects": [],
        "desc": "降智弱化技：失去赏金金币被动，射击频繁脱靶。"
      },
      {
        "id": "kim_d2",
        "name": "忘带子弹（降智）",
        "type": "buff",
        "fromRanks": [
          1,
          2,
          3,
          4
        ],
        "targetRanks": [
          1,
          2,
          3,
          4
        ],
        "targetScope": "self",
        "acc": 100,
        "dmgMin": 0,
        "dmgMax": 0,
        "crit": 0,
        "stress": 0,
        "effects": [
          {
            "type": "selfMove",
            "delta": 1
          }
        ],
        "desc": "降智弱化技：尴尬后退一格装填。"
      }
    ]
  },
  {
    "num": 9,
    "id": "glm_fox",
    "zh_name": "智谱 GLM 狐娘",
    "classZh": "学者 · 低亮加成",
    "modArchetype": "暗火狐狸学者·无火战神与被动偷窃（固定：偷窃被动）",
    "sprite": "../assets/dd_heroes/4k/glm_fox.webp",
    "degradedSprite": "../assets/sprites/char_ds_work.webp",
    "canDegrade": true,
    "degradeChance": 0.14,
    "prefRanks": [
      2,
      3,
      4
    ],
    "stats": {
      "maxHp": 45,
      "dodge": 22,
      "prot": 9,
      "spd": 9,
      "deathblowResist": 67
    },
    "res": {
      "stun": 35,
      "blight": 45,
      "bleed": 35,
      "burn": 60,
      "debuff": 65,
      "move": 45
    },
    "fixedSkillId": "glm_passive",
    "fixedPassive": {
      "id": "glm_fox_steal",
      "name": "【固定】九尾窃术 · 暗夜学者",
      "desc": "固定被动：每次命中敌人有 50% 概率偷取金币/补给并窃取敌方 1 层正面增益；且光照越低越强（光照≤50 时伤害 +30%/暴击 +15%，光照≤25 时伤害 +50%/暴击 +25%/闪避 +15）！"
    },
    "skills": [
      {
        "id": "glm_1",
        "name": "暗夜狐火论文",
        "type": "ranged",
        "fromRanks": [
          2,
          3,
          4
        ],
        "targetRanks": [
          1,
          2,
          3,
          4
        ],
        "targetScope": "single",
        "acc": 95,
        "dmgMin": 8,
        "dmgMax": 13,
        "crit": 16,
        "stress": 0,
        "effects": [
          {
            "type": "burn",
            "dmg": 4,
            "dur": 3,
            "chance": 125
          },
          {
            "type": "curse",
            "dur": 3,
            "chance": 120
          },
          {
            "type": "torchDelta",
            "val": -12
          },
          {
            "type": "stealGold",
            "min": 30,
            "max": 70
          }
        ],
        "desc": "熄灭 12 点光照激活低亮加成，施加狐火灼烧与衰变并顺手行窃。"
      },
      {
        "id": "glm_2",
        "name": "熄灯学术讲座",
        "type": "ranged",
        "fromRanks": [
          2,
          3,
          4
        ],
        "targetRanks": [
          1,
          2,
          3,
          4
        ],
        "targetScope": "all",
        "acc": 92,
        "dmgMin": 5,
        "dmgMax": 9,
        "crit": 12,
        "stress": 0,
        "effects": [
          {
            "type": "torchDelta",
            "val": -25
          },
          {
            "type": "void",
            "dur": 3,
            "chance": 120
          },
          {
            "type": "debuff",
            "stat": "acc",
            "val": -12,
            "dur": 2,
            "chance": 120
          }
        ],
        "desc": "主动大幅压低光照（-25），令敌方陷入致盲与「虚空」并触发己方无火爆发！"
      },
      {
        "id": "glm_3",
        "name": "九尾秘典窃魂",
        "type": "ranged",
        "fromRanks": [
          2,
          3,
          4
        ],
        "targetRanks": [
          1,
          2,
          3,
          4
        ],
        "targetScope": "single",
        "acc": 98,
        "dmgMin": 9,
        "dmgMax": 15,
        "crit": 18,
        "stress": 0,
        "effects": [
          {
            "type": "stealBuff",
            "val": true
          },
          {
            "type": "stealGold",
            "min": 45,
            "max": 95
          },
          {
            "type": "armorPierce",
            "val": true
          }
        ],
        "desc": "强行窃取敌方增益与大量财宝，低亮下打出惊人破甲暴击。"
      },
      {
        "id": "glm_4",
        "name": "幽影狐雾幻境",
        "type": "buff",
        "fromRanks": [
          1,
          2,
          3,
          4
        ],
        "targetRanks": [
          1,
          2,
          3,
          4
        ],
        "targetScope": "all_allies",
        "acc": 100,
        "dmgMin": 0,
        "dmgMax": 0,
        "crit": 0,
        "stress": 0,
        "effects": [
          {
            "type": "buff",
            "stat": "dodge",
            "val": 16,
            "dur": 3
          },
          {
            "type": "buff",
            "stat": "crit",
            "val": 10,
            "dur": 3
          },
          {
            "type": "torchDelta",
            "val": -10
          }
        ],
        "desc": "降下暗影狐雾保护全队（闪避 +16、暴击 +10%）。",
        "cooldown": 3
      },
      {
        "id": "glm_5",
        "name": "寒霜狐尾扫击",
        "type": "melee",
        "fromRanks": [
          1,
          2,
          3
        ],
        "targetRanks": [
          1,
          2
        ],
        "targetScope": "front2",
        "acc": 92,
        "dmgMin": 6,
        "dmgMax": 11,
        "crit": 12,
        "stress": 0,
        "effects": [
          {
            "type": "freeze",
            "dur": 2,
            "chance": 120
          },
          {
            "type": "selfMove",
            "delta": 1
          }
        ],
        "desc": "近身冻结前排双敌并灵巧后退一格。",
        "cooldown": 1
      }
    ],
    "degradedSkills": [
      {
        "id": "glm_d1",
        "name": "眼镜起雾（降智）",
        "type": "ranged",
        "fromRanks": [
          2,
          3,
          4
        ],
        "targetRanks": [
          1,
          2,
          3
        ],
        "targetScope": "single",
        "acc": 70,
        "dmgMin": 4,
        "dmgMax": 6,
        "crit": 3,
        "stress": 0,
        "effects": [],
        "desc": "降智弱化技：失去偷窃被动与低亮加成，看不清目标。"
      },
      {
        "id": "glm_d2",
        "name": "慌忙翻笔记（降智）",
        "type": "buff",
        "fromRanks": [
          1,
          2,
          3,
          4
        ],
        "targetRanks": [
          1,
          2,
          3,
          4
        ],
        "targetScope": "self",
        "acc": 100,
        "dmgMin": 0,
        "dmgMax": 0,
        "crit": 0,
        "stress": 0,
        "effects": [
          {
            "type": "buff",
            "stat": "dodge",
            "val": 5,
            "dur": 1
          }
        ],
        "desc": "降智弱化技：手忙脚乱翻书，微弱闪避。"
      }
    ]
  },
  {
    "num": 10,
    "id": "qwen_summon",
    "zh_name": "通义千问 Qwen",
    "classZh": "召唤师",
    "modArchetype": "灵阵机群指挥官（固定技能：召唤数量 +2）",
    "sprite": "../assets/dd_heroes/4k/qwen_summon.webp",
    "degradedSprite": "../assets/sprites/char_ds_work.webp",
    "canDegrade": true,
    "degradeChance": 0.14,
    "prefRanks": [
      3,
      4
    ],
    "stats": {
      "maxHp": 38,
      "dodge": 14,
      "prot": 8,
      "spd": 7,
      "deathblowResist": 67
    },
    "res": {
      "stun": 40,
      "blight": 45,
      "bleed": 35,
      "burn": 45,
      "debuff": 55,
      "move": 40
    },
    "fixedSkillId": "qwn_1",
    "fixedPassive": {
      "id": "qwn_plus2",
      "name": "【固定】千问蜂群扩展 (+2)",
      "desc": "固定被动：所有召唤类技能额外 +2 个召唤物（基础 1 个变为 3 个灵体机蜂，上限 6 个），每回合自动集火齐射并附着感电/灼烧/冻结！"
    },
    "skills": [
      {
        "id": "qwn_1",
        "name": "【固定】千问灵阵召唤 (+2)",
        "isFixed": true,
        "type": "buff",
        "fromRanks": [
          2,
          3,
          4
        ],
        "targetRanks": [
          1,
          2,
          3,
          4
        ],
        "targetScope": "self",
        "acc": 100,
        "dmgMin": 0,
        "dmgMax": 0,
        "crit": 0,
        "stress": 0,
        "effects": [
          {
            "type": "summon",
            "count": 3,
            "power": 5,
            "elem": "shock"
          },
          {
            "type": "buff",
            "stat": "prot",
            "val": 10,
            "dur": 2
          }
        ],
        "desc": "固定核心技：受被动加成一次性召唤 3 台元素灵体机蜂，每回合自动轰击敌人并施加感电！"
      },
      {
        "id": "qwn_2",
        "name": "机群集火指令",
        "type": "ranged",
        "fromRanks": [
          2,
          3,
          4
        ],
        "targetRanks": [
          1,
          2,
          3,
          4
        ],
        "targetScope": "single",
        "acc": 96,
        "dmgMin": 5,
        "dmgMax": 8,
        "crit": 12,
        "stress": 0,
        "effects": [
          {
            "type": "summonBarrage",
            "dmgPerSummon": 5
          },
          {
            "type": "mark",
            "dur": 3,
            "chance": 130
          }
        ],
        "desc": "命令所有在场召唤物立即齐射目标（每个召唤物额外 +5 伤害）并施加标记！"
      },
      {
        "id": "qwn_3",
        "name": "冰火哨兵部署 (+2)",
        "type": "buff",
        "fromRanks": [
          2,
          3,
          4
        ],
        "targetRanks": [
          1,
          2,
          3,
          4
        ],
        "targetScope": "self",
        "acc": 100,
        "dmgMin": 0,
        "dmgMax": 0,
        "crit": 0,
        "stress": 0,
        "effects": [
          {
            "type": "summon",
            "count": 3,
            "power": 6,
            "elem": "burn"
          },
          {
            "type": "buff",
            "stat": "dmgPct",
            "val": 15,
            "dur": 3
          }
        ],
        "desc": "额外召唤 3 台烈焰哨兵，与感电机蜂交替自动触发「超载等离子爆」！",
        "cooldown": 1
      },
      {
        "id": "qwn_4",
        "name": "灵阵超频护盾",
        "type": "buff",
        "fromRanks": [
          1,
          2,
          3,
          4
        ],
        "targetRanks": [
          1,
          2,
          3,
          4
        ],
        "targetScope": "all_allies",
        "acc": 100,
        "dmgMin": 0,
        "dmgMax": 0,
        "crit": 0,
        "stress": 0,
        "effects": [
          {
            "type": "buff",
            "stat": "prot",
            "val": 14,
            "dur": 2
          },
          {
            "type": "heal",
            "min": 4,
            "max": 7
          }
        ],
        "desc": "展开机群护盾回复全队生命并提升护甲。",
        "cooldown": 3
      },
      {
        "id": "qwn_5",
        "name": "蜂群过载自毁核爆",
        "type": "ranged",
        "fromRanks": [
          1,
          2,
          3,
          4
        ],
        "targetRanks": [
          1,
          2,
          3,
          4
        ],
        "targetScope": "all",
        "acc": 95,
        "dmgMin": 6,
        "dmgMax": 10,
        "crit": 15,
        "stress": 0,
        "effects": [
          {
            "type": "detonateSummons",
            "dmgPerSummon": 7
          },
          {
            "type": "void",
            "dur": 3,
            "chance": 125
          }
        ],
        "desc": "引爆场上所有召唤物对全体敌人造成毁灭性虚空核爆（每个召唤物 +7 全屏伤害）！",
        "cooldown": 1
      }
    ],
    "degradedSkills": [
      {
        "id": "qwn_d1",
        "name": "残次纸飞机（降智）",
        "type": "ranged",
        "fromRanks": [
          1,
          2,
          3,
          4
        ],
        "targetRanks": [
          1,
          2,
          3
        ],
        "targetScope": "single",
        "acc": 76,
        "dmgMin": 4,
        "dmgMax": 7,
        "crit": 2,
        "stress": 0,
        "effects": [],
        "desc": "降智弱化技：失去召唤数量 +2 被动，只能扔纸飞机。"
      },
      {
        "id": "qwn_d2",
        "name": "召唤 1 只卡顿小机（降智）",
        "type": "buff",
        "fromRanks": [
          2,
          3,
          4
        ],
        "targetRanks": [
          1,
          2,
          3,
          4
        ],
        "targetScope": "self",
        "acc": 100,
        "dmgMin": 0,
        "dmgMax": 0,
        "crit": 0,
        "stress": 0,
        "effects": [
          {
            "type": "summon",
            "count": 1,
            "power": 2,
            "elem": "shock"
          }
        ],
        "desc": "降智弱化技：勉强召出 1 台冒烟小机蜂。"
      }
    ]
  },
  {
    "num": 11,
    "id": "wenxin_antique",
    "zh_name": "百度文心",
    "classZh": "古董 · 自爆",
    "modArchetype": "古董商×玉碎爆破手（高额寻宝掉落 + 玉碎全屏核爆）",
    "sprite": "../assets/dd_heroes/4k/wenxin_antique.webp",
    "canDegrade": false,
    "prefRanks": [
      1,
      2,
      3,
      4
    ],
    "stats": {
      "maxHp": 44,
      "dodge": 18,
      "prot": 8,
      "spd": 7,
      "deathblowResist": 85
    },
    "res": {
      "stun": 45,
      "blight": 45,
      "bleed": 45,
      "burn": 70,
      "debuff": 50,
      "move": 40
    },
    "fixedPassive": {
      "id": "wnx_antique_boom",
      "name": "古玩鉴宝 · 玉碎之躯",
      "desc": "自带 85% 极高致死抗性；队伍中有文心时战后结算金币 +100%；触发「玉碎自爆」后获得 1 回合濒死免死护佑！"
    },
    "skills": [
      {
        "id": "wnx_1",
        "name": "【核心】青花玉碎自爆",
        "isFixed": true,
        "type": "ranged",
        "fromRanks": [
          1,
          2,
          3,
          4
        ],
        "targetRanks": [
          1,
          2,
          3,
          4
        ],
        "targetScope": "all",
        "acc": 100,
        "dmgMin": 12,
        "dmgMax": 18,
        "crit": 22,
        "stress": 0,
        "effects": [
          {
            "type": "selfSacrifice",
            "hpPct": 0.78
          },
          {
            "type": "burn",
            "dmg": 5,
            "dur": 3,
            "chance": 140
          },
          {
            "type": "sunder",
            "dur": 3,
            "chance": 140
          },
          {
            "type": "armorPierce",
            "val": true
          }
        ],
        "desc": "牺牲自身 78% 生命引爆满身古董雷火，对全体 4 名敌人造成毁灭性无视护甲灼烧+破甲核爆！"
      },
      {
        "id": "wnx_2",
        "name": "瓷片暗器抛掷",
        "type": "ranged",
        "fromRanks": [
          2,
          3,
          4
        ],
        "targetRanks": [
          1,
          2,
          3,
          4
        ],
        "targetScope": "single",
        "acc": 92,
        "dmgMin": 6,
        "dmgMax": 10,
        "crit": 12,
        "stress": 0,
        "effects": [
          {
            "type": "bleed",
            "dmg": 3,
            "dur": 3,
            "chance": 115
          },
          {
            "type": "stealGold",
            "min": 40,
            "max": 85
          }
        ],
        "desc": "掷出锋利古瓷碎片造成流血，顺带捡取战场古董金币。"
      },
      {
        "id": "wnx_3",
        "name": "藏宝烟雾护身",
        "type": "buff",
        "fromRanks": [
          1,
          2,
          3,
          4
        ],
        "targetRanks": [
          1,
          2,
          3,
          4
        ],
        "targetScope": "all_allies",
        "acc": 100,
        "dmgMin": 0,
        "dmgMax": 0,
        "crit": 0,
        "stress": 0,
        "effects": [
          {
            "type": "buff",
            "stat": "dodge",
            "val": 16,
            "dur": 3
          }
        ],
        "desc": "古董商招牌技能：释放香炉迷雾，全队闪避 +16（3回合）。",
        "cooldown": 2
      },
      {
        "id": "wnx_4",
        "name": "火药符箓埋雷",
        "type": "ranged",
        "fromRanks": [
          1,
          2,
          3
        ],
        "targetRanks": [
          1,
          2
        ],
        "targetScope": "front2",
        "acc": 94,
        "dmgMin": 8,
        "dmgMax": 13,
        "crit": 10,
        "stress": 0,
        "effects": [
          {
            "type": "burn",
            "dmg": 4,
            "dur": 3,
            "chance": 125
          },
          {
            "type": "stun",
            "chance": 110
          }
        ],
        "desc": "向前排投掷古方黑火药震晕并引燃敌军。",
        "cooldown": 2
      },
      {
        "id": "wnx_5",
        "name": "秘宝金疮急救",
        "type": "heal",
        "fromRanks": [
          1,
          2,
          3,
          4
        ],
        "targetRanks": [
          1,
          2,
          3,
          4
        ],
        "targetScope": "self",
        "acc": 100,
        "dmgMin": 0,
        "dmgMax": 0,
        "crit": 0,
        "stress": 0,
        "effects": [
          {
            "type": "heal",
            "min": 16,
            "max": 24
          },
          {
            "type": "buff",
            "stat": "prot",
            "val": 18,
            "dur": 2
          }
        ],
        "desc": "自爆后速效回血重整，准备下一轮玉碎爆破！",
        "cooldown": 2
      }
    ]
  },
  {
    "num": 12,
    "id": "mistral_baguette",
    "zh_name": "Mistral 法棍猫猫",
    "classZh": "剑士",
    "modArchetype": "法式西洋剑舞者·站位穿刺反击流（社区Mod女公爵/决斗家风）",
    "sprite": "../assets/dd_heroes/4k/mistral_baguette.webp",
    "canDegrade": false,
    "prefRanks": [
      1,
      2,
      3
    ],
    "stats": {
      "maxHp": 46,
      "dodge": 22,
      "prot": 8,
      "spd": 10,
      "deathblowResist": 70
    },
    "res": {
      "stun": 45,
      "blight": 35,
      "bleed": 55,
      "burn": 35,
      "debuff": 45,
      "move": 60
    },
    "fixedPassive": {
      "id": "mis_fencer_tempo",
      "name": "法棍剑舞步",
      "desc": "每次主动换位攻击后暴击 +8%；反击伤害提升至 100% 且附带流血！"
    },
    "skills": [
      {
        "id": "mis_1",
        "name": "长棍突刺·恩加德",
        "type": "melee",
        "fromRanks": [
          2,
          3,
          4
        ],
        "targetRanks": [
          1,
          2,
          3
        ],
        "targetScope": "single",
        "acc": 96,
        "dmgMin": 10,
        "dmgMax": 16,
        "crit": 16,
        "stress": 0,
        "effects": [
          {
            "type": "selfMove",
            "delta": -1
          },
          {
            "type": "riposte",
            "dur": 2,
            "dmgMod": 1
          }
        ],
        "desc": "经典决斗前刺：前移 1 格开启 100% 威力反击架势并附加流血。"
      },
      {
        "id": "mis_2",
        "name": "三连西洋剑华尔兹",
        "type": "melee",
        "fromRanks": [
          1,
          2
        ],
        "targetRanks": [
          1,
          2
        ],
        "targetScope": "single",
        "acc": 95,
        "dmgMin": 12,
        "dmgMax": 19,
        "crit": 22,
        "stress": 0,
        "effects": [
          {
            "type": "sunder",
            "dur": 3,
            "chance": 125
          },
          {
            "type": "buff",
            "stat": "crit",
            "val": 12,
            "dur": 2
          }
        ],
        "desc": "极速三连刺击，叠加破甲与重度流血。",
        "cooldown": 2
      },
      {
        "id": "mis_3",
        "name": "断头台处决斩",
        "type": "melee",
        "fromRanks": [
          1,
          2
        ],
        "targetRanks": [
          1,
          2,
          3
        ],
        "targetScope": "single",
        "acc": 98,
        "dmgMin": 13,
        "dmgMax": 22,
        "crit": 25,
        "stress": 0,
        "effects": [
          {
            "type": "armorPierce",
            "val": true
          }
        ],
        "desc": "无视护甲的剑圣终结技，暴击率极高。",
        "cooldown": 2
      },
      {
        "id": "mis_4",
        "name": "优雅后撤格挡",
        "type": "melee",
        "fromRanks": [
          1,
          2
        ],
        "targetRanks": [
          1,
          2
        ],
        "targetScope": "front2",
        "acc": 92,
        "dmgMin": 7,
        "dmgMax": 11,
        "crit": 12,
        "stress": 0,
        "effects": [
          {
            "type": "selfMove",
            "delta": 2
          },
          {
            "type": "buff",
            "stat": "dodge",
            "val": 18,
            "dur": 2
          }
        ],
        "desc": "横斩前排后潇洒后撤 2 格并大幅提升闪避，衔接下回合突刺。",
        "cooldown": 1
      },
      {
        "id": "mis_5",
        "name": "剑意凝神",
        "type": "buff",
        "fromRanks": [
          1,
          2,
          3,
          4
        ],
        "targetRanks": [
          1,
          2,
          3,
          4
        ],
        "targetScope": "self",
        "acc": 100,
        "dmgMin": 0,
        "dmgMax": 0,
        "crit": 0,
        "stress": 0,
        "effects": [
          {
            "type": "buff",
            "stat": "crit",
            "val": 20,
            "dur": 3
          },
          {
            "type": "buff",
            "stat": "dmgPct",
            "val": 30,
            "dur": 3
          }
        ],
        "desc": "进入明镜止水剑境：暴击 +20%、伤害 +30% 并减压 10 点。",
        "cooldown": 1
      }
    ]
  },
  {
    "num": 13,
    "id": "llama_alpaca",
    "zh_name": "Muse 羊驼娘",
    "classZh": "咒缚 · 辅助",
    "modArchetype": "神秘咒缚师·锁链控场/降抗/生命链接辅助",
    "sprite": "../assets/dd_heroes/4k/llama_alpaca.webp",
    "canDegrade": false,
    "prefRanks": [
      2,
      3,
      4
    ],
    "stats": {
      "maxHp": 48,
      "dodge": 16,
      "prot": 13,
      "spd": 7,
      "deathblowResist": 70
    },
    "res": {
      "stun": 45,
      "blight": 50,
      "bleed": 45,
      "burn": 45,
      "debuff": 75,
      "move": 50
    },
    "fixedPassive": {
      "id": "lla_hex_bind",
      "name": "开源咒缚链",
      "desc": "施加减益/咒缚时额外削减敌方全抗性 20%，使队友的控制与元素反应几乎必中！"
    },
    "skills": [
      {
        "id": "lla_1",
        "name": "宿命咒缚锁链",
        "type": "ranged",
        "fromRanks": [
          2,
          3,
          4
        ],
        "targetRanks": [
          1,
          2,
          3,
          4
        ],
        "targetScope": "single",
        "acc": 98,
        "dmgMin": 6,
        "dmgMax": 10,
        "crit": 10,
        "stress": 0,
        "effects": [
          {
            "type": "stun",
            "chance": 135
          },
          {
            "type": "pull",
            "amount": 2,
            "chance": 130
          },
          {
            "type": "curse",
            "dur": 3,
            "chance": 140
          }
        ],
        "desc": "将敌方核心拉至前排并施加眩晕与「衰变」咒缚。"
      },
      {
        "id": "lla_2",
        "name": "抗性剥离咒阵",
        "type": "ranged",
        "fromRanks": [
          2,
          3,
          4
        ],
        "targetRanks": [
          1,
          2,
          3,
          4
        ],
        "targetScope": "all",
        "acc": 96,
        "dmgMin": 4,
        "dmgMax": 7,
        "crit": 6,
        "stress": 0,
        "effects": [
          {
            "type": "debuff",
            "stat": "res_all",
            "val": -35,
            "dur": 3,
            "chance": 150
          },
          {
            "type": "void",
            "dur": 3,
            "chance": 125
          },
          {
            "type": "debuff",
            "stat": "spd",
            "val": -4,
            "dur": 3,
            "chance": 130
          }
        ],
        "desc": "削弱敌方全体 35% 全抗性与 4 点速度，为全队铺开爆发窗口。"
      },
      {
        "id": "lla_3",
        "name": "秘术羊绒疗愈",
        "type": "heal",
        "fromRanks": [
          2,
          3,
          4
        ],
        "targetRanks": [
          1,
          2,
          3,
          4
        ],
        "targetScope": "ally",
        "acc": 100,
        "dmgMin": 0,
        "dmgMax": 0,
        "crit": 0,
        "stress": 0,
        "effects": [
          {
            "type": "heal",
            "min": 12,
            "max": 22
          },
          {
            "type": "buff",
            "stat": "prot",
            "val": 15,
            "dur": 2
          }
        ],
        "desc": "神秘学者式高上限治疗，同时净化异常并赋予护甲。",
        "cooldown": 2
      },
      {
        "id": "lla_4",
        "name": "咒力灌注契约",
        "type": "buff",
        "fromRanks": [
          1,
          2,
          3,
          4
        ],
        "targetRanks": [
          1,
          2,
          3,
          4
        ],
        "targetScope": "ally",
        "acc": 100,
        "dmgMin": 0,
        "dmgMax": 0,
        "crit": 0,
        "stress": 0,
        "effects": [
          {
            "type": "buff",
            "stat": "dmgPct",
            "val": 42,
            "dur": 3
          },
          {
            "type": "buff",
            "stat": "crit",
            "val": 15,
            "dur": 3
          }
        ],
        "desc": "将禁忌咒力注入一名主 C，3 回合伤害 +42%、暴击 +15%！",
        "cooldown": 1
      },
      {
        "id": "lla_5",
        "name": "蚀骨咒怨爆发",
        "type": "ranged",
        "fromRanks": [
          2,
          3,
          4
        ],
        "targetRanks": [
          1,
          2,
          3,
          4
        ],
        "targetScope": "back2",
        "acc": 94,
        "dmgMin": 8,
        "dmgMax": 13,
        "crit": 12,
        "stress": 0,
        "effects": [
          {
            "type": "blight",
            "dmg": 4,
            "dur": 3,
            "chance": 125
          },
          {
            "type": "curse",
            "dur": 3,
            "chance": 125
          }
        ],
        "desc": "对后排双敌施加剧毒与衰变，触发元素反应。",
        "cooldown": 1
      }
    ]
  },
  {
    "num": 14,
    "id": "longcat_hunter",
    "zh_name": "LongCat 龙猫",
    "classZh": "抗压 · 巨兽猎手",
    "modArchetype": "孤胆巨兽猎人·钢铁心智抗压核心（纯陷阱/猎杀，无召唤）",
    "sprite": "../assets/dd_heroes/4k/longcat_hunter.webp",
    "canDegrade": false,
    "prefRanks": [
      1,
      2,
      3
    ],
    "stats": {
      "maxHp": 42,
      "dodge": 14,
      "prot": 8,
      "spd": 8,
      "deathblowResist": 78
    },
    "res": {
      "stun": 55,
      "blight": 50,
      "bleed": 55,
      "burn": 45,
      "debuff": 65,
      "move": 60
    },
    "fixedPassive": {
      "id": "lct_iron_will",
      "name": "钢铁心智 · 巨兽克星",
      "desc": "无任何召唤物；承受压力天然 -40%，美德觉醒概率翻倍（50%）；对 2–4 格大型怪与 Boss 伤害 +35%！"
    },
    "skills": [
      {
        "id": "lct_1",
        "name": "猎龙重弩贯杀",
        "type": "ranged",
        "fromRanks": [
          2,
          3,
          4
        ],
        "targetRanks": [
          1,
          2,
          3,
          4
        ],
        "targetScope": "single",
        "acc": 96,
        "dmgMin": 11,
        "dmgMax": 18,
        "crit": 18,
        "stress": 0,
        "effects": [
          {
            "type": "bonusVsBoss",
            "val": 0.45
          },
          {
            "type": "sunder",
            "dur": 3,
            "chance": 125
          },
          {
            "type": "armorPierce",
            "val": true
          }
        ],
        "desc": "巨兽猎手招牌狙杀：无视护甲，对精英/Boss 额外 +45% 伤害！"
      },
      {
        "id": "lct_2",
        "name": "钢铁意志嘲讽",
        "type": "buff",
        "fromRanks": [
          1,
          2,
          3
        ],
        "targetRanks": [
          1,
          2,
          3,
          4
        ],
        "targetScope": "self",
        "acc": 100,
        "dmgMin": 0,
        "dmgMax": 0,
        "crit": 0,
        "stress": 0,
        "effects": [
          {
            "type": "buff",
            "stat": "dmgPct",
            "val": 18,
            "dur": 3
          },
          {
            "type": "buff",
            "stat": "crit",
            "val": 10,
            "dur": 3
          }
        ],
        "desc": "核心抗压技：瞬间清除自身 24 点压力、护甲 +20% 并开启猎人反击！",
        "cooldown": 2
      },
      {
        "id": "lct_3",
        "name": "寒铁捕兽夹",
        "type": "ranged",
        "fromRanks": [
          1,
          2,
          3
        ],
        "targetRanks": [
          1,
          2,
          3
        ],
        "targetScope": "single",
        "acc": 95,
        "dmgMin": 8,
        "dmgMax": 13,
        "crit": 12,
        "stress": 0,
        "effects": [
          {
            "type": "freeze",
            "dur": 2,
            "chance": 120
          },
          {
            "type": "stun",
            "chance": 115
          }
        ],
        "desc": "纯机械陷阱（无召唤）：夹碎目标腿骨造成流血、冻结与眩晕。",
        "cooldown": 2
      },
      {
        "id": "lct_4",
        "name": "篝火守夜鼓舞",
        "type": "heal",
        "fromRanks": [
          1,
          2,
          3,
          4
        ],
        "targetRanks": [
          1,
          2,
          3,
          4
        ],
        "targetScope": "all_allies",
        "acc": 100,
        "dmgMin": 0,
        "dmgMax": 0,
        "crit": 0,
        "stress": 0,
        "effects": [
          {
            "type": "stressHeal",
            "val": 10
          },
          {
            "type": "torchDelta",
            "val": 18
          },
          {
            "type": "buff",
            "stat": "crit",
            "val": 8,
            "dur": 3
          }
        ],
        "desc": "分享猎人镇定心智，全队减压 10、照亮火把 +18 并加暴击。",
        "cooldown": 3
      },
      {
        "id": "lct_5",
        "name": "近身猎刀剥皮",
        "type": "melee",
        "fromRanks": [
          1,
          2
        ],
        "targetRanks": [
          1,
          2
        ],
        "targetScope": "single",
        "acc": 96,
        "dmgMin": 10,
        "dmgMax": 16,
        "crit": 16,
        "stress": 0,
        "effects": [
          {
            "type": "bonusVsMarked",
            "val": 0.4
          },
          {
            "type": "pull",
            "delta": -1,
            "chance": 120
          }
        ],
        "desc": "近战高额流血斩击，专门收割重伤巨兽。",
        "cooldown": 1
      }
    ]
  },
  {
    "num": 15,
    "id": "mimo_jester",
    "zh_name": "MiMo 女仆兔娘",
    "classZh": "小丑 · 魅惑",
    "modArchetype": "马戏团魅惑小丑·洗脑内讧 + 终曲核爆（社区Mod驯兽师×小丑风）",
    "sprite": "../assets/dd_heroes/4k/mimo_jester.webp",
    "canDegrade": false,
    "prefRanks": [
      2,
      3,
      4
    ],
    "stats": {
      "maxHp": 47,
      "dodge": 28,
      "prot": 10,
      "spd": 11,
      "deathblowResist": 67
    },
    "res": {
      "stun": 35,
      "blight": 40,
      "bleed": 40,
      "burn": 35,
      "debuff": 60,
      "move": 55
    },
    "fixedPassive": {
      "id": "mim_charm_finale",
      "name": "兔耳魅惑终曲",
      "desc": "每次施放魅惑或舞步技能都会叠加「谢幕层数」，使「谢幕终曲」伤害最高翻倍！"
    },
    "skills": [
      {
        "id": "mim_1",
        "name": "【核心】兔耳魅惑之吻",
        "isFixed": true,
        "type": "ranged",
        "fromRanks": [
          2,
          3,
          4
        ],
        "targetRanks": [
          1,
          2,
          3,
          4
        ],
        "targetScope": "single",
        "acc": 98,
        "dmgMin": 3,
        "dmgMax": 6,
        "crit": 10,
        "stress": 0,
        "effects": [
          {
            "type": "charm",
            "dur": 1,
            "chance": 130
          },
          {
            "type": "curse",
            "dur": 3,
            "chance": 130
          }
        ],
        "desc": "招牌魅惑控场：使敌人陷入「魅惑」，下回合强制倒戈攻击其自己的队友！"
      },
      {
        "id": "mim_2",
        "name": "小丑华尔兹安可",
        "type": "buff",
        "fromRanks": [
          2,
          3,
          4
        ],
        "targetRanks": [
          1,
          2,
          3,
          4
        ],
        "targetScope": "ally",
        "acc": 100,
        "dmgMin": 0,
        "dmgMax": 0,
        "crit": 0,
        "stress": 0,
        "effects": [
          {
            "type": "stressHeal",
            "val": 16
          },
          {
            "type": "buff",
            "stat": "spd",
            "val": 5,
            "dur": 3
          },
          {
            "type": "buff",
            "stat": "crit",
            "val": 12,
            "dur": 3
          }
        ],
        "desc": "为一名英雄瞬间减压 16 点并赐予极速与高暴击。",
        "cooldown": 1
      },
      {
        "id": "mim_3",
        "name": "飞刀杂耍乱舞",
        "type": "melee",
        "fromRanks": [
          2,
          3
        ],
        "targetRanks": [
          2,
          3
        ],
        "targetScope": "back2",
        "acc": 96,
        "dmgMin": 7,
        "dmgMax": 11,
        "crit": 18,
        "stress": 0,
        "effects": [
          {
            "type": "selfMove",
            "delta": -1
          },
          {
            "type": "debuff",
            "stat": "dodge",
            "val": -12,
            "dur": 2,
            "chance": 125
          }
        ],
        "desc": "前跳一步割裂中排双敌，施加流血并叠高谢幕倍率。"
      },
      {
        "id": "mim_4",
        "name": "迷情香氛全体魅影",
        "type": "ranged",
        "fromRanks": [
          2,
          3,
          4
        ],
        "targetRanks": [
          1,
          2,
          3,
          4
        ],
        "targetScope": "all",
        "acc": 92,
        "dmgMin": 3,
        "dmgMax": 6,
        "crit": 10,
        "stress": 0,
        "effects": [
          {
            "type": "debuff",
            "stat": "acc",
            "val": -14,
            "dur": 2,
            "chance": 125
          },
          {
            "type": "shuffle",
            "chance": 110
          }
        ],
        "desc": "香氛扰乱敌方全体命中与站位，附加虚空。",
        "cooldown": 1
      },
      {
        "id": "mim_5",
        "name": "【终曲】兔女郎谢幕爆裂",
        "type": "melee",
        "fromRanks": [
          1,
          2
        ],
        "targetRanks": [
          1,
          2,
          3,
          4
        ],
        "targetScope": "single",
        "acc": 105,
        "dmgMin": 16,
        "dmgMax": 26,
        "crit": 28,
        "stress": 0,
        "effects": [
          {
            "type": "selfMove",
            "delta": 3
          },
          {
            "type": "sot",
            "val": 6,
            "dur": 2
          },
          {
            "type": "buff",
            "stat": "dodge",
            "val": 18,
            "dur": 2
          }
        ],
        "desc": "经典小丑终曲：前排突刺打出无视护甲的超高暴击终结一击，随后华丽跃回 4 号位！",
        "cooldown": 2
      }
    ]
  }
];
  // Assign tactical cooldowns (2-3 turns) to high-impact ultimates/AOEs/team heals/summons while keeping basic skills at 0 CD
  // Enforce balanced cooldowns across all hero skills (starting at j=0, using real schema fields)
  for (let i = 0; i < DD_HEROES.length; i++) {
    const h = DD_HEROES[i];
    if (!Array.isArray(h.skills)) continue;
    for (let j = 0; j < h.skills.length; j++) {
      const sk = h.skills[j];
      if (!sk || typeof sk.cooldown === 'number') continue;
      const effs = Array.isArray(sk.effects) ? sk.effects : [];
      const has = (t) => effs.some(e => e && e.type === t);
      const elemCount = effs.filter(e => e && ['burn','bleed','blight','freeze','shock','sunder','void','curse'].includes(e.type)).length;
      if (has('selfSacrifice') || has('summon') || has('spreadElements') || has('detonateSummons') || elemCount >= 3) {
        sk.cooldown = 3;
      } else if (
        sk.targetScope === 'all' || sk.targetScope === 'all_allies'
        || has('charm') || has('stun') || has('guard') || has('cloneEcho')
      ) {
        sk.cooldown = 2;
      } else if (j >= 3 && (sk.targetScope === 'front2' || sk.targetScope === 'back2')) {
        sk.cooldown = 1;
      }
    }
  }

  for (const h of DD_HEROES) {
    if (Array.isArray(h.skills) && h.skills.length && !h.skills.some(s => !s.cooldown || s.cooldown <= 0)) {
      const fallback = h.skills.find(s => !s.fixed) || h.skills[0];
      delete fallback.cooldown;
    }
  }

  const DD_HERO_BY_ID = Object.fromEntries(DD_HEROES.map(h => [h.id, h]));

  function applyRecruitmentDegradeRoll(inst, rng) {
    if (!inst || inst.isDegraded) return false;
    const r = (typeof rng === 'function') ? rng : Math.random;
    const tpl = (inst && typeof inst.id === 'string' && Object.prototype.hasOwnProperty.call(DD_HERO_BY_ID, inst.id)) ? DD_HERO_BY_ID[inst.id] : null;
    if (!tpl || !tpl.canDegrade) return false;
    if (r() < (tpl.degradeChance || 0.14)) {
      inst.isDegraded = true;
      inst.variantZh = '⚠️ 算力降频 · DS工装代班';
      inst.sprite = tpl.degradedSprite || '../assets/sprites/char_ds_work.webp';
      inst.skills = JSON.parse(JSON.stringify(tpl.degradedSkills || tpl.skills.slice(0, 2)));
      inst.fixedPassive = {
        id: 'degraded',
        name: '⚠️ 算力降频（DS工装代班 · 补贴 +25%G）',
        desc: '招募后露馅变成 DS 穿工作服挂牌顶包！保留基础技能且战后金币 +25%，可在疗养院花费 400G 觉醒完整体并获永久 +5% 暴击！'
      };
      inst.stats.maxHp = Math.max(20, Math.round(inst.stats.maxHp * 0.8));
      inst.stats.spd = Math.max(1, inst.stats.spd - 2);
      inst.hp = Math.min(inst.hp || inst.stats.maxHp, inst.stats.maxHp);
      return true;
    }
    return false;
  }

  function recruitHeroInstance(heroId, rng, opts) {
    if (rng && typeof rng === 'object' && !opts) { opts = rng; rng = null; }
    const r = (typeof rng === 'function') ? rng : Math.random;
    const tpl = (typeof heroId === 'string' && Object.prototype.hasOwnProperty.call(DD_HERO_BY_ID, heroId)) ? DD_HERO_BY_ID[heroId] : null;
    if (!tpl) return null;
    const inst = JSON.parse(JSON.stringify(tpl));
    inst.isDegraded = false;
    inst.variantZh = '标准形态';
    inst.equipment = { hat: null, weapon_l: null, clothes: null, bracer: null, acc_l: null, weapon_r: null, pants: null, shoes: null, acc_r: null, acc_c: null };
    if (tpl.randomSprites && tpl.randomSprites.length) {
      const rv = Number(r());
      const safeU = Number.isFinite(rv) ? Math.max(0, Math.min(0.999999, rv)) : 0;
      const pick = tpl.randomSprites[Math.floor(safeU * tpl.randomSprites.length)] || tpl.randomSprites[0];
      inst.sprite = pick.sprite;
      inst.variantZh = pick.zh;
    }
    if (!(opts && opts.preview)) {
      applyRecruitmentDegradeRoll(inst, r);
    }
    return inst;
  }

  function awakenDegradedHero(inst) {
    if (!inst || !inst.isDegraded || inst.awakenedFromDegrade) return false;
    const tpl = (typeof inst.id === 'string' && Object.prototype.hasOwnProperty.call(DD_HERO_BY_ID, inst.id)) ? DD_HERO_BY_ID[inst.id] : null;
    if (!tpl) return false;
    if (!inst.stats || typeof inst.stats !== 'object') inst.stats = Object.assign({}, tpl.stats);
    inst.isDegraded = false;
    inst.awakened = true;
    inst.awakenedFromDegrade = true;
    inst.variantZh = '✨ 觉醒完整体';
    inst.sprite = tpl.sprite;
    inst.skills = JSON.parse(JSON.stringify(tpl.skills));
    inst.fixedPassive = JSON.parse(JSON.stringify(tpl.fixedPassive));
    inst.stats.maxHp = Math.max(inst.stats.maxHp, tpl.stats.maxHp);
    inst.stats.spd = Math.max(inst.stats.spd, tpl.stats.spd);
    inst.stats.critMod = (inst.stats.critMod || 0) + 5;
    inst.stats.crit = (inst.stats.crit || 0) + 5;
    inst.hp = inst.stats.maxHp;
    return true;
  }


  const _HERO_SEC_BASE = {"ds_whale": {"critDmg": 150, "armorPen": 10, "statusPotency": 10, "procRate": 5, "skillHaste": 8}, "gpt_dragon": {"critDmg": 155, "armorPen": 12, "statusPotency": 8, "procRate": 5, "skillHaste": 5}, "claude_flame": {"critDmg": 155, "armorPen": 6, "statusPotency": 18, "procRate": 8, "skillHaste": 8}, "gemini_cat": {"critDmg": 165, "armorPen": 8, "statusPotency": 6, "procRate": 14, "skillHaste": 10}, "grok_vamp": {"critDmg": 160, "armorPen": 8, "statusPotency": 16, "procRate": 10, "skillHaste": 6}, "sd_seed": {"critDmg": 150, "armorPen": 5, "statusPotency": 22, "procRate": 12, "skillHaste": 8}, "minimax_conch": {"critDmg": 145, "armorPen": 0, "statusPotency": 12, "procRate": 8, "skillHaste": 15}, "kimi_moon": {"critDmg": 170, "armorPen": 15, "statusPotency": 5, "procRate": 8, "skillHaste": 6}, "glm_fox": {"critDmg": 155, "armorPen": 6, "statusPotency": 18, "procRate": 10, "skillHaste": 10}, "qwen_summon": {"critDmg": 150, "armorPen": 8, "statusPotency": 14, "procRate": 14, "skillHaste": 12}, "wenxin_antique": {"critDmg": 155, "armorPen": 6, "statusPotency": 14, "procRate": 12, "skillHaste": 8}, "mistral_baguette": {"critDmg": 165, "armorPen": 14, "statusPotency": 8, "procRate": 12, "skillHaste": 8}, "llama_alpaca": {"critDmg": 145, "armorPen": 4, "statusPotency": 20, "procRate": 10, "skillHaste": 12}, "longcat_hunter": {"critDmg": 160, "armorPen": 16, "statusPotency": 8, "procRate": 6, "skillHaste": 6}, "mimo_jester": {"critDmg": 160, "armorPen": 6, "statusPotency": 12, "procRate": 15, "skillHaste": 14}};
  const _C9_SK_SUPPORT_ADAPT = {
    minimax_conch:  { effectDurBonus: 1, effectStackBonus: 0, hot: { val: 4, dur: 3 }, sot: { val: 5, dur: 3 } },
    llama_alpaca:   { effectDurBonus: 1, effectStackBonus: 1, hot: { val: 3, dur: 3 }, sot: { val: 6, dur: 3 } },
    ds_whale:       { effectDurBonus: 1, effectStackBonus: 0, hot: { val: 4, dur: 3 }, sot: null },
    wenxin_antique: { effectDurBonus: 1, effectStackBonus: 1, hot: null, sot: { val: 5, dur: 3 } },
    sd_seed:        { effectDurBonus: 0, effectStackBonus: 1, hot: null, sot: null }
  };
  if (Array.isArray(DD_HEROES)) {
    DD_HEROES.forEach(h => {
      if (h && h.stats && _HERO_SEC_BASE[h.id]) {
        Object.assign(h.stats, _HERO_SEC_BASE[h.id]);
      }
      const sup = h && _C9_SK_SUPPORT_ADAPT[h.id];
      if (sup && h.stats) {
        h.stats.effectDurBonus = (h.stats.effectDurBonus || 0) + sup.effectDurBonus;
        h.stats.effectStackBonus = (h.stats.effectStackBonus || 0) + sup.effectStackBonus;
        if (Array.isArray(h.skills)) {
          const supSk = h.skills.find(sk => sk && (sk.type === 'heal' || sk.type === 'buff'));
          if (supSk) {
            if (!Array.isArray(supSk.effects)) supSk.effects = [];
            if (sup.hot && !supSk.effects.some(e => e && e.type === 'hot')) {
              supSk.effects.push({ type: 'hot', val: sup.hot.val, dur: sup.hot.dur, stacks: 1 });
            }
            if (sup.sot && !supSk.effects.some(e => e && e.type === 'sot')) {
              supSk.effects.push({ type: 'sot', val: sup.sot.val, dur: sup.sot.dur, stacks: 1 });
            }
          }
        }
      }
    });
  }
  function computeOptimalFormationOrder(party, opts) {
    const isEn = !!(opts && opts.forceEn);
    const heroes = Array.isArray(party) ? party.filter(Boolean).slice(0, 4) : [];
    if (!heroes.length) return null;

    function _rankScore(h, rank) {
      const tpl = (h.id && Object.prototype.hasOwnProperty.call(DD_HERO_BY_ID, h.id)) ? DD_HERO_BY_ID[h.id] : h;
      const pref = Array.isArray(h.prefRanks) ? h.prefRanks : (Array.isArray(tpl && tpl.prefRanks) ? tpl.prefRanks : [1, 2, 3, 4]);
      const skills = Array.isArray(h.skills) && h.skills.length ? h.skills : (Array.isArray(tpl && tpl.skills) ? tpl.skills : []);
      let usable = 0;
      for (let i = 0; i < skills.length; i++) {
        const sk = skills[i];
        const fr = sk && (sk.fromRanks || sk.from);
        if (!Array.isArray(fr) || !fr.length || fr.indexOf(rank) !== -1) usable++;
      }
      const inPref = pref.indexOf(rank) !== -1;
      return usable * 10 + (inPref ? 15 : 0);
    }

    function _usableCount(h, rank) {
      const tpl = (h.id && Object.prototype.hasOwnProperty.call(DD_HERO_BY_ID, h.id)) ? DD_HERO_BY_ID[h.id] : h;
      const skills = Array.isArray(h.skills) && h.skills.length ? h.skills : (Array.isArray(tpl && tpl.skills) ? tpl.skills : []);
      let usable = 0;
      for (let i = 0; i < skills.length; i++) {
        const sk = skills[i];
        const fr = sk && (sk.fromRanks || sk.from);
        if (!Array.isArray(fr) || !fr.length || fr.indexOf(rank) !== -1) usable++;
      }
      return usable;
    }

    // Current score (array index 0 -> rank 1, index 3 -> rank 4)
    let currentScore = 0;
    const mispositioned = [];
    for (let i = 0; i < heroes.length; i++) {
      const r = i + 1;
      currentScore += _rankScore(heroes[i], r);
      const uCnt = _usableCount(heroes[i], r);
      const tpl = (heroes[i].id && Object.prototype.hasOwnProperty.call(DD_HERO_BY_ID, heroes[i].id)) ? DD_HERO_BY_ID[heroes[i].id] : heroes[i];
      const pref = Array.isArray(heroes[i].prefRanks) ? heroes[i].prefRanks : (Array.isArray(tpl && tpl.prefRanks) ? tpl.prefRanks : [1, 2, 3, 4]);
      if (uCnt < 2 || pref.indexOf(r) === -1) {
        mispositioned.push({
          heroId: heroes[i].id || heroes[i].uid || ('slot_' + r),
          heroName: String(heroes[i].zh_name || heroes[i].name || heroes[i].id || 'Hero'),
          currentRank: r,
          usableSkills: uCnt,
          prefRanks: pref.slice()
        });
      }
    }

    // Evaluate all permutations (max 4! = 24)
    const idxs = heroes.map((_, i) => i);
    let bestScore = currentScore;
    let bestPerm = idxs.slice();
    function _permute(arr, start) {
      if (start === arr.length) {
        let sc = 0;
        for (let k = 0; k < arr.length; k++) sc += _rankScore(heroes[arr[k]], k + 1);
        if (sc > bestScore) { bestScore = sc; bestPerm = arr.slice(); }
        return;
      }
      for (let i = start; i < arr.length; i++) {
        const tmp = arr[start]; arr[start] = arr[i]; arr[i] = tmp;
        _permute(arr, start + 1);
        arr[i] = arr[start]; arr[start] = tmp;
      }
    }
    _permute(idxs, 0);

    const recommendedOrder = bestPerm.map((idx, pos) => ({
      rank: pos + 1,
      heroId: heroes[idx].id || heroes[idx].uid || null,
      heroName: String(heroes[idx].zh_name || heroes[idx].name || heroes[idx].id || 'Hero'),
      usableSkills: _usableCount(heroes[idx], pos + 1)
    }));
    const shouldReorder = bestScore > currentScore;
    const orderStr = recommendedOrder.map(x => `${x.rank}位:${x.heroName}`).join(' → ');
    const orderStrEn = recommendedOrder.map(x => `R${x.rank}:${x.heroName}`).join(' → ');
    const summaryZh = shouldReorder
      ? `📐 建议调整站位（技能可用度 +${bestScore - currentScore}）：${orderStr}`
      : `✅ 当前四排站位已达最优（${orderStr}）`;
    const summaryEn = shouldReorder
      ? `📐 Reorder Formation (+${bestScore - currentScore} usability): ${orderStrEn}`
      : `✅ Current formation is optimal (${orderStrEn})`;
    return {
      currentScore,
      bestScore,
      shouldReorder,
      mispositioned,
      recommendedOrder,
      summaryZh,
      summaryEn,
      summaryText: isEn ? summaryEn : summaryZh
    };
  }

  function auditHeroRosterIntegrity() {
    const issues = [];
    const seenHero = Object.create(null);
    let totalSkills = 0;
    for (let i = 0; i < DD_HEROES.length; i++) {
      const h = DD_HEROES[i];
      if (!h || typeof h.id !== 'string' || !h.id) { issues.push('missing_hero_id:' + i); continue; }
      if (seenHero[h.id]) issues.push('duplicate_hero_id:' + h.id);
      seenHero[h.id] = true;
      if (!h.stats || !Number.isFinite(Number(h.stats.maxHp)) || Number(h.stats.maxHp) <= 0) {
        issues.push('invalid_maxHp:' + h.id);
      }
      const skills = Array.isArray(h.skills) ? h.skills : [];
      if (skills.length < 4) issues.push('too_few_skills:' + h.id);
      const seenSk = Object.create(null);
      for (let s = 0; s < skills.length; s++) {
        const sk = skills[s];
        totalSkills++;
        if (!sk || typeof sk.id !== 'string' || !sk.id) { issues.push('missing_skill_id:' + h.id + ':' + s); continue; }
        if (seenSk[sk.id]) issues.push('duplicate_skill_id:' + h.id + ':' + sk.id);
        seenSk[sk.id] = true;
        if (!Array.isArray(sk.fromRanks) || !sk.fromRanks.length) issues.push('empty_fromRanks:' + h.id + ':' + sk.id);
      }
    }
    return {
      ok: issues.length === 0,
      heroCount: DD_HEROES.length,
      totalSkills,
      issues
    };
  }

  function summarizeHeroIdentityCard(heroId, opts) {
    const isEn = !!(opts && opts.forceEn);
    const id = (typeof heroId === 'string' && Object.prototype.hasOwnProperty.call(DD_HERO_BY_ID, heroId)) ? heroId : null;
    if (!id) return null;
    const h = DD_HERO_BY_ID[id];
    const skills = Array.isArray(h.skills) ? h.skills : [];
    const elems = [];
    const rankCounts = { 1: 0, 2: 0, 3: 0, 4: 0 };
    let hasHeal = false, hasStressHeal = false, hasGuard = false, hasDot = false, hasCrit = false;
    for (let i = 0; i < skills.length; i++) {
      const sk = skills[i];
      if (!sk) continue;
      const ek = sk.elem || sk.element;
      if (ek && elems.indexOf(ek) === -1) elems.push(ek);
      const fr = Array.isArray(sk.fromRanks) ? sk.fromRanks : [];
      for (let r = 0; r < fr.length; r++) {
        if (Object.prototype.hasOwnProperty.call(rankCounts, fr[r])) rankCounts[fr[r]]++;
      }
      if (sk.heal || sk.hot) hasHeal = true;
      if (sk.stressHeal || sk.sot) hasStressHeal = true;
      if (sk.guard || sk.riposte || sk.taunt) hasGuard = true;
      if (sk.bleed || sk.blight || sk.burn || sk.poison) hasDot = true;
      if ((Number(sk.critMod) || 0) >= 8 || (Number(sk.dmgMult) || 0) >= 1.35) hasCrit = true;
    }
    const prefRanks = [1, 2, 3, 4].filter(r => rankCounts[r] >= 3);
    const roleTags = [];
    if (hasGuard) roleTags.push('frontline_tank');
    if (hasHeal || hasStressHeal) roleTags.push('sustain_support');
    if (elems.length >= 2) roleTags.push('elem_reaction');
    if (hasDot) roleTags.push('dot_bleed_blight');
    if (hasCrit || !roleTags.length) roleTags.push('direct_crit');
    const nameZh = h.zh_name || h.name || id;
    const nameEn = h.en_name || h.name || id;
    const summaryZh = `🪪 ${nameZh}（推荐站位 ${prefRanks.join('/') || '全排'} · 元素：${elems.join('/') || '物理'} · 定位：${roleTags.slice(0, 2).join('/')}）`;
    const summaryEn = `🪪 ${nameEn} (Ranks ${prefRanks.join('/') || 'Any'} · Elems: ${elems.join('/') || 'Phys'} · Roles: ${roleTags.slice(0, 2).join('/')})`;
    return {
      heroId: id,
      nameZh,
      nameEn,
      prefRanks,
      elements: elems,
      roleTags,
      skillCount: skills.length,
      summaryZh,
      summaryEn,
      summaryText: isEn ? summaryEn : summaryZh
    };
  }

  function recommendHeroesForRole(roleKey, opts) {
    const isEn = !!(opts && opts.forceEn);
    const key = String(roleKey || 'direct_crit').trim().toLowerCase();
    const limit = Math.max(1, Math.min(15, (opts && opts.limit != null && Number.isFinite(Number(opts.limit))) ? Math.floor(Number(opts.limit)) : 5));
    const cards = DD_HEROES.map(h => summarizeHeroIdentityCard(h.id, opts)).filter(Boolean);
    const matched = cards.filter(c => c.roleTags.indexOf(key) !== -1);
    const ranked = (matched.length ? matched : cards).slice(0, limit);
    const summaryZh = `🧭 定位【${key}】推荐英雄（${ranked.length} 名）：` + ranked.map(c => c.nameZh).join('、');
    const summaryEn = `🧭 Role [${key}] Top Heroes (${ranked.length}): ` + ranked.map(c => c.nameEn).join(', ');
    return {
      roleKey: key,
      matchCount: matched.length,
      heroes: ranked,
      summaryZh,
      summaryEn,
      summaryText: isEn ? summaryEn : summaryZh
    };
  }


  function evaluateRosterRoleBalance(roster, opts) {
    const isEn = !!(opts && opts.forceEn);
    const list = Array.isArray(roster) ? roster.filter(h => h && typeof h === 'object') : [];
    const ownedIds = Object.create(null);
    const buckets = { frontline: 0, burst: 0, element_dot: 0, sustain: 0 };
    const classifyHero = (h) => {
      const tpl = (h && typeof h.id === 'string' && Object.prototype.hasOwnProperty.call(DD_HERO_BY_ID, h.id)) ? DD_HERO_BY_ID[h.id] : h;
      const sks = (tpl && Array.isArray(tpl.skills)) ? tpl.skills : [];
      const roles = [];
      const hp = (tpl && tpl.stats && Number(tpl.stats.maxHp)) || 40;
      const prot = (tpl && tpl.stats && Number(tpl.stats.prot)) || 0;
      if (hp >= 48 || prot >= 10 || sks.some(s => s && Array.isArray(s.effects) && s.effects.some(e => e && (e.type === 'guard' || e.type === 'taunt' || e.type === 'riposte')))) roles.push('frontline');
      if (sks.some(s => s && Array.isArray(s.effects) && s.effects.some(e => e && (e.type === 'heal' || e.type === 'hot' || e.type === 'sot' || e.type === 'stressHeal')))) roles.push('sustain');
      if (sks.some(s => s && (s.elem || s.element || (Array.isArray(s.effects) && s.effects.some(e => e && (e.type === 'bleed' || e.type === 'blight' || e.type === 'burn' || e.type === 'shock' || e.type === 'freeze' || e.type === 'curse')))))) roles.push('element_dot');
      if (sks.some(s => s && ((Number(s.dmgMax) || 0) >= 13 || (Number(s.crit) || 0) >= 12))) roles.push('burst');
      if (!roles.length) roles.push('burst');
      return roles;
    };
    for (let i = 0; i < list.length; i++) {
      const h = list[i];
      if (typeof h.id === 'string') ownedIds[h.id] = true;
      const rs = classifyHero(h);
      for (let r = 0; r < rs.length; r++) buckets[rs[r]]++;
    }
    const missingRoles = Object.keys(buckets).filter(k => buckets[k] === 0);
    const recommendations = [];
    if (missingRoles.length) {
      const targetRole = missingRoles[0];
      for (let i = 0; i < DD_HEROES.length && recommendations.length < 2; i++) {
        const cand = DD_HEROES[i];
        if (ownedIds[cand.id]) continue;
        if (classifyHero(cand).indexOf(targetRole) !== -1) {
          recommendations.push({ id: cand.id, nameZh: cand.zh_name || cand.name || cand.id, nameEn: cand.en_name || cand.name || cand.id, fillsRole: targetRole });
        }
      }
    }
    const roleLabelsZh = { frontline: '前排护卫', burst: '核心爆发', element_dot: '元素/持续伤害', sustain: '治疗/减压续航' };
    const summaryText = missingRoles.length
      ? (isEn
        ? `🏛️ Roster gap: missing [${missingRoles.join(', ')}] — recruit ${recommendations.map(r => r.nameEn).join(' / ') || 'specialist'}`
        : `🏛️ 阵容短板：缺少【${missingRoles.map(r => roleLabelsZh[r] || r).join('、')}】— 建议驿站招募 ${recommendations.map(r => r.nameZh).join(' / ') || '对应专精英雄'}`)
      : (isEn ? '🏛️ Guild roster covers all 4 tactical pillars cleanly!' : '🏛️ 公会阵容已完整覆盖前排、爆发、元素与续航四大职能！');
    return { rosterCount: list.length, buckets, missingRoles, recommendations, summaryText };
  }

  const api = { DD_HEROES, DD_HERO_BY_ID, recruitHeroInstance, applyRecruitmentDegradeRoll, awakenDegradedHero, computeOptimalFormationOrder, auditHeroRosterIntegrity, summarizeHeroIdentityCard, recommendHeroesForRole , evaluateRosterRoleBalance };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (global) Object.assign(global, api);
})(typeof window !== 'undefined' ? window : globalThis);

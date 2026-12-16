// Auto-generated — Exact 15 User-Specified Heroes + DS 3 Q-Chibi Variants + 8 Degraded SD Workwear Variants
(function(global){
  'use strict';
  const DD_HEROES = [
  {
    "num": 1,
    "id": "ds_whale",
    "zh_name": "DS 鲸鱼女仆",
    "en_name": "DS Whale Maid",
    "classZh": "苦修辅佐 · 献祭增幅",
    "classEn": "Flagellant · Sacrifice Buff",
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
      "name": "沧澜潮墙护",
      "desc": "展开【潮墙格】并与队友建立护链，敌人攻击该格时会受反震并被击退1格。"
    },
    "skills": [
      {
        "id": "ds_1",
        "name": "惊涛鲸尾斩",
        "type": "melee",
        "element": null,
        "fromRanks": [
          1,
          2
        ],
        "targetRanks": [
          1,
          2
        ],
        "targetScope": "single",
        "dmgMin": 24,
        "dmgMax": 32,
        "acc": 90,
        "crit": 12,
        "effects": [
          {
            "type": "tideSurge",
            "ratio": 1.15,
            "bank": 8
          }
        ],
        "desc": "重劈单个敌人并将其击退1格，同时立刻触发目标所在格位的地形效果。"
      },
      {
        "id": "ds_2",
        "name": "沧澜潮幕盾",
        "type": "buff",
        "element": null,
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
        "dmgMin": 0,
        "dmgMax": 0,
        "acc": 100,
        "crit": 0,
        "cooldown": 2,
        "effects": [
          {
            "type": "tideBarrier",
            "baseShield": 8,
            "mitDur": 1,
            "dmgVal": 48,
            "accVal": 15,
            "critVal": 15,
            "dur": 3
          }
        ],
        "desc": "在脚下立起持续2回合的【潮墙格】并为全队施加护盾，敌人攻击该格会受反震击退。"
      },
      {
        "id": "ds_3",
        "name": "苦修代承契",
        "type": "buff",
        "element": null,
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
        "dmgMin": 0,
        "dmgMax": 0,
        "acc": 100,
        "crit": 0,
        "cooldown": 1,
        "effects": [
          {
            "type": "guard",
            "dur": 2
          },
          {
            "type": "tideGuard",
            "protVal": 22,
            "dur": 2
          }
        ],
        "desc": "援护指定队友2回合，同时展开【潮墙格】与守护链接，敌人攻击时会受反震击退。"
      },
      {
        "id": "ds_4",
        "name": "净潮安神茶",
        "type": "heal",
        "element": null,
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
        "dmgMin": 0,
        "dmgMax": 0,
        "acc": 100,
        "crit": 0,
        "cooldown": 3,
        "effects": [
          {
            "type": "heal",
            "min": 18,
            "max": 26
          },
          {
            "type": "tideSoothe",
            "maxDrain": 15,
            "resVal": 24,
            "dur": 3
          }
        ],
        "desc": "恢复自身生命，并抽取积蓄的潮汐能量为全队减轻压力、提升异常抗性。"
      },
      {
        "id": "ds_5",
        "name": "极渊寒流扫",
        "type": "melee",
        "element": "freeze",
        "fromRanks": [
          1,
          2
        ],
        "targetRanks": [
          1,
          2
        ],
        "targetScope": "front2",
        "dmgMin": 14,
        "dmgMax": 20,
        "acc": 92,
        "crit": 8,
        "effects": [
          {
            "type": "freeze",
            "dur": 2,
            "chance": 110
          },
          {
            "type": "tideUndertow",
            "bankPerHit": 6,
            "protVal": 12,
            "dur": 2
          }
        ],
        "desc": "横扫敌方前排2名敌人并施加冻结，每命中1名目标可积蓄6点潮汐能量。"
      }
    ]
  },
  {
    "num": 2,
    "id": "gpt_dragon",
    "zh_name": "GPT 龙娘",
    "en_name": "GPT Dragon",
    "classZh": "前排 · 防御龙",
    "classEn": "Vanguard · Tank",
    "modArchetype": "重装龙盾·反击破甲灼烧前排（炽翼滞空域）",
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
      "id": "gpt_dragon_heat",
      "name": "炽翼滞空域",
      "desc": "升空进入【滞空】态免疫近战并在敌方脚下铺设熔岩格，俯冲砸地可眩晕并引爆熔岩。"
    },
    "skills": [
      {
        "id": "gpt_1",
        "name": "炽翼龙息焰",
        "type": "ranged",
        "element": "sunder",
        "elemChance": 30,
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
        "dmgMin": 11,
        "dmgMax": 15,
        "acc": 95,
        "crit": 6,
        "effects": [
          {
            "type": "burn",
            "dmg": 6,
            "dur": 3,
            "chance": 130
          },
          {
            "type": "heatBuild",
            "gain": 1,
            "torch": 10
          }
        ],
        "desc": "喷吐龙息灼烧敌方前排2名敌人，同时升空进入【滞空】免疫近战并在目标脚下铺设熔岩格。"
      },
      {
        "id": "gpt_2",
        "name": "腾空龙鳞甲",
        "type": "buff",
        "element": null,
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
        "targetScope": "self",
        "dmgMin": 0,
        "dmgMax": 0,
        "acc": 100,
        "crit": 0,
        "cooldown": 2,
        "effects": [
          {
            "type": "heatVent",
            "baseProt": 25,
            "protPerHeat": 8,
            "dur": 2
          },
          {
            "type": "riposte",
            "dur": 2,
            "dmgMod": 1.55
          }
        ],
        "desc": "振翼升空进入【滞空】免疫近战攻击，并获得高额护甲与持续2回合的反击架势。"
      },
      {
        "id": "gpt_3",
        "name": "逆鳞坠天爆",
        "type": "melee",
        "element": null,
        "fromRanks": [
          1,
          2
        ],
        "targetRanks": [
          1,
          2
        ],
        "targetScope": "single",
        "dmgMin": 12,
        "dmgMax": 15,
        "acc": 95,
        "crit": 10,
        "effects": [
          {
            "type": "heatSupernova",
            "burstBonus": 0.35,
            "pushAmt": 2
          }
        ],
        "desc": "从【滞空】俯冲砸击地面，眩晕敌方前排并立刻引爆场上的熔岩炸弹。"
      },
      {
        "id": "gpt_4",
        "name": "苍穹龙威吼",
        "type": "buff",
        "element": null,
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
        "targetScope": "all_allies",
        "dmgMin": 0,
        "dmgMax": 0,
        "acc": 100,
        "crit": 0,
        "cooldown": 2,
        "effects": [
          {
            "type": "heatRoar",
            "protVal": 19,
            "dmgVal": 19,
            "stressHeal": 5,
            "dur": 3
          }
        ],
        "desc": "发出龙威咆哮，为全队提升护甲、增加伤害并减轻压力，同时展开2回合龙威地形。"
      },
      {
        "id": "gpt_5",
        "name": "裂地逆鳞冲",
        "type": "melee",
        "element": null,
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
        "dmgMin": 15,
        "dmgMax": 18,
        "acc": 95,
        "crit": 10,
        "effects": [
          {
            "type": "heatCharge",
            "delta": -2,
            "gain": 1,
            "dmgPerHeat": 0.15
          }
        ],
        "desc": "在【滞空】态向前突进并俯冲砸地，眩晕目标且引爆目标脚下的熔岩格。"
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
    "en_name": "Claude Sunflower",
    "classZh": "火焰魔法师",
    "classEn": "Pyromancer",
    "modArchetype": "禁忌烈焰·灼炬引爆灼烧法师（灼炬圣焰誓）",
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
      "id": "claude_sunlit_vow",
      "name": "灼炬圣焰誓",
      "desc": "消耗火把释放无视护甲的烈焰惩罚并铺设日冕格，也可燃血大幅提升火把亮度。"
    },
    "skills": [
      {
        "id": "cla_1",
        "name": "焚典日冕罚",
        "type": "ranged",
        "element": "burn",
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
        "dmgMin": 9,
        "dmgMax": 14,
        "acc": 98,
        "crit": 8,
        "effects": [
          {
            "type": "burn",
            "dmg": 5,
            "dur": 3,
            "chance": 140
          },
          {
            "type": "purgeBuffs",
            "sunlit": true,
            "splashDmg": 6
          }
        ],
        "desc": "消耗20点火把，对目标降下无视护甲的烈焰惩罚；【高光】状态下额外铺设日冕格。"
      },
      {
        "id": "cla_2",
        "name": "向阳齐燃火",
        "type": "ranged",
        "element": "burn",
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
        "dmgMin": 6,
        "dmgMax": 10,
        "acc": 95,
        "crit": 6,
        "effects": [
          {
            "type": "burn",
            "dmg": 4,
            "dur": 3,
            "chance": 125
          },
          {
            "type": "sunlitCenser",
            "bonusPct": 0.25
          }
        ],
        "desc": "向敌方后排2名敌人倾泻烈焰，【高光】状态下提高伤害并叠加圣焰层数。"
      },
      {
        "id": "cla_3",
        "name": "燃血明炬照",
        "type": "ranged",
        "element": "burn",
        "fromRanks": [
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
        "dmgMin": 5,
        "dmgMax": 8,
        "acc": 94,
        "crit": 6,
        "cooldown": 2,
        "effects": [
          {
            "type": "burn",
            "dmg": 3,
            "dur": 3,
            "chance": 115
          },
          {
            "type": "sunlitIgnite",
            "selfHpPct": 0.1,
            "targetTorch": 80
          }
        ],
        "desc": "燃烧自身10%生命，立刻点亮火把提升30点亮度，同时破除敌方潜行并减轻压力。"
      },
      {
        "id": "cla_4",
        "name": "圣焰耀斑爆",
        "type": "ranged",
        "element": "burn",
        "fromRanks": [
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
        "dmgMin": 7,
        "dmgMax": 11,
        "acc": 98,
        "crit": 10,
        "cooldown": 1,
        "effects": [
          {
            "type": "sunlitDetonate",
            "mult": 1.85,
            "vowBonus": 0.15
          }
        ],
        "desc": "消耗25点火把引爆无视护甲的烈焰冲击，【高光】状态下额外在目标格铺设日冕格。"
      },
      {
        "id": "cla_5",
        "name": "暖阳心火盾",
        "type": "buff",
        "element": null,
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
        "dmgMin": 0,
        "dmgMax": 0,
        "acc": 100,
        "crit": 0,
        "cooldown": 1,
        "effects": [
          {
            "type": "hot",
            "val": 5,
            "dur": 2
          },
          {
            "type": "sunlitHearth",
            "stressHeal": 10,
            "torch": 12
          }
        ],
        "desc": "燃烧自身10%生命点亮火把提升20点亮度，并为全队施加温暖护佑、减轻压力。"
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
        "desc": "降智弱化技：失去焚典日冕罚，只能擦出微弱火星。"
      },
      {
        "id": "cla_d2",
        "name": "抱歉无法回答（降智）",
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
    "en_name": "Gemini Star Cat",
    "classZh": "神秘 · 盗贼",
    "classEn": "Occult · Rogue",
    "modArchetype": "星界双影·分身连击潜行刺客（星界昼夜相）",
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
      "id": "gemini_twin_phase",
      "name": "星界昼夜相",
      "desc": "每次施法会在【昼阳】（穿甲增速）与【夜幕】（折射潜行）间切换，触发切相共鸣。"
    },
    "skills": [
      {
        "id": "gem_1",
        "name": "星界幻影袭",
        "type": "buff",
        "element": null,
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
        "dmgMin": 0,
        "dmgMax": 0,
        "acc": 100,
        "crit": 0,
        "cooldown": 3,
        "effects": [
          {
            "type": "twinAstral",
            "echoDur": 3,
            "ratio": 0.65,
            "stealthDur": 2,
            "dodgeVal": 18
          }
        ],
        "desc": "召唤持续3回合的星界分身协同连击，自身进入2回合【潜行】并翻转昼夜相位。"
      },
      {
        "id": "gem_2",
        "name": "昼阳破晓刺",
        "type": "melee",
        "element": "void",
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
        "dmgMin": 11,
        "dmgMax": 14,
        "acc": 98,
        "crit": 16,
        "effects": [
          {
            "type": "twinPierce",
            "dayBonus": 0.35,
            "voidChance": 120
          }
        ],
        "desc": "切换至【昼阳】态突刺目标，破除护卫、降低护甲，并无视部分护甲施加虚空印记。"
      },
      {
        "id": "gem_3",
        "name": "夜幕折星雷",
        "type": "ranged",
        "element": "shock",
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
        "dmgMin": 7,
        "dmgMax": 11,
        "acc": 98,
        "crit": 12,
        "effects": [
          {
            "type": "twinRefract",
            "nightSplash": 0.55,
            "shockChance": 120
          }
        ],
        "desc": "切换至【夜幕】态获得1回合【潜行】，并在目标脚下埋设维度折叠定时雷。"
      },
      {
        "id": "gem_4",
        "name": "双相星轨步",
        "type": "melee",
        "element": "bleed",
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
        "dmgMin": 8,
        "dmgMax": 13,
        "acc": 96,
        "crit": 14,
        "effects": [
          {
            "type": "twinBlink",
            "delta": -2,
            "bleedDmg": 3,
            "dur": 3
          }
        ],
        "desc": "向前突进2格并施加流血；【昼阳】态提升自身速度，【夜幕】态提升自身闪避。"
      },
      {
        "id": "gem_5",
        "name": "双子维度索",
        "type": "ranged",
        "element": "void",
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
        "dmgMin": 6,
        "dmgMax": 10,
        "acc": 96,
        "crit": 10,
        "effects": [
          {
            "type": "twinTether",
            "pullAmt": 2,
            "dodgeDebuff": -15
          },
          {
            "type": "stealBuff",
            "count": 1
          }
        ],
        "desc": "将目标拉近并建立双子星索链接，使两名相连敌人共享40%所受伤害。"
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
    "en_name": "Grok Vampire",
    "classZh": "吸血鬼 · 恶女",
    "classEn": "Vampire · Crimson",
    "modArchetype": "猩红庭院恶女·毒舌诅咒吸血狂战（猩红鲜血链）",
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
      "id": "grok_blood_chalice",
      "name": "猩红鲜血链",
      "desc": "与敌人建立【鲜血链接】，共享45%伤害并吸取生命；燃血在低生命时触发强力处决。"
    },
    "skills": [
      {
        "id": "grk_1",
        "name": "绯红恶语咒",
        "type": "ranged",
        "element": "curse",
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
        "dmgMin": 5,
        "dmgMax": 9,
        "acc": 98,
        "crit": 10,
        "effects": [
          {
            "type": "bloodCurse",
            "protVal": -20,
            "dodgeVal": -15,
            "dmgVal": 22,
            "dur": 3
          }
        ],
        "desc": "以毒舌诅咒降低目标护甲与闪避，并建立【鲜血链接】，共享45%伤害并吸取生命。"
      },
      {
        "id": "grk_2",
        "name": "猩红燃血牙",
        "type": "melee",
        "element": "bleed",
        "fromRanks": [
          1,
          2
        ],
        "targetRanks": [
          1,
          2
        ],
        "targetScope": "single",
        "dmgMin": 12,
        "dmgMax": 15,
        "acc": 96,
        "crit": 12,
        "effects": [
          {
            "type": "bleed",
            "dmg": 8,
            "dur": 3,
            "chance": 135
          },
          {
            "type": "bloodPactBite",
            "hpCostPct": 0.08,
            "dmgBonus": 0.25,
            "stealRatio": 0.55
          }
        ],
        "desc": "消耗自身12%生命撕咬目标施加高额流血；自身生命较低时触发处决斩杀并吸血。"
      },
      {
        "id": "grk_3",
        "name": "猩红血幕宴",
        "type": "ranged",
        "element": "bleed",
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
        "dmgMin": 5,
        "dmgMax": 8,
        "acc": 94,
        "crit": 8,
        "cooldown": 1,
        "effects": [
          {
            "type": "bleed",
            "dmg": 6,
            "dur": 3,
            "chance": 115
          },
          {
            "type": "bloodFeastAoe",
            "stealRatio": 0.35
          }
        ],
        "desc": "对敌方全体施加流血效果，并建立【鲜血链接】实现共伤与生命吸取。"
      },
      {
        "id": "grk_4",
        "name": "沸血狂澜斩",
        "type": "buff",
        "element": null,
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
        "targetScope": "self",
        "dmgMin": 0,
        "dmgMax": 0,
        "acc": 100,
        "crit": 0,
        "cooldown": 2,
        "effects": [
          {
            "type": "bloodFrenzy",
            "dmgVal": 38,
            "spdVal": 4,
            "dur": 3,
            "riposteMod": 0.9
          }
        ],
        "desc": "消耗自身10%生命发动高伤狂斩并获得反击架势，同时与目标建立2回合血契链接。"
      },
      {
        "id": "grk_5",
        "name": "圣杯凝血爆",
        "type": "melee",
        "element": null,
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
        "dmgMin": 11,
        "dmgMax": 18,
        "acc": 96,
        "crit": 14,
        "cooldown": 1,
        "effects": [
          {
            "type": "bloodRupture",
            "baseMult": 1.6,
            "perChalice": 0.25,
            "stealRatio": 0.45,
            "stressHeal": 6
          }
        ],
        "desc": "消耗自身12%生命对低血目标发动处决打击，并在其身上埋设凝血定时诅咒。"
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
          3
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
    "en_name": "SD Doubao",
    "classZh": "异常 · 控制",
    "classEn": "Status · Control",
    "modArchetype": "元素反应链发动机 · 相邻元素溢出与极性互换",
    "sprite": "../assets/dd_heroes/4k/sd_seed.webp",
    "canDegrade": false,
    "prefRanks": [
      2,
      3,
      4
    ],
    "stats": {
      "maxHp": 42,
      "dodge": 16,
      "prot": 6,
      "spd": 10,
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
      "name": "元素催化链",
      "desc": "触发的元素反应伤害提升35%，反应后残余的元素会自动向相邻存活敌人溢出1层。"
    },
    "skills": [
      {
        "id": "sd_1",
        "name": "霜雷超导弹",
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
        "dmgMin": 4,
        "dmgMax": 8,
        "crit": 12,
        "stress": 0,
        "effects": [
          {
            "type": "shock",
            "dur": 3,
            "chance": 175
          },
          {
            "type": "freeze",
            "dur": 3,
            "chance": 175
          }
        ],
        "desc": "投掷霜雷爆弹同时施加感电与冻结触发超导反应，并在目标格铺设2回合超导地表。"
      },
      {
        "id": "sd_2",
        "name": "神经毒瘫网",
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
        "acc": 95,
        "dmgMin": 4,
        "dmgMax": 8,
        "crit": 6,
        "stress": 0,
        "effects": [
          {
            "type": "blight",
            "dmg": 4,
            "dur": 3,
            "chance": 130
          }
        ],
        "desc": "向敌方后排2人施加剧毒并铺设2回合毒网格；目标同时带有冻结与感电时触发眩晕。",
        "cooldown": 2
      },
      {
        "id": "sd_3",
        "name": "异变瘟疫罐",
        "type": "ranged",
        "fromRanks": [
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
          },
          {
            "type": "torchDelta",
            "val": -10
          }
        ],
        "desc": "将元素异常扩散至敌方全体，并埋设2回合瘟疫延时罐，可通过推拉位移提前引爆。"
      },
      {
        "id": "sd_4",
        "name": "极性反转弹",
        "type": "ranged",
        "fromRanks": [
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
          }
        ],
        "desc": "打乱敌方站位并施加虚空，互换目标身上的元素极性重新结算反应，但会令敌人速度提升2点。",
        "cooldown": 1
      },
      {
        "id": "sd_5",
        "name": "过载电链爆",
        "type": "ranged",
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
        "acc": 100,
        "dmgMin": 9,
        "dmgMax": 13,
        "crit": 15,
        "stress": 0,
        "effects": [
          {
            "type": "burn",
            "dmg": 3,
            "dur": 3,
            "chance": 135
          },
          {
            "type": "sunder",
            "dur": 3,
            "chance": 135
          },
          {
            "type": "detonateDot",
            "mult": 1.5
          }
        ],
        "desc": "引爆灼烧与破甲造成高额伤害，并连接2名敌人形成过载导电链，共享40%伤害。",
        "cooldown": 1
      }
    ]
  },
  {
    "num": 7,
    "id": "minimax_conch",
    "zh_name": "MiniMax 海螺娘",
    "en_name": "MiniMax Conch",
    "classZh": "减压 · 辅助",
    "classEn": "Stress Heal · Support",
    "modArchetype": "双拍音律节奏师（和弦/强音交替变奏，换技触发音律连携）",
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
      "dodge": 14,
      "prot": 6,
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
          "id": "mmx_double_beat",
          "name": "双拍音律奏",
          "desc": "在【和弦】与【强音】节拍间交替施法；切换技能触发音律连携，减轻4点压力并回复4点生命。"
    },
    "skills": [
          {
                "id": "mmx_1",
                "name": "破浪音波刺",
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
                "acc": 95,
                "dmgMin": 6,
                "dmgMax": 10,
                "crit": 8,
                "stress": 0,
                "effects": [{"type": "conchBeat"}],
                "desc": "【和弦】施加2回合【标记】并减轻8点压力；【强音】无视30%护甲、增伤25%并击退目标。"
          },
          {
                "id": "mmx_2",
                "name": "潮汐咏叹调",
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
                "cooldown": 2,
                "effects": [
                      {
                            "type": "heal",
                            "min": 9,
                            "max": 14
                      }
                ],
                "desc": "治疗指定队友并在其脚下展开2回合音域格；【和弦】状态下额外净化目标身上的持续伤害。"
          },
          {
                "id": "mmx_3",
                "name": "珊瑚双拍奏",
                "type": "ranged",
                "fromRanks": [
                      2,
                      3,
                      4
                ],
                "targetRanks": [
                      1,
                      2
                ],
                "targetScope": "front2",
                "acc": 93,
                "dmgMin": 5,
                "dmgMax": 8,
                "crit": 7,
                "stress": 0,
                "cooldown": 1,
                "effects": [{"type": "conchCrescendo"}],
                "desc": "打击敌方前排2人并切换为强拍激昂态；【强音】状态下额外施加易伤与破甲。"
          },
          {
                "id": "mmx_4",
                "name": "海妖寒潮音",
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
                "dmgMin": 4,
                "dmgMax": 7,
                "crit": 6,
                "stress": 0,
                "cooldown": 2,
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
                      },
          {"type": "stressHeal", "val": 5, "harmonyOnly": true}
                ],
                "desc": "对敌方全体施加感电与减速；【和弦】为全队减轻5点压力，【强音】增伤25%并提高暴击。"
          },
          {
                "id": "mmx_5",
                "name": "螺壳共鸣章",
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
                "cooldown": 3,
                "effects": [
                      {
                            "type": "buff",
                            "stat": "prot",
                            "val": 16,
                            "dur": 2
                      },
                      {
                            "type": "torchDelta",
                            "val": 10
                      }
                ],
                "desc": "为队友提供16%护甲与2回合反击，并埋设1回合延迟和弦；【强音】状态下额外震荡敌人。"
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
    "en_name": "Kimi Moon Maid",
    "classZh": "远程 · 赏金",
    "classEn": "Ranged · Bounty",
    "modArchetype": "月影赏金猎人·标记反潜破隐与击杀连环刷新冷却",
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
      "name": "月影追猎契",
      "desc": "击杀带有【标记】的敌人时获得120金币、重置全部冷却、标记顺延2回合且暴击率提升15%。"
    },
    "skills": [
      {
        "id": "kim_1",
        "name": "月轮赏金狙",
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
        "dmgMin": 12,
        "dmgMax": 19,
        "crit": 20,
        "stress": 0,
        "effects": [
          {
            "type": "bonusVsMarked",
            "val": 0.65
          },
          {
            "type": "armorPierce",
            "val": true,
            "conditional": "marked"
          }
        ],
        "desc": "攻击带有【标记】的目标时无视65%护甲，【破隐】再增伤25%（攻击未标记目标伤害降低15%）。"
      },
      {
        "id": "kim_2",
        "name": "银月悬赏印",
        "type": "ranged",
        "fromRanks": [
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
        "dmgMax": 8,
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
        "desc": "为目标施加4回合【标记】与25%破甲，同时破除潜行、追击利刃并降低目标速度。"
      },
      {
        "id": "kim_3",
        "name": "新月弹幕射",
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
        "acc": 94,
        "dmgMin": 7,
        "dmgMax": 12,
        "crit": 14,
        "stress": 0,
        "effects": [
          {
            "type": "shock",
            "dur": 3,
            "chance": 120
          },
          {
            "type": "bleed",
            "dmg": 3,
            "dur": 3,
            "chance": 115
          }
        ],
        "desc": "向敌方后排2人齐射新月弹幕施加感电与流血；命中【标记】目标时暴击+15%并延长标记1回合。"
      },
      {
        "id": "kim_4",
        "name": "月辉照明弹",
        "type": "ranged",
        "fromRanks": [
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
        "desc": "发射照明弹提升28点火把亮度，破除敌方潜行、降低闪避并施加2回合【标记】，自身闪避暂时降低10%。",
        "cooldown": 1
      },
      {
        "id": "kim_5",
        "name": "撤步银钩锁",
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
        "acc": 94,
        "dmgMin": 7,
        "dmgMax": 11,
        "crit": 12,
        "stress": 0,
        "effects": [
          {
            "type": "stun",
            "chance": 115
          },
          {
            "type": "selfMove",
            "delta": 2
          },
          {
            "type": "mark",
            "dur": 2,
            "chance": 150
          }
        ],
        "desc": "眩晕目标并施加2回合【标记】，随后向后撤退2格；退至后排时自身速度提升3点。",
        "cooldown": 1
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
    "en_name": "GLM Fox",
    "classZh": "学者 · 低亮加成",
    "classEn": "Scholar · Low-Light",
    "modArchetype": "暗火潜行窃魂学者 · 低光阈值与破隐共享增益",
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
      "maxHp": 54,
      "dodge": 26,
      "prot": 12,
      "spd": 10,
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
      "name": "九尾窃魂术",
      "desc": "攻击命中时有50%概率偷取金币；处于【暗光】（火把≤35）或【破隐】时强化窃取增益并全队共享。"
    },
    "skills": [
      {
        "id": "glm_1",
        "name": "狐火秘录篇",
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
        "dmgMin": 14,
        "dmgMax": 20,
        "crit": 22,
        "stress": 0,
        "effects": [
          {
            "type": "void",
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
        "desc": "降低12点火把亮度并施加虚空与衰变；【暗光】状态下可窃取敌方增益，【高光】下无法窃取。"
      },
      {
        "id": "glm_2",
        "name": "熄灯讲经阵",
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
        "desc": "大幅降低25点火把亮度并施加致盲与虚空；【暗光】状态下获得2回合【潜行】，但全队增加6点压力。"
      },
      {
        "id": "glm_3",
        "name": "九尾窃魂典",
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
        "targetScope": "single",
        "acc": 98,
        "dmgMin": 16,
        "dmgMax": 22,
        "crit": 22,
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
            "type": "stealth",
            "dur": 1,
            "conditional": "nonStealthed"
          }
        ],
        "desc": "窃取目标增益并偷取金币；从【潜行】发动【破隐】一击时必定暴击、无视50%护甲并与全队共享增益。"
      },
      {
        "id": "glm_4",
        "name": "幽影狐雾阵",
        "type": "buff",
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
        "targetScope": "all_allies",
        "acc": 100,
        "dmgMin": 0,
        "dmgMax": 0,
        "crit": 0,
        "stress": 0,
        "effects": [
          {
            "type": "torchDelta",
            "val": -10
          },
          {
            "type": "glmMistVeil"
          }
        ],
        "desc": "降低10点火把亮度并为全队提升14%闪避；【暗光】下额外提升暴击与偏折，【高光】下改为全队闪避+8%。",
        "cooldown": 3
      },
      {
        "id": "glm_5",
        "name": "霜尾点穴手",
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
        "acc": 92,
        "dmgMin": 9,
        "dmgMax": 14,
        "crit": 14,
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
        "desc": "冻结目标并将其击退1格；对带有虚空的目标或在【暗光】下可破除护卫与反击，自身进入【潜行】。",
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
    "en_name": "Qwen Summoner",
    "classZh": "召唤师",
    "classEn": "Summoner",
    "modArchetype": "灵阵机群指挥官（蜂哨双生阵·召唤上限4）",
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
      "id": "qwn_summon_ecology",
      "name": "蜂哨双生阵",
      "desc": "可同时召唤感电机蜂与烈焰哨兵（总上限4只），两者共存时触发双元素联动与献祭收益。"
    },
    "skills": [
      {
        "id": "qwn_1",
        "name": "感电机蜂阵",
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
            "kind": "bee",
            "count": 2,
            "power": 16,
            "elem": "shock"
          }
        ],
        "desc": "召唤2只感电机蜂协同作战；若场上已有烈焰哨兵，则立刻超频对敌方全体发动电击。"
      },
      {
        "id": "qwn_2",
        "name": "机群集火令",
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
        "dmgMin": 7,
        "dmgMax": 11,
        "crit": 12,
        "stress": 0,
        "effects": [
          {
            "type": "summonBarrage",
            "dmgPerSummon": 14
          },
          {
            "type": "mark",
            "dur": 3,
            "chance": 130
          }
        ],
        "desc": "号令全部召唤物集火并施加【标记】；感电机蜂与烈焰哨兵共存时触发双元素连携打击。"
      },
      {
        "id": "qwn_3",
        "name": "烈焰哨兵阵",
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
            "kind": "sentinel",
            "count": 2,
            "power": 18,
            "elem": "burn"
          }
        ],
        "desc": "召唤2座烈焰哨兵；若召唤物已达4只上限，则献祭最早的1只转化为全队护甲。"
      },
      {
        "id": "qwn_4",
        "name": "灵阵献祭愈",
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
            "type": "sacrificeSummonHeal",
            "min": 14,
            "max": 20,
            "fallbackMin": 3,
            "fallbackMax": 5
          }
        ],
        "desc": "献祭1只召唤物大幅治疗队友并清除流血与灼烧；若场上没有召唤物则微幅回复并后撤1格。"
      },
      {
        "id": "qwn_5",
        "name": "蜂群过载爆",
        "type": "ranged",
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
        "targetScope": "all",
        "acc": 95,
        "dmgMin": 8,
        "dmgMax": 13,
        "crit": 14,
        "stress": 0,
        "effects": [
          {
            "type": "detonateSummons",
            "dmgPerSummon": 18
          }
        ],
        "desc": "引爆场上全部召唤物，按机蜂与哨兵类型分别触发爆发效果；无召唤物时也可造成基础伤害。"
      }
    ],
    "degradedSkills": [
      {
        "id": "qwn_d1",
        "name": "残次纸飞机（降智）",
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
    "en_name": "Wenxin Antiquarian",
    "classZh": "古董 · 自爆",
    "classEn": "Antiquarian · Detonate",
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
      "id": "wnx_porcelain_tier",
      "name": "青花瓷裂态",
      "desc": "随生命比例切换【完好】（>70%）、【冰裂】与【碎瓷】（<35%）三态，控血可引发技能质变。"
    },
    "skills": [
      {
        "id": "wnx_1",
        "name": "青花碎瓷爆",
        "isFixed": true,
        "type": "ranged",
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
        "targetScope": "all",
        "acc": 100,
        "dmgMin": 11,
        "dmgMax": 17,
        "crit": 18,
        "stress": 0,
        "effects": [
          {
            "type": "selfSacrifice",
            "hpPct": 0.4
          },
          {
            "type": "burn",
            "dmg": 5,
            "dur": 3,
            "chance": 135
          },
          {
            "type": "sunder",
            "dur": 3,
            "chance": 135
          }
        ],
        "desc": "主动切换至【碎瓷】态破釜沉舟，对敌方全体施加灼烧并在敌方前排铺设碎瓷尖刺格。",
        "cooldown": 3
      },
      {
        "id": "wnx_2",
        "name": "鉴宝飞瓷刃",
        "type": "ranged",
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
        "acc": 94,
        "dmgMin": 7,
        "dmgMax": 11,
        "crit": 12,
        "stress": 0,
        "effects": [
          {
            "type": "bleed",
            "dmg": 3,
            "dur": 3,
            "chance": 120
          },
          {
            "type": "stealGold",
            "min": 35,
            "max": 75
          }
        ],
        "desc": "投掷瓷片施加流血并拾取金币；【完好】态提升自身护甲，【冰裂】或【碎瓷】态改为吸血并获得双倍金币。"
      },
      {
        "id": "wnx_3",
        "name": "青花烟幕阵",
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
            "val": 14,
            "dur": 2
          }
        ],
        "desc": "展开青花烟幕为全队提升闪避；处于【冰裂】或【碎瓷】态时额外赋予全队1回合反击架势。",
        "cooldown": 2
      },
      {
        "id": "wnx_4",
        "name": "镇窑重击",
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
        "dmgMin": 9,
        "dmgMax": 14,
        "crit": 10,
        "stress": 0,
        "effects": [
          {
            "type": "porcelainStrike"
          }
        ],
        "desc": "【完好】态可眩晕并击退目标，【碎瓷】态转为高额斩杀，同时在目标格埋设镇窑闷烧雷。"
      },
      {
        "id": "wnx_5",
        "name": "釉面重塑",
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
            "type": "porcelainReforge",
            "healPct": 0.38,
            "stressHeal": 12
          }
        ],
        "desc": "切换回【完好】釉面状态并清除自身全部持续伤害，同时与残血队友建立护阵链接。",
        "cooldown": 2
      }
    ]
  },
  {
    "num": 12,
    "id": "mistral_baguette",
    "zh_name": "Mistral 法棍猫猫",
    "en_name": "Mistral Cat",
    "classZh": "剑士",
    "classEn": "Duelist",
    "modArchetype": "法式西洋剑舞者·实时站位与真实换位步法锋芒流",
    "sprite": "../assets/dd_heroes/4k/mistral_baguette.webp",
    "canDegrade": false,
    "prefRanks": [
      1,
      2,
      3
    ],
    "stats": {
      "maxHp": 41,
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
      "desc": "每次真实换位都会点亮【锋芒】（暴击+12%、闪避+10%），反击附带流血；连续2回合未移动则闪避-8%。"
    },
    "skills": [
      {
        "id": "mis_1",
        "name": "恩加德突刺",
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
        "dmgMin": 14,
        "dmgMax": 21,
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
        "desc": "向前突进1格并获得2回合反击（反击附带流血）；踏入1至2号位时反击伤害提升至1.25倍。"
      },
      {
        "id": "mis_2",
        "name": "西洋剑连舞",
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
        "acc": 98,
        "dmgMin": 20,
        "dmgMax": 29,
        "crit": 26,
        "stress": 0,
        "effects": [
          {
            "type": "bleed",
            "dmg": 6,
            "dur": 3,
            "chance": 135
          },
          {
            "type": "buff",
            "stat": "crit",
            "val": 12,
            "dur": 2
          },
          {
            "type": "armorPierce",
            "val": true,
            "conditional": "stepEdge"
          }
        ],
        "desc": "发动华丽连刺施加高额流血；持有【锋芒】时无视护甲并前移1格，原地施放则伤害降低20%。",
        "cooldown": 2
      },
      {
        "id": "mis_3",
        "name": "断头台斩决",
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
        "dmgMin": 16,
        "dmgMax": 25,
        "crit": 25,
        "stress": 0,
        "effects": [
          {
            "type": "armorPierce",
            "val": true
          }
        ],
        "desc": "无视护甲发动终结斩击；位于1号位攻击半血或流血目标时增伤55%且必定暴击，随后后退1格。",
        "cooldown": 3
      },
      {
        "id": "mis_4",
        "name": "优雅撤步挡",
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
        "dmgMin": 15,
        "dmgMax": 20,
        "crit": 14,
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
        "desc": "优雅向后撤退2格并获得2回合18%闪避，途经队友获得10%闪避，撤退后点亮【锋芒】。",
        "cooldown": 1
      },
      {
        "id": "mis_5",
        "name": "凝神剑意步",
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
            "val": 15,
            "dur": 3
          },
          {
            "type": "misStepFocus",
            "val": true
          }
        ],
        "desc": "凝神减轻10点压力、提升15%暴击并清除减速效果，同时强制移动1格以点亮【锋芒】。",
        "cooldown": 3
      }
    ]
  },
  {
    "num": 13,
    "id": "llama_alpaca",
    "zh_name": "Muse 羊驼娘",
    "en_name": "Muse Alpaca",
    "classZh": "咒缚 · 辅助",
    "classEn": "Hex · Support",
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
          "id": "lla_pact_exchange",
          "name": "咒契代价换",
          "desc": "通过自身承受压力、生命损耗或持续伤害换取强力诅咒，并能将自身全部持续伤害反噬给敌人。"
    },
    "skills": [
          {
                "id": "lla_1",
                "name": "宿命咒缚链",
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
                "acc": 94,
                "dmgMin": 5,
                "dmgMax": 8,
                "crit": 8,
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
                "desc": "自身增加8点压力，拉近并眩晕目标且施加衰变；自身压力≥40时额外附加易伤并无视40%护甲。"
          },
          {
                "id": "lla_2",
                "name": "剥离血咒阵",
                "type": "ranged",
                "fromRanks": [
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
                "acc": 93,
                "dmgMin": 3,
                "dmgMax": 5,
                "crit": 5,
                "stress": 0,
                "cooldown": 3,
                "effects": [
                      {
                            "type": "debuff",
                            "stat": "res_all",
                            "val": -25,
                            "dur": 2,
                            "chance": 140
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
                "desc": "自身消耗12%生命并承受流血，换取敌方全体全抗性下降、施加虚空并破甲12%。"
          },
          {
                "id": "lla_3",
                "name": "蚀命转嫁愈",
                "type": "heal",
                "fromRanks": [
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
                "cooldown": 3,
                "effects": [
                      {
                            "type": "heal",
                            "min": 10,
                            "max": 16
                      },
                      {
                            "type": "buff",
                            "stat": "prot",
                            "val": 10,
                            "dur": 2
                      },
                      {
                            "type": "hot",
                            "val": 3,
                            "dur": 3,
                            "stacks": 1
                      },
                      {
                            "type": "sot",
                            "val": 6,
                            "dur": 3,
                            "stacks": 1
                      }
                ],
                "desc": "治疗指定队友并吸收其身上的全部持续伤害转移到自身，同时按吸收层数对敌人造成真实伤害。"
          },
          {
                "id": "lla_4",
                "name": "血咒灌注契",
                "type": "buff",
                "fromRanks": [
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
                "cooldown": 2,
                "effects": [
                      {
                            "type": "buff",
                            "stat": "dmgPct",
                            "val": 32,
                            "dur": 2
                      },
                      {
                            "type": "buff",
                            "stat": "crit",
                            "val": 12,
                            "dur": 2
                      }
                ],
                "desc": "赋予队友32%伤害加成与12%暴击率并建立血咒链接，施放后自身向前移动1格。"
          },
          {
                "id": "lla_5",
                "name": "厄运反噬爆",
                "type": "ranged",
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
                "acc": 94,
                "dmgMin": 6,
                "dmgMax": 9,
                "crit": 8,
                "stress": 0,
                "cooldown": 2,
                "effects": [
                      {
                            "type": "blight",
                            "dmg": 6,
                            "dur": 2,
                            "chance": 120
                      },
                      {
                            "type": "curse",
                            "dur": 3,
                            "chance": 125
                      }
                ],
                "desc": "对目标施加剧毒与衰变，将自身承受的全部持续伤害反噬给敌人并附带真实伤害，高压时可泄压。"
          }
    ]
  },
  {
    "num": 14,
    "id": "longcat_hunter",
    "zh_name": "LongCat 龙猫",
    "en_name": "LongCat Hunter",
    "classZh": "抗压 · 巨兽猎手",
    "classEn": "Resolve · Boss Hunter",
    "modArchetype": "孤胆巨兽猎人·巨兽/Boss专精与蓄力打断抗压核心",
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
      "name": "钢志猎兽心",
      "desc": "承受压力降低40%，对大型与首领敌人伤害大幅提升（巨兽+25%、首领+45%），但对普通小怪命中降低8%。"
    },
    "skills": [
      {
        "id": "lct_1",
        "name": "猎龙重弩贯",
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
        "dmgMin": 12,
        "dmgMax": 19,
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
            "chance": 135
          },
          {
            "type": "armorPierce",
            "val": true,
            "conditional": "giant"
          }
        ],
        "desc": "重弩贯射并施加破甲；对巨兽与首领目标无视护甲且增伤45%，打断敌人蓄力时必定暴击。"
      },
      {
        "id": "lct_2",
        "name": "钢志固守阵",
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
            "type": "stressHeal",
            "val": 24
          },
          {
            "type": "buff",
            "stat": "prot",
            "val": 20,
            "dur": 2
          },
          {
            "type": "riposte",
            "dur": 2,
            "dmgMod": 0.9
          },
          {
            "type": "buff",
            "stat": "res_move",
            "val": 50,
            "dur": 2
          },
          {
            "type": "debuff",
            "stat": "spd",
            "val": -3,
            "dur": 2,
            "chance": 200
          }
        ],
        "desc": "自身减轻24点压力、获得20%护甲与2回合反击，并与后排队友建立固守掩护链接。",
        "cooldown": 2
      },
      {
        "id": "lct_3",
        "name": "寒铁捕兽夹",
        "type": "ranged",
        "fromRanks": [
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
        "dmgMin": 8,
        "dmgMax": 13,
        "crit": 12,
        "stress": 0,
        "effects": [
          {
            "type": "bleed",
            "dmg": 4,
            "dur": 3,
            "chance": 130
          },
          {
            "type": "freeze",
            "dur": 2,
            "chance": 125
          },
          {
            "type": "stun",
            "chance": 120
          }
        ],
        "desc": "投掷寒铁夹造成流血、冻结与眩晕，并在目标格埋设3回合寒铁捕兽夹，顺势将小怪拉前1格。",
        "cooldown": 2
      },
      {
        "id": "lct_4",
        "name": "守夜篝火谣",
        "type": "heal",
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
          },
          {
            "type": "lctBonfireWatch",
            "val": true
          }
        ],
        "desc": "点亮篝火为全队减轻10点压力、提升18点火把亮度与8%暴击，危局中强化抗压，但自身伤害暂时降低15%。",
        "cooldown": 3
      },
      {
        "id": "lct_5",
        "name": "猎刀剥皮斩",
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
            "type": "bleed",
            "dmg": 7,
            "dur": 3,
            "chance": 145
          }
        ],
        "desc": "挥动猎刀施加高额流血并强力击退目标2格，强制触发沿途的地形陷阱与推拉雷。",
        "cooldown": 1
      }
    ]
  },
  {
    "num": 15,
    "id": "mimo_jester",
    "zh_name": "MiMo 女仆兔娘",
    "en_name": "MiMo Bunny Jester",
    "classZh": "小丑 · 魅惑",
    "classEn": "Jester · Charm",
    "modArchetype": "马戏团魅惑小丑·魅惑倒戈与敌阵乱序失神破绽流",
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
      "name": "兔耳失神奏",
      "desc": "每当敌人被【魅惑】攻击同伴或被强行乱序换位时，全队减轻4点压力并为该敌人施加2回合【破绽】。"
    },
    "skills": [
      {
        "id": "mim_1",
        "name": "兔耳魅惑吻",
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
        "dmgMin": 14,
        "dmgMax": 22,
        "crit": 10,
        "stress": 0,
        "effects": [
          {
            "type": "charm",
            "dur": 1,
            "chance": 135
          },
          {
            "type": "curse",
            "dur": 3,
            "chance": 130
          }
        ],
        "desc": "施加1回合【魅惑】令敌人倒戈攻击同伴（伤害+25%）并附带衰变；若目标免疫魅惑则施加【破绽】并降攻20%。"
      },
      {
        "id": "mim_2",
        "name": "小丑安可舞",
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
          },
          {
            "type": "mimFlawPierce",
            "val": true
          }
        ],
        "desc": "为单个队友减轻16点压力、提升5点速度与12%暴击，并使其攻击【魅惑】或【破绽】目标时无视30%护甲。",
        "cooldown": 1
      },
      {
        "id": "mim_3",
        "name": "杂耍飞刀舞",
        "type": "melee",
        "fromRanks": [
          2,
          3
        ],
        "targetRanks": [
          2,
          3
        ],
        "targetScope": "cleave",
        "acc": 96,
        "dmgMin": 16,
        "dmgMax": 24,
        "crit": 18,
        "stress": 0,
        "effects": [
          {
            "type": "bleed",
            "dmg": 4,
            "dur": 3,
            "chance": 125
          },
          {
            "type": "debuff",
            "stat": "dodge",
            "val": -12,
            "dur": 2,
            "chance": 125
          },
          {
            "type": "selfMove",
            "delta": -1
          }
        ],
        "desc": "向敌方中间2名敌人投掷飞刀施加流血与降闪避，自身前跳1格并强行互换2名敌人位置触发【破绽】。"
      },
      {
        "id": "mim_4",
        "name": "迷情香氛影",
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
        "acc": 94,
        "dmgMin": 9,
        "dmgMax": 15,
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
            "chance": 115
          },
          {
            "type": "void",
            "dur": 3,
            "chance": 120
          }
        ],
        "desc": "降低敌方全体命中、打乱敌阵顺序并施加虚空，每次换位均挂上【破绽】，对【魅惑】目标必定暴击。",
        "cooldown": 1
      },
      {
        "id": "mim_5",
        "name": "终曲谢幕爆",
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
        "dmgMin": 34,
        "dmgMax": 52,
        "crit": 28,
        "stress": 0,
        "effects": [
          {
            "type": "armorPierce",
            "val": true
          },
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
        "desc": "无视护甲发动终曲爆发并跃回4号位，依据目标及敌方全场的【破绽】层数造成巨额伤害。",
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


  const _HERO_SEC_BASE = {"ds_whale": {"critDmg": 150, "armorPen": 10, "statusPotency": 10, "procRate": 5, "skillHaste": 8}, "gpt_dragon": {"critDmg": 155, "armorPen": 12, "statusPotency": 8, "procRate": 5, "skillHaste": 5}, "claude_flame": {"critDmg": 155, "armorPen": 6, "statusPotency": 18, "procRate": 8, "skillHaste": 8}, "gemini_cat": {"critDmg": 165, "armorPen": 8, "statusPotency": 6, "procRate": 14, "skillHaste": 10}, "grok_vamp": {"critDmg": 160, "armorPen": 8, "statusPotency": 16, "procRate": 10, "skillHaste": 6}, "sd_seed": {"critDmg": 150, "armorPen": 5, "statusPotency": 22, "procRate": 12, "skillHaste": 8}, "minimax_conch": {"critDmg": 150, "armorPen": 4, "statusPotency": 28, "procRate": 20, "skillHaste": 15}, "kimi_moon": {"critDmg": 170, "armorPen": 15, "statusPotency": 5, "procRate": 8, "skillHaste": 6}, "glm_fox": {"critDmg": 155, "armorPen": 6, "statusPotency": 18, "procRate": 10, "skillHaste": 10}, "qwen_summon": {"critDmg": 150, "armorPen": 8, "statusPotency": 14, "procRate": 14, "skillHaste": 12}, "wenxin_antique": {"critDmg": 155, "armorPen": 6, "statusPotency": 14, "procRate": 12, "skillHaste": 8}, "mistral_baguette": {"critDmg": 165, "armorPen": 14, "statusPotency": 8, "procRate": 12, "skillHaste": 8}, "llama_alpaca": {"critDmg": 145, "armorPen": 4, "statusPotency": 20, "procRate": 10, "skillHaste": 12}, "longcat_hunter": {"critDmg": 160, "armorPen": 16, "statusPotency": 8, "procRate": 6, "skillHaste": 6}, "mimo_jester": {"critDmg": 160, "armorPen": 6, "statusPotency": 12, "procRate": 15, "skillHaste": 14}};
  const _C9_SK_SUPPORT_ADAPT = {
    minimax_conch:  { effectDurBonus: 1, effectStackBonus: 0 },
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
          heroName: String(heroes[i].zh_name || heroes[i].name || heroes[i].id || '英雄'),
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
      heroName: String(heroes[idx].zh_name || heroes[idx].name || heroes[idx].id || '英雄'),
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

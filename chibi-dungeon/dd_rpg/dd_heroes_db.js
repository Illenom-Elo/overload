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
      "name": "潮墙",
      "desc": "立潮墙格与队友护链，敌击受反震击退1格"
    },
    "skills": [
      {
        "id": "ds_1",
        "name": "鲸尾击",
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
        "desc": "重劈单体击退1格，触发目标位地形"
      },
      {
        "id": "ds_2",
        "name": "潮幕盾",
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
        "desc": "立2T潮墙格与全队护盾，受击反震击退"
      },
      {
        "id": "ds_3",
        "name": "代承苦",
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
        "desc": "援护2T立潮墙格与护链，受击反震击退"
      },
      {
        "id": "ds_4",
        "name": "净潮茶",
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
        "desc": "自身回血，抽蓄潮为全队减压提抗"
      },
      {
        "id": "ds_5",
        "name": "寒流扫",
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
        "desc": "扫前排2人并冻结，每命中蓄6潮"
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
      "id": "gpt_dragon_heat",
      "name": "龙翼",
      "desc": "滞空免疫近战铺熔岩格，俯冲砸地眩晕引爆"
    },
    "skills": [
      {
        "id": "gpt_1",
        "name": "龙息",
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
        "desc": "烧前排2人升空免近战，铺设熔岩格"
      },
      {
        "id": "gpt_2",
        "name": "泄压甲",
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
        "desc": "升空滞空免近战，获高护甲反击2回合"
      },
      {
        "id": "gpt_3",
        "name": "逆鳞爆",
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
        "desc": "滞空俯冲砸地眩晕前排，引爆熔岩炸弹"
      },
      {
        "id": "gpt_4",
        "name": "龙威吼",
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
        "desc": "全队加甲增伤减压，展开2T龙威格"
      },
      {
        "id": "gpt_5",
        "name": "逆鳞冲",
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
        "desc": "滞空前冲俯冲砸地，眩晕并引爆熔岩格"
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
      "id": "claude_sunlit_vow",
      "name": "圣焰",
      "desc": "烧火把打无甲神罚铺日冕格，燃血强亮火把"
    },
    "skills": [
      {
        "id": "cla_1",
        "name": "焚书",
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
        "desc": "烧火把-20无甲神罚，高光铺日冕格"
      },
      {
        "id": "cla_2",
        "name": "齐燃",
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
        "desc": "烧后排2人，高光增伤并叠圣焰"
      },
      {
        "id": "cla_3",
        "name": "燃血照",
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
        "desc": "燃血10%点火把+30，破隐减压"
      },
      {
        "id": "cla_4",
        "name": "圣焰爆",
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
        "desc": "烧火把-25无甲爆伤，高光铺日冕格"
      },
      {
        "id": "cla_5",
        "name": "暖炉盾",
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
        "desc": "燃血10%点火把+20，全队减压"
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
      "id": "gemini_twin_phase",
      "name": "昼夜",
      "desc": "施法翻转昼(穿甲)/夜(折射)，触发切相共鸣"
    },
    "skills": [
      {
        "id": "gem_1",
        "name": "星界影",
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
        "desc": "3回合分身连击+2回合潜行，切相"
      },
      {
        "id": "gem_2",
        "name": "昼阳刺",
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
        "desc": "切昼阳态破护卫降甲，穿甲挂虚空"
      },
      {
        "id": "gem_3",
        "name": "夜幕星",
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
        "desc": "切夜幕态潜行1T，埋维度折叠雷"
      },
      {
        "id": "gem_4",
        "name": "双相步",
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
        "desc": "前突2格挂流血，昼增速夜加闪避"
      },
      {
        "id": "gem_5",
        "name": "维度索",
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
        "desc": "拉敌并结双子星索链，40%共伤"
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
      "id": "grok_blood_chalice",
      "name": "血链",
      "desc": "结鲜血链接45%共伤吸血，燃血低血处决"
    },
    "skills": [
      {
        "id": "grk_1",
        "name": "恶语",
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
        "desc": "降甲闪并结鲜血链接，45%共伤吸血"
      },
      {
        "id": "grk_2",
        "name": "燃血牙",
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
        "desc": "透支12%血强流血，低血触发处决吸血"
      },
      {
        "id": "grk_3",
        "name": "血幕宴",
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
        "desc": "全体流血并结鲜血链接，共伤吸血"
      },
      {
        "id": "grk_4",
        "name": "沸血狂",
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
        "desc": "透支10%血高伤速反击，结2T血契链"
      },
      {
        "id": "grk_5",
        "name": "血杯爆",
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
        "desc": "透支12%血处决并埋凝血定时咒"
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
    "classZh": "异常 · 控制",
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
      "desc": "元素反应伤+35%，反应残余元素自动向相邻活敌溢出1层"
    },
    "skills": [
      {
        "id": "sd_1",
        "name": "霜雷超导爆弹",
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
        "desc": "感电冻结触超导，目标格铺设2T超导地表"
      },
      {
        "id": "sd_2",
        "name": "神经毒素瘫痪网",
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
        "desc": "后2剧毒并铺2T毒网格，冻电联携眩晕",
        "cooldown": 2
      },
      {
        "id": "sd_3",
        "name": "异常瘟疫扩散",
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
        "desc": "元素扩散全体并埋2T瘟疫延时罐(可推爆)"
      },
      {
        "id": "sd_4",
        "name": "相位极性反转弹",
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
        "desc": "乱序虚空极性互换重算 · 敌速+2",
        "cooldown": 1
      },
      {
        "id": "sd_5",
        "name": "过载反应终爆",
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
        "desc": "灼烧破甲引爆并结2敌过载导电链(40%共伤)",
        "cooldown": 1
      }
    ]
  },
  {
    "num": 7,
    "id": "minimax_conch",
    "zh_name": "MiniMax 海螺娘",
    "classZh": "减压 · 辅助",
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
          "name": "【固定】双拍音律变奏",
          "desc": "和弦/强音交替；换技连携(-4压/+4HP)"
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
                "desc": "和弦标2T-8压；强音30穿+25伤击退"
          },
          {
                "id": "mmx_2",
                "name": "潮汐回响咏叹",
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
                "desc": "治疗队友并在其格展开2T音域格，和弦净DoT"
          },
          {
                "id": "mmx_3",
                "name": "珊瑚双拍齐奏",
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
                "desc": "前排双目标并切强拍激昂态，强音易伤破甲"
          },
          {
                "id": "mmx_4",
                "name": "海妖寒潮回响",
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
                "desc": "全体感电减速；和弦全-5压；强音+25伤+暴"
          },
          {
                "id": "mmx_5",
                "name": "贝壳共鸣终章",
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
                "desc": "友+16甲2T反击并埋1T延迟和弦，强音震敌"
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
    "classZh": "远程 · 赏金",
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
      "name": "【固定】月影追猎契约",
      "desc": "杀标记+120G/全CD清零/标顺延2T/暴+15%"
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
        "desc": "标穿甲+65%·破隐再+25%·未标-15%"
      },
      {
        "id": "kim_2",
        "name": "银月悬赏印记",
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
        "desc": "4T标+破甲降甲25%+反潜追刃减速"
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
        "desc": "后2敌感电流血·打标暴+15%延标1T"
      },
      {
        "id": "kim_4",
        "name": "月光信号照明弹",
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
        "desc": "光+28·反潜降闪破隐挂2T标·自闪-10",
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
        "desc": "眩晕+后撤2格+2T标·撤后排速+3",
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
    "classZh": "学者 · 低亮加成",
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
      "name": "【固定】九尾窃术 · 暗夜学者",
      "desc": "命中50%偷金，低光(<=35)与潜行破隐强化窃益共享"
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
        "desc": "光-12虚空衰变 · 暗窃益亮禁偷"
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
        "desc": "光-25致盲虚空 · 暗2T潜行队+6压"
      },
      {
        "id": "glm_3",
        "name": "九尾秘典窃魂",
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
        "desc": "窃益偷金 · 破隐必暴穿甲50%共享"
      },
      {
        "id": "glm_4",
        "name": "幽影狐雾幻境",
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
        "desc": "光-10全队闪+14 · 暗+暴偏折亮+8",
        "cooldown": 3
      },
      {
        "id": "glm_5",
        "name": "寒霜狐尾点穴",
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
        "desc": "冻结退1格 · 虚空/暗破护反+潜行",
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
      "id": "qwn_summon_ecology",
      "name": "【固定】蜂哨双生生态",
      "desc": "感电机蜂与烈焰哨兵共存(上限4)，联动双元素与献祭"
    },
    "skills": [
      {
        "id": "qwn_1",
        "name": "【固定】感电机蜂部署",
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
        "desc": "召2感电机蜂；有哨兵时超频全体电击"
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
        "desc": "全召唤集火+标记；蜂哨共存触发双元素"
      },
      {
        "id": "qwn_3",
        "name": "烈焰哨兵部署",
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
        "desc": "召2烈焰哨兵；满4只献祭最旧转全队护甲"
      },
      {
        "id": "qwn_4",
        "name": "灵阵献祭急救",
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
        "desc": "献祭1召唤大奶+清流血灼烧；无召唤微回退1"
      },
      {
        "id": "qwn_5",
        "name": "蜂群过载终结引爆",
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
        "desc": "引爆全召唤分效；无召唤亦可打基础伤"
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
      "id": "wnx_porcelain_tier",
      "name": "青花瓷裂三态",
      "desc": "按血线切完好(>70%)/冰裂/碎瓷(<35%)，控血换质变"
    },
    "skills": [
      {
        "id": "wnx_1",
        "name": "【核心】青花碎瓷爆裂",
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
        "desc": "切碎瓷破釜全灼烧，铺前排碎瓷刺格",
        "cooldown": 3
      },
      {
        "id": "wnx_2",
        "name": "瓷片暗器·鉴宝",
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
        "desc": "流血拾金；完好加甲，冰裂/碎瓷吸血双倍金"
      },
      {
        "id": "wnx_3",
        "name": "青花烟幕护阵",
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
        "desc": "全队加闪避；冰裂/碎瓷额外全队1T反击",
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
        "desc": "完好晕推/碎瓷斩杀，埋镇窑闷烧雷"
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
        "desc": "切完好釉面清DoT，与残血结护阵链",
        "cooldown": 2
      }
    ]
  },
  {
    "num": 12,
    "id": "mistral_baguette",
    "zh_name": "Mistral 法棍猫猫",
    "classZh": "剑士",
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
      "desc": "真换位亮锋芒(暴+12闪+10)·反击流血·2回未动闪-8"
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
        "desc": "前移1+2T反击流血·进1-2位反1.25×"
      },
      {
        "id": "mis_2",
        "name": "三连西洋剑华尔兹",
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
        "desc": "重流血·有锋芒穿甲前移1·原地-20%",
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
        "desc": "穿甲·1位半血/流血断头+55%必暴退1",
        "cooldown": 3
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
        "desc": "后撤2+2T闪18·途经友闪10·退后亮锋芒",
        "cooldown": 1
      },
      {
        "id": "mis_5",
        "name": "剑意凝神换步",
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
        "desc": "减压10+暴15%+清减速·强移1格亮锋芒",
        "cooldown": 3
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
          "id": "lla_pact_exchange",
          "name": "诅咒契约代价交换",
          "desc": "自承压力/血/DoT换强咒，可转嫁自身DoT反噬敌方"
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
                "desc": "自承+8压拉晕衰变；压力>=40附易伤穿甲40%"
          },
          {
                "id": "lla_2",
                "name": "抗性剥离血阵",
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
                "desc": "自扣12%血挂流血，换全敌降全抗虚空+破甲12%"
          },
          {
                "id": "lla_3",
                "name": "蚀命转嫁疗愈",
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
                "desc": "奶队友并吸其全DoT转嫁自身，按层数真伤敌方"
          },
          {
                "id": "lla_4",
                "name": "血咒灌注契约",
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
                "desc": "友军+32%伤+12%暴结血咒链，前移1格"
          },
          {
                "id": "lla_5",
                "name": "厄运反噬爆裂",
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
                "desc": "剧毒衰变；转嫁自身全DoT给敌加真伤，高压泄压"
          }
    ]
  },
  {
    "num": 14,
    "id": "longcat_hunter",
    "zh_name": "LongCat 龙猫",
    "classZh": "抗压 · 巨兽猎手",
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
      "name": "钢铁心智 · 巨兽克星",
      "desc": "承压-40%·2格+25%·Boss+45%·小怪-8命"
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
        "desc": "破甲·巨兽/Boss穿甲+45%·断蓄力必暴"
      },
      {
        "id": "lct_2",
        "name": "钢铁意志固守",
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
        "desc": "减压24+甲20%+2T反击，结后排固守掩护链",
        "cooldown": 2
      },
      {
        "id": "lct_3",
        "name": "寒铁捕兽重夹",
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
        "desc": "流血冰晕并埋3T寒铁捕兽夹，小怪拉前1格",
        "cooldown": 2
      },
      {
        "id": "lct_4",
        "name": "篝火守夜鼓舞",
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
        "desc": "全队减压10光+18暴+8·危局抗压·伤-15%",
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
            "type": "bleed",
            "dmg": 7,
            "dur": 3,
            "chance": 145
          }
        ],
        "desc": "重流血并强推2格，触发路径陷阱与推拉雷",
        "cooldown": 1
      }
    ]
  },
  {
    "num": 15,
    "id": "mimo_jester",
    "zh_name": "MiMo 女仆兔娘",
    "classZh": "小丑 · 魅惑",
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
      "name": "兔耳失神协奏",
      "desc": "敌魅惑攻友或被乱序换位:全队减压4挂2T破绽"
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
        "desc": "魅惑1T倒戈+25%+衰变·免疫挂破绽-20攻"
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
          },
          {
            "type": "mimFlawPierce",
            "val": true
          }
        ],
        "desc": "单友减压16速5暴12·打魅惑/破绽穿30%",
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
        "desc": "中2敌流血降闪+前跳1·强换2敌触破绽"
      },
      {
        "id": "mim_4",
        "name": "迷情香氛全体魅影",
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
        "desc": "全降命乱序虚空·换位挂破绽·魅惑必暴",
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
        "desc": "穿甲跃回4位·按目标与全场破绽爆发",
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

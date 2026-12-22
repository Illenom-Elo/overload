// dd_skill_evolution.js — 2-Stage Skill-Frequency Style Evolution System
// 15 Heroes × 5 Stage-1 Styles × 5 Stage-2 Ultimate Awakenings = 25 Unique Full-Kit + Passive Styles per Hero (375 Total)
(function (global) {
  'use strict';

  const STAGE1_REQUIRED_USES = 6;
  const STAGE2_REQUIRED_USES = 14;
  const STAGE1_COST = { gold: 180, heirlooms: 2, guildLv: 1 };
  const STAGE2_COST = { gold: 360, heirlooms: 5, guildLv: 2 };

  // 5 handcrafted Stage-1 style archetypes per hero (indexed 0..4 matching hero.skills[0..4])
  // Each archetype defines: name, icon, color, elem, tag, skillPrefix, skillMod, passive
  const STRUCTURAL_KINDS = ['tile_zone', 'stance_shift', 'delayed_bomb', 'unit_link', 'range_rewrite', 'torch_trade', 'rank_disrupt'];

  const HERO_STAGE1_STYLES = {
  "ds_whale": [
    {
      "id": "whale_s1_tidewall",
      "zh": "潮墙护阵",
      "icon": "🌊",
      "color": "#38bdf8",
      "elem": "freeze",
      "tag": "格位结界",
      "prefix": "潮墙·",
      "doctrine": "cleave_vanguard",
      "structKind": "tile_zone",
      "targetSkillIdx": 1,
      "mutation": {
        "deployTileZone": {
          "side": "hero",
          "kind": "tide_wall",
          "dur": 2,
          "onEnemyStrike": "push_1_and_recoil"
        }
      },
      "desc": "【结构突变】渊潮壁垒在受护格位立起「潮墙格(2回合)」，攻击该格的敌人必被浪涌反震击退1格。",
      "addEff": {
        "type": "struct_whale_s1_tidewall",
        "structKind": "tile_zone",
        "mutationId": "whale_s1_tidewall"
      },
      "passive": {
        "zh": "潮墙护阵·构型",
        "desc": "【结构突变】渊潮壁垒在受护格位立起「潮墙格(2回合)」，攻击该格的敌人必被浪涌反震击退1格。",
        "mods": {
          "structKind": "tile_zone",
          "onHitElem": "freeze"
        }
      }
    },
    {
      "id": "whale_s1_abyss_pull",
      "zh": "漩涡拖阵",
      "icon": "🌀",
      "color": "#0284c7",
      "elem": "freeze",
      "tag": "强制换位",
      "prefix": "漩涡·",
      "doctrine": "sniper_pierce",
      "structKind": "rank_disrupt",
      "targetSkillIdx": 0,
      "mutation": {
        "targetRanksOverride": [
          1,
          2,
          3
        ],
        "addEffect": {
          "type": "pull",
          "delta": -2,
          "chance": 115
        }
      },
      "desc": "【结构突变】沧澜尾击射程延展至3号位，命中后将后排目标强拖2格至前排贴脸。",
      "addEff": {
        "type": "struct_whale_s1_abyss_pull",
        "structKind": "rank_disrupt",
        "mutationId": "whale_s1_abyss_pull"
      },
      "passive": {
        "zh": "漩涡拖阵·构型",
        "desc": "【结构突变】沧澜尾击射程延展至3号位，命中后将后排目标强拖2格至前排贴脸。",
        "mods": {
          "structKind": "rank_disrupt",
          "onHitElem": "freeze"
        }
      }
    },
    {
      "id": "whale_s1_frost_mine",
      "zh": "潜冰暗涌",
      "icon": "🧊",
      "color": "#7dd3fc",
      "elem": "freeze",
      "tag": "延迟引信",
      "prefix": "潜冰·",
      "doctrine": "element_catalyst",
      "structKind": "delayed_bomb",
      "targetSkillIdx": 4,
      "mutation": {
        "plantBomb": {
          "id": "frost_depth_charge",
          "turns": 2,
          "elem": "freeze",
          "splashAdj": true
        }
      },
      "desc": "【结构突变】深渊寒潮在目标脚下埋设「潜冰引信(2回合)」，倒计时归零冻结目标并波及相邻格位。",
      "addEff": {
        "type": "struct_whale_s1_frost_mine",
        "structKind": "delayed_bomb",
        "mutationId": "whale_s1_frost_mine"
      },
      "passive": {
        "zh": "潜冰延迟雷·构型",
        "desc": "【结构突变】深渊寒潮在目标脚下埋设「潜冰引信(2回合)」，倒计时归零冻结目标并波及相邻格位。",
        "mods": {
          "structKind": "delayed_bomb",
          "onHitElem": "freeze"
        }
      }
    },
    {
      "id": "whale_s1_martyr_link",
      "zh": "同潮代承",
      "icon": "⛓️",
      "color": "#0ea5e9",
      "elem": "freeze",
      "tag": "实体链接",
      "prefix": "同潮·",
      "doctrine": "guardian_bastion",
      "structKind": "unit_link",
      "targetSkillIdx": 2,
      "mutation": {
        "createLink": {
          "kind": "guard_share",
          "ratio": 0.5,
          "dur": 2,
          "cleanseOnTrigger": true
        }
      },
      "desc": "【结构突变】苦修代承契与队友建立「同潮链(2回合)」，分摊50%直伤并将队友1层异常转为自身护盾。",
      "addEff": {
        "type": "struct_whale_s1_martyr_link",
        "structKind": "unit_link",
        "mutationId": "whale_s1_martyr_link"
      },
      "passive": {
        "zh": "同潮承伤链·构型",
        "desc": "【结构突变】苦修代承契与队友建立「同潮链(2回合)」，分摊50%直伤并将队友1层异常转为自身护盾。",
        "mods": {
          "structKind": "unit_link",
          "onHitElem": "freeze"
        }
      }
    },
    {
      "id": "whale_s1_backline_tea",
      "zh": "净潮涤阵",
      "icon": "🍵",
      "color": "#34d399",
      "elem": "freeze",
      "tag": "射程改写",
      "prefix": "全阵·",
      "doctrine": "tempo_skirmisher",
      "structKind": "range_rewrite",
      "targetSkillIdx": 3,
      "mutation": {
        "fromRanksOverride": [
          1,
          2,
          3,
          4
        ],
        "targetScopeOverride": "all_allies",
        "swapSelfRank": 1
      },
      "desc": "【结构突变】净潮安神茶改写为任意站位可施放的全队净化茶雾，施放后自身自动突进至1号位顶阵。",
      "addEff": {
        "type": "struct_whale_s1_backline_tea",
        "structKind": "range_rewrite",
        "mutationId": "whale_s1_backline_tea"
      },
      "passive": {
        "zh": "全阵净潮域·构型",
        "desc": "【结构突变】净潮安神茶改写为任意站位可施放的全队净化茶雾，施放后自身自动突进至1号位顶阵。",
        "mods": {
          "structKind": "range_rewrite",
          "onHitElem": "freeze"
        }
      }
    }
  ],
  "gpt_dragon": [
    {
      "id": "dragon_s1_sky_stance",
      "zh": "凌空炽息",
      "icon": "🐉",
      "color": "#f97316",
      "elem": "burn",
      "tag": "双态切换",
      "prefix": "滞空·",
      "doctrine": "cleave_vanguard",
      "structKind": "stance_shift",
      "targetSkillIdx": 0,
      "mutation": {
        "setStance": "airborne",
        "meleeImmune": true,
        "deployTileZone": {
          "side": "enemy",
          "kind": "magma_strip",
          "dur": 2
        }
      },
      "desc": "【结构突变】炽焰龙息升空切换「滞空形态」，免疫近战攻击并在目标脚下铺设2回合熔岩格。",
      "addEff": {
        "type": "struct_dragon_s1_sky_stance",
        "structKind": "stance_shift",
        "mutationId": "dragon_s1_sky_stance"
      },
      "passive": {
        "zh": "滞空吐息态·构型",
        "desc": "【结构突变】炽焰龙息升空切换「滞空形态」，免疫近战攻击并在目标脚下铺设2回合熔岩格。",
        "mods": {
          "structKind": "stance_shift",
          "onHitElem": "burn"
        }
      }
    },
    {
      "id": "dragon_s1_meteor_dive",
      "zh": "陨翼破城",
      "icon": "☄️",
      "color": "#ef4444",
      "elem": "burn",
      "tag": "双态切换",
      "prefix": "俯冲·",
      "doctrine": "sniper_pierce",
      "structKind": "stance_shift",
      "targetSkillIdx": 4,
      "mutation": {
        "setStance": "grounded_dive",
        "targetScopeOverride": "front2",
        "addEffect": {
          "type": "stun",
          "dur": 1,
          "chance": 110
        }
      },
      "desc": "【结构突变】破阵龙冲从空中俯冲砸地切换「接地形态」，改写为前排双格重砸眩晕但自身解除近战免疫。",
      "addEff": {
        "type": "struct_dragon_s1_meteor_dive",
        "structKind": "stance_shift",
        "mutationId": "dragon_s1_meteor_dive"
      },
      "passive": {
        "zh": "俯冲砸地态·构型",
        "desc": "【结构突变】破阵龙冲从空中俯冲砸地切换「接地形态」，改写为前排双格重砸眩晕但自身解除近战免疫。",
        "mods": {
          "structKind": "stance_shift",
          "onHitElem": "burn"
        }
      }
    },
    {
      "id": "dragon_s1_cinder_bomb",
      "zh": "余烬焚印",
      "icon": "💣",
      "color": "#fb923c",
      "elem": "burn",
      "tag": "延迟引信",
      "prefix": "余烬·",
      "doctrine": "element_catalyst",
      "structKind": "delayed_bomb",
      "targetSkillIdx": 2,
      "mutation": {
        "plantBomb": {
          "id": "dragon_cinder_core",
          "turns": 1,
          "elem": "burn",
          "detonateOnPush": true
        }
      },
      "desc": "【结构突变】陨翼坠击改写为埋设「余烬核(1回合)」，若目标在倒计时内被推拉移位则立刻提前引爆。",
      "addEff": {
        "type": "struct_dragon_s1_cinder_bomb",
        "structKind": "delayed_bomb",
        "mutationId": "dragon_s1_cinder_bomb"
      },
      "passive": {
        "zh": "余烬延时核·构型",
        "desc": "【结构突变】陨翼坠击改写为埋设「余烬核(1回合)」，若目标在倒计时内被推拉移位则立刻提前引爆。",
        "mods": {
          "structKind": "delayed_bomb",
          "onHitElem": "burn"
        }
      }
    },
    {
      "id": "dragon_s1_roar_scatter",
      "zh": "震狱碎阵",
      "icon": "📢",
      "color": "#f59e0b",
      "elem": "burn",
      "tag": "强制换位",
      "prefix": "龙威·",
      "doctrine": "guardian_bastion",
      "structKind": "rank_disrupt",
      "targetSkillIdx": 3,
      "mutation": {
        "targetScopeOverride": "all",
        "addEffect": {
          "type": "shuffle",
          "chance": 115
        }
      },
      "desc": "【结构突变】震狱龙啸强制打乱敌方全体1–4号站位顺序，并打断所有后排蓄力预警。",
      "addEff": {
        "type": "struct_dragon_s1_roar_scatter",
        "structKind": "rank_disrupt",
        "mutationId": "dragon_s1_roar_scatter"
      },
      "passive": {
        "zh": "龙威碎阵吼·构型",
        "desc": "【结构突变】震狱龙啸强制打乱敌方全体1–4号站位顺序，并打断所有后排蓄力预警。",
        "mods": {
          "structKind": "rank_disrupt",
          "onHitElem": "burn"
        }
      }
    },
    {
      "id": "dragon_s1_molten_tile",
      "zh": "熔鳞焦土",
      "icon": "🛡️",
      "color": "#ea580c",
      "elem": "burn",
      "tag": "格位结界",
      "prefix": "泄压·",
      "doctrine": "tempo_skirmisher",
      "structKind": "tile_zone",
      "targetSkillIdx": 1,
      "mutation": {
        "deployTileZone": {
          "side": "hero",
          "kind": "molten_shell",
          "dur": 2,
          "onEnemyStrike": "inflict_burn"
        }
      },
      "desc": "【结构突变】龙鳞壁垒不再单纯叠甲，而在自身格位铺设「熔壳格(2回合)」，近战触碰者必吃灼烧。",
      "addEff": {
        "type": "struct_dragon_s1_molten_tile",
        "structKind": "tile_zone",
        "mutationId": "dragon_s1_molten_tile"
      },
      "passive": {
        "zh": "泄压熔壳格·构型",
        "desc": "【结构突变】龙鳞壁垒不再单纯叠甲，而在自身格位铺设「熔壳格(2回合)」，近战触碰者必吃灼烧。",
        "mods": {
          "structKind": "tile_zone",
          "onHitElem": "burn"
        }
      }
    }
  ],
  "claude_flame": [
    {
      "id": "flame_s1_torch_smite",
      "zh": "燃炬神罚",
      "icon": "🔥",
      "color": "#fbbf24",
      "elem": "burn",
      "tag": "火把交易",
      "prefix": "燃炬·",
      "doctrine": "cleave_vanguard",
      "structKind": "torch_trade",
      "targetSkillIdx": 0,
      "mutation": {
        "torchDelta": -25,
        "ignoreProt": true,
        "targetRanksOverride": [
          1,
          2,
          3,
          4
        ]
      },
      "desc": "【结构突变】日冕裁决直接消耗25点全局火把，改写为无视护甲与站位的全排神罚射线。",
      "addEff": {
        "type": "struct_flame_s1_torch_smite",
        "structKind": "torch_trade",
        "mutationId": "flame_s1_torch_smite"
      },
      "passive": {
        "zh": "燃炬破甲罚·构型",
        "desc": "【结构突变】日冕裁决直接消耗25点全局火把，改写为无视护甲与站位的全排神罚射线。",
        "mods": {
          "structKind": "torch_trade",
          "onHitElem": "burn"
        }
      }
    },
    {
      "id": "flame_s1_blood_beacon",
      "zh": "血燃圣炬",
      "icon": "☀️",
      "color": "#fde047",
      "elem": "burn",
      "tag": "火把交易",
      "prefix": "血燃·",
      "doctrine": "sniper_pierce",
      "structKind": "torch_trade",
      "targetSkillIdx": 2,
      "mutation": {
        "selfHpCostPct": 10,
        "torchDelta": 35,
        "revealStealth": true
      },
      "desc": "【结构突变】燃血圣灯牺牲10%当前生命瞬间拉升35点全局火把，并剥除敌方全体潜行。",
      "addEff": {
        "type": "struct_flame_s1_blood_beacon",
        "structKind": "torch_trade",
        "mutationId": "flame_s1_blood_beacon"
      },
      "passive": {
        "zh": "血燃照耀域·构型",
        "desc": "【结构突变】燃血圣灯牺牲10%当前生命瞬间拉升35点全局火把，并剥除敌方全体潜行。",
        "mods": {
          "structKind": "torch_trade",
          "onHitElem": "burn"
        }
      }
    },
    {
      "id": "flame_s1_sun_tile",
      "zh": "日冕焦域",
      "icon": "🌻",
      "color": "#f59e0b",
      "elem": "burn",
      "tag": "格位结界",
      "prefix": "日冕·",
      "doctrine": "element_catalyst",
      "structKind": "tile_zone",
      "targetSkillIdx": 1,
      "mutation": {
        "deployTileZone": {
          "side": "enemy",
          "kind": "solar_flare_tile",
          "dur": 2,
          "onEnter": "burn_and_mark"
        }
      },
      "desc": "【结构突变】阳炎花雨在敌方前两格种下「日冕格(2回合)」，敌方踏入或被推入时附加灼烧与标记。",
      "addEff": {
        "type": "struct_flame_s1_sun_tile",
        "structKind": "tile_zone",
        "mutationId": "flame_s1_sun_tile"
      },
      "passive": {
        "zh": "日冕灼烧格·构型",
        "desc": "【结构突变】阳炎花雨在敌方前两格种下「日冕格(2回合)」，敌方踏入或被推入时附加灼烧与标记。",
        "mods": {
          "structKind": "tile_zone",
          "onHitElem": "burn"
        }
      }
    },
    {
      "id": "flame_s1_delayed_pyre",
      "zh": "圣火焚葬",
      "icon": "⏳",
      "color": "#fb923c",
      "elem": "burn",
      "tag": "延迟引信",
      "prefix": "延时·",
      "doctrine": "guardian_bastion",
      "structKind": "delayed_bomb",
      "targetSkillIdx": 3,
      "mutation": {
        "plantBomb": {
          "id": "holy_pyre_fuse",
          "turns": 2,
          "elem": "burn",
          "scalesWithTorch": true
        }
      },
      "desc": "【结构突变】圣焰耀斑爆改写为「圣火引信(2回合)」，引爆时若火把≥75则额外扩散至敌方全体。",
      "addEff": {
        "type": "struct_flame_s1_delayed_pyre",
        "structKind": "delayed_bomb",
        "mutationId": "flame_s1_delayed_pyre"
      },
      "passive": {
        "zh": "延时圣火葬·构型",
        "desc": "【结构突变】圣焰耀斑爆改写为「圣火引信(2回合)」，引爆时若火把≥75则额外扩散至敌方全体。",
        "mods": {
          "structKind": "delayed_bomb",
          "onHitElem": "burn"
        }
      }
    },
    {
      "id": "flame_s1_hearth_link",
      "zh": "圣火共明",
      "icon": "🕯️",
      "color": "#fcd34d",
      "elem": "burn",
      "tag": "实体链接",
      "prefix": "暖炉·",
      "doctrine": "tempo_skirmisher",
      "structKind": "unit_link",
      "targetSkillIdx": 4,
      "mutation": {
        "createLink": {
          "kind": "stress_absorb_to_torch",
          "dur": 2
        }
      },
      "desc": "【结构突变】暖阳心火盾与队友结成「共明链(2回合)」，队友每受10点压力即转化为+5全局火把。",
      "addEff": {
        "type": "struct_flame_s1_hearth_link",
        "structKind": "unit_link",
        "mutationId": "flame_s1_hearth_link"
      },
      "passive": {
        "zh": "暖炉共明链·构型",
        "desc": "【结构突变】暖阳心火盾与队友结成「共明链(2回合)」，队友每受10点压力即转化为+5全局火把。",
        "mods": {
          "structKind": "unit_link",
          "onHitElem": "burn"
        }
      }
    }
  ],
  "gemini_cat": [
    {
      "id": "cat_s1_solar_form",
      "zh": "昼阳贯锋",
      "icon": "☀️",
      "color": "#facc15",
      "elem": "void",
      "tag": "双态切换",
      "prefix": "昼阳·",
      "doctrine": "cleave_vanguard",
      "structKind": "stance_shift",
      "targetSkillIdx": 1,
      "mutation": {
        "setStance": "day_solar",
        "targetScopeOverride": "pierce_1_3"
      },
      "desc": "【结构突变】破晓利爪切换「昼阳形态」，技能改写为穿透1+3号位的直线星光贯刺。",
      "addEff": {
        "type": "struct_cat_s1_solar_form",
        "structKind": "stance_shift",
        "mutationId": "cat_s1_solar_form"
      },
      "passive": {
        "zh": "昼阳穿刺态·构型",
        "desc": "【结构突变】破晓利爪切换「昼阳形态」，技能改写为穿透1+3号位的直线星光贯刺。",
        "mods": {
          "structKind": "stance_shift",
          "onHitElem": "void"
        }
      }
    },
    {
      "id": "cat_s1_lunar_form",
      "zh": "夜幕潜影",
      "icon": "🌙",
      "color": "#818cf8",
      "elem": "void",
      "tag": "双态切换",
      "prefix": "夜幕·",
      "doctrine": "sniper_pierce",
      "structKind": "stance_shift",
      "targetSkillIdx": 2,
      "mutation": {
        "setStance": "night_lunar",
        "grantStealth": 1,
        "targetRanksOverride": [
          3,
          4
        ]
      },
      "desc": "【结构突变】夜幕折星雷切换「夜幕形态」，自身进入1回合潜行并将星矢锁定敌方3–4号位。",
      "addEff": {
        "type": "struct_cat_s1_lunar_form",
        "structKind": "stance_shift",
        "mutationId": "cat_s1_lunar_form"
      },
      "passive": {
        "zh": "夜幕隐匿态·构型",
        "desc": "【结构突变】夜幕折星雷切换「夜幕形态」，自身进入1回合潜行并将星矢锁定敌方3–4号位。",
        "mods": {
          "structKind": "stance_shift",
          "onHitElem": "void"
        }
      }
    },
    {
      "id": "cat_s1_phase_swap",
      "zh": "双相折跃",
      "icon": "✨",
      "color": "#a78bfa",
      "elem": "void",
      "tag": "强制换位",
      "prefix": "双相·",
      "doctrine": "element_catalyst",
      "structKind": "rank_disrupt",
      "targetSkillIdx": 3,
      "mutation": {
        "swapWithAlly": true,
        "leaveDecoyTile": true
      },
      "desc": "【结构突变】双相星轨步与任意队友互换站位，并在原格留下1回合「星影替身格」吸收下次单体攻击。",
      "addEff": {
        "type": "struct_cat_s1_phase_swap",
        "structKind": "rank_disrupt",
        "mutationId": "cat_s1_phase_swap"
      },
      "passive": {
        "zh": "双相换位影·构型",
        "desc": "【结构突变】双相星轨步与任意队友互换站位，并在原格留下1回合「星影替身格」吸收下次单体攻击。",
        "mods": {
          "structKind": "rank_disrupt",
          "onHitElem": "void"
        }
      }
    },
    {
      "id": "cat_s1_rift_bomb",
      "zh": "裂隙星印",
      "icon": "🌌",
      "color": "#c084fc",
      "elem": "void",
      "tag": "延迟引信",
      "prefix": "维度·",
      "doctrine": "guardian_bastion",
      "structKind": "delayed_bomb",
      "targetSkillIdx": 0,
      "mutation": {
        "plantBomb": {
          "id": "astral_fold_bomb",
          "turns": 1,
          "swapOnDetonate": true
        }
      },
      "desc": "【结构突变】星界幻影袭埋下「维度折叠引信(1回合)」，引爆时强制将目标与队尾敌人对调站位。",
      "addEff": {
        "type": "struct_cat_s1_rift_bomb",
        "structKind": "delayed_bomb",
        "mutationId": "cat_s1_rift_bomb"
      },
      "passive": {
        "zh": "维度折叠雷·构型",
        "desc": "【结构突变】星界幻影袭埋下「维度折叠引信(1回合)」，引爆时强制将目标与队尾敌人对调站位。",
        "mods": {
          "structKind": "delayed_bomb",
          "onHitElem": "void"
        }
      }
    },
    {
      "id": "cat_s1_twin_tether",
      "zh": "双星共鸣",
      "icon": "🔗",
      "color": "#6366f1",
      "elem": "void",
      "tag": "实体链接",
      "prefix": "双子·",
      "doctrine": "tempo_skirmisher",
      "structKind": "unit_link",
      "targetSkillIdx": 4,
      "mutation": {
        "createLink": {
          "kind": "enemy_echo_damage",
          "ratio": 0.4,
          "dur": 2
        }
      },
      "desc": "【结构突变】双星锁链将两名敌人绑成「星索链(2回合)」，任一目标受元素反应时另一目标同步承受40%溅射。",
      "addEff": {
        "type": "struct_cat_s1_twin_tether",
        "structKind": "unit_link",
        "mutationId": "cat_s1_twin_tether"
      },
      "passive": {
        "zh": "双子星索链·构型",
        "desc": "【结构突变】双星锁链将两名敌人绑成「星索链(2回合)」，任一目标受元素反应时另一目标同步承受40%溅射。",
        "mods": {
          "structKind": "unit_link",
          "onHitElem": "void"
        }
      }
    }
  ],
  "grok_vamp": [
    {
      "id": "vamp_s1_blood_tether",
      "zh": "血契透支",
      "icon": "🩸",
      "color": "#e11d48",
      "elem": "bleed",
      "tag": "实体链接",
      "prefix": "鲜血·",
      "doctrine": "cleave_vanguard",
      "structKind": "unit_link",
      "targetSkillIdx": 2,
      "mutation": {
        "createLink": {
          "kind": "blood_siphon_transfer",
          "ratio": 0.45,
          "dur": 2
        }
      },
      "desc": "【结构突变】血宴幕帘将自身与目标绑为「鲜血链接(2回合)」：目标掉血自身回血，自身受击45%转嫁目标。",
      "addEff": {
        "type": "struct_vamp_s1_blood_tether",
        "structKind": "unit_link",
        "mutationId": "vamp_s1_blood_tether"
      },
      "passive": {
        "zh": "鲜血透支链·构型",
        "desc": "【结构突变】血宴幕帘将自身与目标绑为「鲜血链接(2回合)」：目标掉血自身回血，自身受击45%转嫁目标。",
        "mods": {
          "structKind": "unit_link",
          "onHitElem": "bleed"
        }
      }
    },
    {
      "id": "vamp_s1_crimson_trap",
      "zh": "猩红血池",
      "icon": "🦇",
      "color": "#be123c",
      "elem": "bleed",
      "tag": "格位结界",
      "prefix": "血池·",
      "doctrine": "sniper_pierce",
      "structKind": "tile_zone",
      "targetSkillIdx": 0,
      "mutation": {
        "deployTileZone": {
          "side": "enemy",
          "kind": "crimson_pool",
          "dur": 2,
          "onTurnEnd": "bleed_and_heal_caster"
        }
      },
      "desc": "【结构突变】绯红恶语咒在目标脚下化出「血池格(2回合)」，停留其中的敌人回合末流血并反哺吸血鬼生命。",
      "addEff": {
        "type": "struct_vamp_s1_crimson_trap",
        "structKind": "tile_zone",
        "mutationId": "vamp_s1_crimson_trap"
      },
      "passive": {
        "zh": "血池陷落格·构型",
        "desc": "【结构突变】绯红恶语咒在目标脚下化出「血池格(2回合)」，停留其中的敌人回合末流血并反哺吸血鬼生命。",
        "mods": {
          "structKind": "tile_zone",
          "onHitElem": "bleed"
        }
      }
    },
    {
      "id": "vamp_s1_clot_bomb",
      "zh": "凝血绝印",
      "icon": "💢",
      "color": "#f43f5e",
      "elem": "bleed",
      "tag": "延迟引信",
      "prefix": "凝血·",
      "doctrine": "element_catalyst",
      "structKind": "delayed_bomb",
      "targetSkillIdx": 4,
      "mutation": {
        "plantBomb": {
          "id": "blood_clot_bomb",
          "turns": 2,
          "detonateAllBleed": true
        }
      },
      "desc": "【结构突变】圣杯凝血爆改为埋设「凝血定时咒(2回合)」，引爆时立刻结算目标身上全部剩余流血层数。",
      "addEff": {
        "type": "struct_vamp_s1_clot_bomb",
        "structKind": "delayed_bomb",
        "mutationId": "vamp_s1_clot_bomb"
      },
      "passive": {
        "zh": "凝血延时爆·构型",
        "desc": "【结构突变】圣杯凝血爆改为埋设「凝血定时咒(2回合)」，引爆时立刻结算目标身上全部剩余流血层数。",
        "mods": {
          "structKind": "delayed_bomb",
          "onHitElem": "bleed"
        }
      }
    },
    {
      "id": "vamp_s1_bat_stance",
      "zh": "血雾化蝠",
      "icon": "🌑",
      "color": "#9f1239",
      "elem": "bleed",
      "tag": "双态切换",
      "prefix": "蝠群·",
      "doctrine": "guardian_bastion",
      "structKind": "stance_shift",
      "targetSkillIdx": 3,
      "mutation": {
        "setStance": "bat_swarm",
        "fromRanksOverride": [
          1,
          2,
          3,
          4
        ],
        "pushSelfBack": 2
      },
      "desc": "【结构突变】沸血反击切换「蝠群形态」并后撤2格，期间所有咬击改写为全排远程血蝠穿透。",
      "addEff": {
        "type": "struct_vamp_s1_bat_stance",
        "structKind": "stance_shift",
        "mutationId": "vamp_s1_bat_stance"
      },
      "passive": {
        "zh": "蝠群虚化态·构型",
        "desc": "【结构突变】沸血反击切换「蝠群形态」并后撤2格，期间所有咬击改写为全排远程血蝠穿透。",
        "mods": {
          "structKind": "stance_shift",
          "onHitElem": "bleed"
        }
      }
    },
    {
      "id": "vamp_s1_fang_pull",
      "zh": "噬喉拖杀",
      "icon": "🦷",
      "color": "#fb7185",
      "elem": "bleed",
      "tag": "强制换位",
      "prefix": "噬喉·",
      "doctrine": "tempo_skirmisher",
      "structKind": "rank_disrupt",
      "targetSkillIdx": 1,
      "mutation": {
        "targetRanksOverride": [
          1,
          2,
          3
        ],
        "addEffect": {
          "type": "pull",
          "delta": -1,
          "chance": 115
        }
      },
      "desc": "【结构突变】猩红噬咬改写为可咬击3号位并将猎物拖前1格，若目标处于流血则额外触发鲜血链接续杯。",
      "addEff": {
        "type": "struct_vamp_s1_fang_pull",
        "structKind": "rank_disrupt",
        "mutationId": "vamp_s1_fang_pull"
      },
      "passive": {
        "zh": "噬喉拽杀牙·构型",
        "desc": "【结构突变】猩红噬咬改写为可咬击3号位并将猎物拖前1格，若目标处于流血则额外触发鲜血链接续杯。",
        "mods": {
          "structKind": "rank_disrupt",
          "onHitElem": "bleed"
        }
      }
    }
  ],
  "minimax_conch": [
    {
      "id": "mmx_s1_sonic_zone",
      "zh": "共鸣音域",
      "icon": "🐚",
      "color": "#38bdf8",
      "elem": "freeze",
      "tag": "格位结界",
      "prefix": "共鸣·",
      "doctrine": "cleave_vanguard",
      "structKind": "tile_zone",
      "targetSkillIdx": 1,
      "mutation": {
        "deployTileZone": {
          "side": "hero",
          "kind": "resonance_stage",
          "dur": 2,
          "onAllyAct": "heal_stress_and_echo"
        }
      },
      "desc": "【结构突变】潮汐咏叹调在我方格位展开「共鸣音域(2回合)」，站在此格出手的队友减压并触发音波回响。",
      "addEff": {
        "type": "struct_mmx_s1_sonic_zone",
        "structKind": "tile_zone",
        "mutationId": "mmx_s1_sonic_zone"
      },
      "passive": {
        "zh": "共鸣音域格·构型",
        "desc": "【结构突变】潮汐咏叹调在我方格位展开「共鸣音域(2回合)」，站在此格出手的队友减压并触发音波回响。",
        "mods": {
          "structKind": "tile_zone",
          "onHitElem": "freeze"
        }
      }
    },
    {
      "id": "mmx_s1_duo_stance",
      "zh": "强弱双拍",
      "icon": "🎵",
      "color": "#60a5fa",
      "elem": "freeze",
      "tag": "双态切换",
      "prefix": "强弱·",
      "doctrine": "sniper_pierce",
      "structKind": "stance_shift",
      "targetSkillIdx": 2,
      "mutation": {
        "setStance": "forte_allegro",
        "toggleOnCast": true
      },
      "desc": "【结构突变】珊瑚双拍奏切换「强拍/弱拍双形态」：强拍群体破防、弱拍全队护盾净压。",
      "addEff": {
        "type": "struct_mmx_s1_duo_stance",
        "structKind": "stance_shift",
        "mutationId": "mmx_s1_duo_stance"
      },
      "passive": {
        "zh": "强弱拍双态·构型",
        "desc": "【结构突变】珊瑚双拍奏切换「强拍/弱拍双形态」：强拍群体破防、弱拍全队护盾净压。",
        "mods": {
          "structKind": "stance_shift",
          "onHitElem": "freeze"
        }
      }
    },
    {
      "id": "mmx_s1_siren_pull",
      "zh": "塞壬暗流",
      "icon": "🌊",
      "color": "#0ea5e9",
      "elem": "freeze",
      "tag": "强制换位",
      "prefix": "海妖·",
      "doctrine": "element_catalyst",
      "structKind": "rank_disrupt",
      "targetSkillIdx": 3,
      "mutation": {
        "targetScopeOverride": "back2",
        "addEffect": {
          "type": "pull",
          "delta": -1,
          "chance": 115
        }
      },
      "desc": "【结构突变】塞壬寒歌改写为锁定后排双格并同时前拉1格，强制打散远程阵容。",
      "addEff": {
        "type": "struct_mmx_s1_siren_pull",
        "structKind": "rank_disrupt",
        "mutationId": "mmx_s1_siren_pull"
      },
      "passive": {
        "zh": "海妖诱潮拉·构型",
        "desc": "【结构突变】塞壬寒歌改写为锁定后排双格并同时前拉1格，强制打散远程阵容。",
        "mods": {
          "structKind": "rank_disrupt",
          "onHitElem": "freeze"
        }
      }
    },
    {
      "id": "mmx_s1_echo_bomb",
      "zh": "余音碎盾",
      "icon": "🔔",
      "color": "#818cf8",
      "elem": "freeze",
      "tag": "延迟引信",
      "prefix": "延迟·",
      "doctrine": "guardian_bastion",
      "structKind": "delayed_bomb",
      "targetSkillIdx": 4,
      "mutation": {
        "plantBomb": {
          "id": "crescendo_chord",
          "turns": 1,
          "repeatLastSkillAtHalf": true
        }
      },
      "desc": "【结构突变】螺壳共鸣章埋下「延迟和弦(1回合)」，下回合末自动再回放一次本回合最高元素技。",
      "addEff": {
        "type": "struct_mmx_s1_echo_bomb",
        "structKind": "delayed_bomb",
        "mutationId": "mmx_s1_echo_bomb"
      },
      "passive": {
        "zh": "延迟和弦爆·构型",
        "desc": "【结构突变】螺壳共鸣章埋下「延迟和弦(1回合)」，下回合末自动再回放一次本回合最高元素技。",
        "mods": {
          "structKind": "delayed_bomb",
          "onHitElem": "freeze"
        }
      }
    },
    {
      "id": "mmx_s1_harmony_link",
      "zh": "潮汐和声",
      "icon": "🎼",
      "color": "#2dd4bf",
      "elem": "freeze",
      "tag": "实体链接",
      "prefix": "和声·",
      "doctrine": "tempo_skirmisher",
      "structKind": "unit_link",
      "targetSkillIdx": 0,
      "mutation": {
        "createLink": {
          "kind": "ally_chord_share",
          "dur": 2
        }
      },
      "desc": "【结构突变】螺音穿刺同时连结1名队友进入「和声链(2回合)」，海螺每次治疗或减压同步共享给连结队友。",
      "addEff": {
        "type": "struct_mmx_s1_harmony_link",
        "structKind": "unit_link",
        "mutationId": "mmx_s1_harmony_link"
      },
      "passive": {
        "zh": "和声共鸣链·构型",
        "desc": "【结构突变】螺音穿刺同时连结1名队友进入「和声链(2回合)」，海螺每次治疗或减压同步共享给连结队友。",
        "mods": {
          "structKind": "unit_link",
          "onHitElem": "freeze"
        }
      }
    }
  ],
  "kimi_moon": [
    {
      "id": "kimi_s1_snipe_rewrite",
      "zh": "贯阵月狙",
      "icon": "🌙",
      "color": "#e2e8f0",
      "elem": "sunder",
      "tag": "射程改写",
      "prefix": "全排·",
      "doctrine": "cleave_vanguard",
      "structKind": "range_rewrite",
      "targetSkillIdx": 0,
      "mutation": {
        "fromRanksOverride": [
          1,
          2,
          3,
          4
        ],
        "targetRanksOverride": [
          1,
          2,
          3,
          4
        ],
        "ignoreGuard": true
      },
      "desc": "【结构突变】月轮赏金狙改写为无视护卫与站位限制的1–4号位全图点杀。",
      "addEff": {
        "type": "struct_kimi_s1_snipe_rewrite",
        "structKind": "range_rewrite",
        "mutationId": "kimi_s1_snipe_rewrite"
      },
      "passive": {
        "zh": "全排月轮狙·构型",
        "desc": "【结构突变】月轮赏金狙改写为无视护卫与站位限制的1–4号位全图点杀。",
        "mods": {
          "structKind": "range_rewrite",
          "onHitElem": "sunder"
        }
      }
    },
    {
      "id": "kimi_s1_bounty_bomb",
      "zh": "死刑悬赏",
      "icon": "🎯",
      "color": "#facc15",
      "elem": "sunder",
      "tag": "延迟引信",
      "prefix": "悬赏·",
      "doctrine": "sniper_pierce",
      "structKind": "delayed_bomb",
      "targetSkillIdx": 1,
      "mutation": {
        "plantBomb": {
          "id": "silver_bounty_timer",
          "turns": 2,
          "executeBelowPct": 25
        }
      },
      "desc": "【结构突变】银月悬赏印附加「定时处决印(2回合)」，倒计时结束时若目标血量低于25%直接斩杀。",
      "addEff": {
        "type": "struct_kimi_s1_bounty_bomb",
        "structKind": "delayed_bomb",
        "mutationId": "kimi_s1_bounty_bomb"
      },
      "passive": {
        "zh": "悬赏定时印·构型",
        "desc": "【结构突变】银月悬赏印附加「定时处决印(2回合)」，倒计时结束时若目标血量低于25%直接斩杀。",
        "mods": {
          "structKind": "delayed_bomb",
          "onHitElem": "sunder"
        }
      }
    },
    {
      "id": "kimi_s1_flare_torch",
      "zh": "月辉破隐",
      "icon": "🔦",
      "color": "#fde047",
      "elem": "sunder",
      "tag": "火把交易",
      "prefix": "信号·",
      "doctrine": "element_catalyst",
      "structKind": "torch_trade",
      "targetSkillIdx": 3,
      "mutation": {
        "torchDelta": 25,
        "deployTileZone": {
          "side": "enemy",
          "kind": "moon_spotlight",
          "dur": 2
        }
      },
      "desc": "【结构突变】月辉照明弹拉升25点全局火把并在敌方后排立起「月光聚光格(2回合)」，破除潜行与闪避。",
      "addEff": {
        "type": "struct_kimi_s1_flare_torch",
        "structKind": "torch_trade",
        "mutationId": "kimi_s1_flare_torch"
      },
      "passive": {
        "zh": "信号照明域·构型",
        "desc": "【结构突变】月辉照明弹拉升25点全局火把并在敌方后排立起「月光聚光格(2回合)」，破除潜行与闪避。",
        "mods": {
          "structKind": "torch_trade",
          "onHitElem": "sunder"
        }
      }
    },
    {
      "id": "kimi_s1_hook_swap",
      "zh": "银钩错位",
      "icon": "🪝",
      "color": "#94a3b8",
      "elem": "sunder",
      "tag": "强制换位",
      "prefix": "钩锁·",
      "doctrine": "guardian_bastion",
      "structKind": "rank_disrupt",
      "targetSkillIdx": 4,
      "mutation": {
        "pushSelfBack": 2,
        "pullTargetForward": 2
      },
      "desc": "【结构突变】银钩撤步同时将自己撤至4号位并将目标强拉2格至前排暴露给近战队友。",
      "addEff": {
        "type": "struct_kimi_s1_hook_swap",
        "structKind": "rank_disrupt",
        "mutationId": "kimi_s1_hook_swap"
      },
      "passive": {
        "zh": "钩锁逆向换·构型",
        "desc": "【结构突变】银钩撤步同时将自己撤至4号位并将目标强拉2格至前排暴露给近战队友。",
        "mods": {
          "structKind": "rank_disrupt",
          "onHitElem": "sunder"
        }
      }
    },
    {
      "id": "kimi_s1_barrage_zone",
      "zh": "新月封锁",
      "icon": "🌠",
      "color": "#cbd5e1",
      "elem": "sunder",
      "tag": "格位结界",
      "prefix": "新月·",
      "doctrine": "tempo_skirmisher",
      "structKind": "tile_zone",
      "targetSkillIdx": 2,
      "mutation": {
        "deployTileZone": {
          "side": "enemy",
          "kind": "crescent_killzone",
          "dur": 2,
          "onMove": "trigger_snipe"
        }
      },
      "desc": "【结构突变】新月弹幕射在敌方2–3号位布设「月轮封锁区(2回合)」，敌人移出或移入时自动补射一箭。",
      "addEff": {
        "type": "struct_kimi_s1_barrage_zone",
        "structKind": "tile_zone",
        "mutationId": "kimi_s1_barrage_zone"
      },
      "passive": {
        "zh": "新月弹幕区·构型",
        "desc": "【结构突变】新月弹幕射在敌方2–3号位布设「月轮封锁区(2回合)」，敌人移出或移入时自动补射一箭。",
        "mods": {
          "structKind": "tile_zone",
          "onHitElem": "sunder"
        }
      }
    }
  ],
  "glm_fox": [
    {
      "id": "fox_s1_ink_trap",
      "zh": "狐火墨阵",
      "icon": "🦊",
      "color": "#f97316",
      "elem": "burn",
      "tag": "格位陷阱",
      "prefix": "墨阵·",
      "doctrine": "cleave_vanguard",
      "structKind": "tile_zone",
      "targetSkillIdx": 0,
      "mutation": {
        "deployTileZone": {
          "side": "enemy",
          "kind": "foxfire_ink_tile",
          "dur": 2,
          "onEnter": "burn_and_blind"
        }
      },
      "desc": "【结构突变】狐火秘录篇在目标格位铺设「狐火墨阵(2回合)」，敌方踏入或换位入格即吃灼烧与致盲。",
      "addEff": {
        "type": "struct_fox_s1_ink_trap",
        "structKind": "tile_zone",
        "mutationId": "fox_s1_ink_trap"
      },
      "passive": {
        "zh": "狐火墨阵格·构型",
        "desc": "【结构突变】狐火秘录篇在目标格位铺设「狐火墨阵(2回合)」，敌方踏入或换位入格即吃灼烧与致盲。",
        "mods": {
          "structKind": "tile_zone",
          "onHitElem": "burn"
        }
      }
    },
    {
      "id": "fox_s1_blackout_torch",
      "zh": "熄灯暗幕",
      "icon": "🕯️",
      "color": "#6366f1",
      "elem": "curse",
      "tag": "火把交易",
      "prefix": "熄幕·",
      "doctrine": "sniper_pierce",
      "structKind": "torch_trade",
      "targetSkillIdx": 1,
      "mutation": {
        "torchDelta": -20,
        "grantStealth": 1,
        "targetScopeOverride": "all"
      },
      "desc": "【结构突变】熄灯讲经阵主动压暗20点全局火把，自身进入潜行并改写为敌方全体催眠减命中。",
      "addEff": {
        "type": "struct_fox_s1_blackout_torch",
        "structKind": "torch_trade",
        "mutationId": "fox_s1_blackout_torch"
      },
      "passive": {
        "zh": "熄灯暗幕潮·构型",
        "desc": "【结构突变】熄灯讲经阵主动压暗20点全局火把，自身进入潜行并改写为敌方全体催眠减命中。",
        "mods": {
          "structKind": "torch_trade",
          "onHitElem": "curse"
        }
      }
    },
    {
      "id": "fox_s1_soul_tether",
      "zh": "九尾窃魂",
      "icon": "⛓️",
      "color": "#a855f7",
      "elem": "void",
      "tag": "灵魂链接",
      "prefix": "窃魂·",
      "doctrine": "element_catalyst",
      "structKind": "unit_link",
      "targetSkillIdx": 2,
      "mutation": {
        "createLink": {
          "kind": "buff_steal_tether",
          "dur": 2
        }
      },
      "desc": "【结构突变】九尾窃魂典将目标与自身结成「窃魂链(2回合)」，目标获得任何增益时自动转移给GLM 狐狸。",
      "addEff": {
        "type": "struct_fox_s1_soul_tether",
        "structKind": "unit_link",
        "mutationId": "fox_s1_soul_tether"
      },
      "passive": {
        "zh": "九尾窃魂链·构型",
        "desc": "【结构突变】九尾窃魂典将目标与自身结成「窃魂链(2回合)」，目标获得任何增益时自动转移给GLM 狐狸。",
        "mods": {
          "structKind": "unit_link",
          "onHitElem": "void"
        }
      }
    },
    {
      "id": "fox_s1_mist_stance",
      "zh": "幻狐迷踪",
      "icon": "🌫️",
      "color": "#818cf8",
      "elem": "void",
      "tag": "双态切换",
      "prefix": "幻狐·",
      "doctrine": "guardian_bastion",
      "structKind": "stance_shift",
      "targetSkillIdx": 3,
      "mutation": {
        "setStance": "phantom_fox",
        "swapSelfRank": 4,
        "leaveDecoyTile": true
      },
      "desc": "【结构突变】幽影狐雾阵切换「幻狐形态」并闪退至4号位，在原格留下替身吸收下次攻击。",
      "addEff": {
        "type": "struct_fox_s1_mist_stance",
        "structKind": "stance_shift",
        "mutationId": "fox_s1_mist_stance"
      },
      "passive": {
        "zh": "幻狐虚实态·构型",
        "desc": "【结构突变】幽影狐雾阵切换「幻狐形态」并闪退至4号位，在原格留下替身吸收下次攻击。",
        "mods": {
          "structKind": "stance_shift",
          "onHitElem": "void"
        }
      }
    },
    {
      "id": "fox_s1_acupoint_bomb",
      "zh": "寒霜封脉",
      "icon": "❄️",
      "color": "#38bdf8",
      "elem": "freeze",
      "tag": "延迟引信",
      "prefix": "冻穴·",
      "doctrine": "tempo_skirmisher",
      "structKind": "delayed_bomb",
      "targetSkillIdx": 4,
      "mutation": {
        "plantBomb": {
          "id": "frost_acupoint_seal",
          "turns": 2,
          "elem": "freeze",
          "stunOnDetonate": true
        }
      },
      "desc": "【结构突变】霜尾点穴手在目标体内封入「霜穴引信(2回合)」，倒计时归零时冻结并打断蓄力。",
      "addEff": {
        "type": "struct_fox_s1_acupoint_bomb",
        "structKind": "delayed_bomb",
        "mutationId": "fox_s1_acupoint_bomb"
      },
      "passive": {
        "zh": "寒霜延时穴·构型",
        "desc": "【结构突变】霜尾点穴手在目标体内封入「霜穴引信(2回合)」，倒计时归零时冻结并打断蓄力。",
        "mods": {
          "structKind": "delayed_bomb",
          "onHitElem": "freeze"
        }
      }
    }
  ],
  "qwen_summon": [
    {
      "id": "qwen_s1_hive_tile",
      "zh": "感电蜂巢",
      "icon": "🐝",
      "color": "#facc15",
      "elem": "shock",
      "tag": "格位部署",
      "prefix": "蜂域·",
      "doctrine": "cleave_vanguard",
      "structKind": "tile_zone",
      "targetSkillIdx": 0,
      "mutation": {
        "deployTileZone": {
          "side": "enemy",
          "kind": "shock_hive_tile",
          "dur": 2,
          "onTurnEnd": "shock_pulse"
        }
      },
      "desc": "【结构突变】感电机蜂阵在敌方前排布设「电蜂巢格(2回合)」，每回合末对格内敌人释放感电脉冲。",
      "addEff": {
        "type": "struct_qwen_s1_hive_tile",
        "structKind": "tile_zone",
        "mutationId": "qwen_s1_hive_tile"
      },
      "passive": {
        "zh": "蜂巢雷域格·构型",
        "desc": "【结构突变】感电机蜂阵在敌方前排布设「电蜂巢格(2回合)」，每回合末对格内敌人释放感电脉冲。",
        "mods": {
          "structKind": "tile_zone",
          "onHitElem": "shock"
        }
      }
    },
    {
      "id": "qwen_s1_crossfire_range",
      "zh": "全域集火",
      "icon": "🎯",
      "color": "#38bdf8",
      "elem": "shock",
      "tag": "射程改写",
      "prefix": "集火·",
      "doctrine": "sniper_pierce",
      "structKind": "range_rewrite",
      "targetSkillIdx": 1,
      "mutation": {
        "fromRanksOverride": [
          1,
          2,
          3,
          4
        ],
        "targetRanksOverride": [
          1,
          2,
          3,
          4
        ],
        "ignoreGuard": true
      },
      "desc": "【结构突变】机群集火改写为无视护卫的全排锁定，强制所有已部署召唤体同时转向该目标。",
      "addEff": {
        "type": "struct_qwen_s1_crossfire_range",
        "structKind": "range_rewrite",
        "mutationId": "qwen_s1_crossfire_range"
      },
      "passive": {
        "zh": "全域集火网·构型",
        "desc": "【结构突变】机群集火改写为无视护卫的全排锁定，强制所有已部署召唤体同时转向该目标。",
        "mods": {
          "structKind": "range_rewrite",
          "onHitElem": "shock"
        }
      }
    },
    {
      "id": "qwen_s1_pyro_sentry_stance",
      "zh": "烈焰哨阵",
      "icon": "🔥",
      "color": "#fb923c",
      "elem": "burn",
      "tag": "双态切换",
      "prefix": "炮台·",
      "doctrine": "element_catalyst",
      "structKind": "stance_shift",
      "targetSkillIdx": 2,
      "mutation": {
        "setStance": "sentry_overdrive",
        "deployTileZone": {
          "side": "hero",
          "kind": "flame_turret_pad",
          "dur": 2
        }
      },
      "desc": "【结构突变】烈焰哨兵阵切换「超载炮台态」，在脚下架设火炮格并让普攻改为双格扫射。",
      "addEff": {
        "type": "struct_qwen_s1_pyro_sentry_stance",
        "structKind": "stance_shift",
        "mutationId": "qwen_s1_pyro_sentry_stance"
      },
      "passive": {
        "zh": "哨兵炮台态·构型",
        "desc": "【结构突变】烈焰哨兵阵切换「超载炮台态」，在脚下架设火炮格并让普攻改为双格扫射。",
        "mods": {
          "structKind": "stance_shift",
          "onHitElem": "burn"
        }
      }
    },
    {
      "id": "qwen_s1_spirit_link",
      "zh": "灵阵共生",
      "icon": "🔗",
      "color": "#34d399",
      "elem": "heal",
      "tag": "实体联动",
      "prefix": "灵链·",
      "doctrine": "guardian_bastion",
      "structKind": "unit_link",
      "targetSkillIdx": 3,
      "mutation": {
        "createLink": {
          "kind": "summon_sacrifice_guard",
          "dur": 2
        }
      },
      "desc": "【结构突变】灵阵献祭愈将濒危队友与机蜂连成「共生链(2回合)」，致命伤害优先由机蜂代承。",
      "addEff": {
        "type": "struct_qwen_s1_spirit_link",
        "structKind": "unit_link",
        "mutationId": "qwen_s1_spirit_link"
      },
      "passive": {
        "zh": "灵阵共生链·构型",
        "desc": "【结构突变】灵阵献祭愈将濒危队友与机蜂连成「共生链(2回合)」，致命伤害优先由机蜂代承。",
        "mods": {
          "structKind": "unit_link",
          "onHitElem": "heal"
        }
      }
    },
    {
      "id": "qwen_s1_swarm_bomb",
      "zh": "超载蜂群",
      "icon": "💣",
      "color": "#ef4444",
      "elem": "shock",
      "tag": "延迟引信",
      "prefix": "蜂核·",
      "doctrine": "tempo_skirmisher",
      "structKind": "delayed_bomb",
      "targetSkillIdx": 4,
      "mutation": {
        "plantBomb": {
          "id": "swarm_overload_core",
          "turns": 1,
          "elem": "shock",
          "splashAdj": true
        }
      },
      "desc": "【结构突变】蜂群过载终结改写为埋设「蜂群延时核(1回合)」，引爆时将感电扩散至左右相邻格。",
      "addEff": {
        "type": "struct_qwen_s1_swarm_bomb",
        "structKind": "delayed_bomb",
        "mutationId": "qwen_s1_swarm_bomb"
      },
      "passive": {
        "zh": "蜂群延时核·构型",
        "desc": "【结构突变】蜂群过载终结改写为埋设「蜂群延时核(1回合)」，引爆时将感电扩散至左右相邻格。",
        "mods": {
          "structKind": "delayed_bomb",
          "onHitElem": "shock"
        }
      }
    }
  ],
  "mistral_baguette": [
    {
      "id": "mis_s1_lunge_rewrite",
      "zh": "贯阵突刺",
      "icon": "🥖",
      "color": "#f59e0b",
      "elem": "sunder",
      "tag": "射程改写",
      "prefix": "穿刺·",
      "doctrine": "cleave_vanguard",
      "structKind": "range_rewrite",
      "targetSkillIdx": 0,
      "mutation": {
        "fromRanksOverride": [
          1,
          2,
          3
        ],
        "targetScopeOverride": "pierce_1_2",
        "swapSelfRank": 1
      },
      "desc": "【结构突变】剑锋突刺可从3号位突进至1号位，并将攻击改写为穿透敌方前两格的直线突刺。",
      "addEff": {
        "type": "struct_mis_s1_lunge_rewrite",
        "structKind": "range_rewrite",
        "mutationId": "mis_s1_lunge_rewrite"
      },
      "passive": {
        "zh": "长棍穿刺步·构型",
        "desc": "【结构突变】剑锋突刺可从3号位突进至1号位，并将攻击改写为穿透敌方前两格的直线突刺。",
        "mods": {
          "structKind": "range_rewrite",
          "onHitElem": "sunder"
        }
      }
    },
    {
      "id": "mis_s1_waltz_disrupt",
      "zh": "剑舞乱阵",
      "icon": "⚔️",
      "color": "#fbbf24",
      "elem": "bleed",
      "tag": "强制换位",
      "prefix": "乱舞·",
      "doctrine": "sniper_pierce",
      "structKind": "rank_disrupt",
      "targetSkillIdx": 1,
      "mutation": {
        "swapSelfRank": 2,
        "addEffect": {
          "type": "pull",
          "delta": -1,
          "chance": 110
        }
      },
      "desc": "【结构突变】西洋剑连舞命中后将目标前拉1格破阵，自身同步滑步换位触发队友联动。",
      "addEff": {
        "type": "struct_mis_s1_waltz_disrupt",
        "structKind": "rank_disrupt",
        "mutationId": "mis_s1_waltz_disrupt"
      },
      "passive": {
        "zh": "华尔兹乱舞·构型",
        "desc": "【结构突变】西洋剑连舞命中后将目标前拉1格破阵，自身同步滑步换位触发队友联动。",
        "mods": {
          "structKind": "rank_disrupt",
          "onHitElem": "bleed"
        }
      }
    },
    {
      "id": "mis_s1_guillotine_bomb",
      "zh": "断首死印",
      "icon": "🪓",
      "color": "#ef4444",
      "elem": "bleed",
      "tag": "延迟引信",
      "prefix": "断头·",
      "doctrine": "element_catalyst",
      "structKind": "delayed_bomb",
      "targetSkillIdx": 2,
      "mutation": {
        "plantBomb": {
          "id": "guillotine_verdict",
          "turns": 1,
          "ignoreProt": true,
          "executeBelowPct": 30
        }
      },
      "desc": "【结构突变】凌空断首斩决改为挂上「死刑判决(1回合)」，下回合末无视护甲落下斩首处决。",
      "addEff": {
        "type": "struct_mis_s1_guillotine_bomb",
        "structKind": "delayed_bomb",
        "mutationId": "mis_s1_guillotine_bomb"
      },
      "passive": {
        "zh": "凌空断首死刑印·构型",
        "desc": "【结构突变】凌空断首斩决改为挂上「死刑判决(1回合)」，下回合末无视护甲落下斩首处决。",
        "mods": {
          "structKind": "delayed_bomb",
          "onHitElem": "bleed"
        }
      }
    },
    {
      "id": "mis_s1_parry_stance",
      "zh": "破锋反制",
      "icon": "🛡️",
      "color": "#38bdf8",
      "elem": "sunder",
      "tag": "双态切换",
      "prefix": "格剑·",
      "doctrine": "guardian_bastion",
      "structKind": "stance_shift",
      "targetSkillIdx": 3,
      "mutation": {
        "setStance": "fencing_riposte",
        "pushSelfBack": 1,
        "deployTileZone": {
          "side": "hero",
          "kind": "parry_circle",
          "dur": 2
        }
      },
      "desc": "【结构突变】优雅撤步挡切换「剑舞反击态」并在原格留设「格挡圆环(2回合)」，敌方近战必吃缴械反刺。",
      "addEff": {
        "type": "struct_mis_s1_parry_stance",
        "structKind": "stance_shift",
        "mutationId": "mis_s1_parry_stance"
      },
      "passive": {
        "zh": "剑舞格挡态·构型",
        "desc": "【结构突变】优雅撤步挡切换「剑舞反击态」并在原格留设「格挡圆环(2回合)」，敌方近战必吃缴械反刺。",
        "mods": {
          "structKind": "stance_shift",
          "onHitElem": "sunder"
        }
      }
    },
    {
      "id": "mis_s1_duel_link",
      "zh": "决斗誓约",
      "icon": "🤺",
      "color": "#c084fc",
      "elem": "sunder",
      "tag": "决斗链接",
      "prefix": "决斗·",
      "doctrine": "tempo_skirmisher",
      "structKind": "unit_link",
      "targetSkillIdx": 4,
      "mutation": {
        "createLink": {
          "kind": "duelist_taunt_link",
          "dur": 2
        }
      },
      "desc": "【结构突变】凝神剑意步与目标结成「决斗链(2回合)」，目标攻击其他队友时法棍猫猫立即跨格拦截反刺。",
      "addEff": {
        "type": "struct_mis_s1_duel_link",
        "structKind": "unit_link",
        "mutationId": "mis_s1_duel_link"
      },
      "passive": {
        "zh": "决斗挑衅链·构型",
        "desc": "【结构突变】凝神剑意步与目标结成「决斗链(2回合)」，目标攻击其他队友时法棍猫猫立即跨格拦截反刺。",
        "mods": {
          "structKind": "unit_link",
          "onHitElem": "sunder"
        }
      }
    }
  ],
  "llama_alpaca": [
    {
      "id": "lla_s1_fate_link",
      "zh": "宿命转嫁",
      "icon": "⛓️",
      "color": "#a855f7",
      "elem": "curse",
      "tag": "负面转嫁",
      "prefix": "宿链·",
      "doctrine": "cleave_vanguard",
      "structKind": "unit_link",
      "targetSkillIdx": 0,
      "mutation": {
        "createLink": {
          "kind": "debuff_transfer_chain",
          "dur": 2
        }
      },
      "desc": "【结构突变】宿命咒缚链绑定敌我两名单位为「转嫁链(2回合)」，我方受异常或压力时自动转嫁给链接敌人。",
      "addEff": {
        "type": "struct_lla_s1_fate_link",
        "structKind": "unit_link",
        "mutationId": "lla_s1_fate_link"
      },
      "passive": {
        "zh": "宿命转嫁链·构型",
        "desc": "【结构突变】宿命咒缚链绑定敌我两名单位为「转嫁链(2回合)」，我方受异常或压力时自动转嫁给链接敌人。",
        "mods": {
          "structKind": "unit_link",
          "onHitElem": "curse"
        }
      }
    },
    {
      "id": "lla_s1_hex_tile",
      "zh": "剥抗血阵",
      "icon": "🩸",
      "color": "#e11d48",
      "elem": "curse",
      "tag": "格位结界",
      "prefix": "血阵·",
      "doctrine": "sniper_pierce",
      "structKind": "tile_zone",
      "targetSkillIdx": 1,
      "mutation": {
        "deployTileZone": {
          "side": "enemy",
          "kind": "hex_strip_tile",
          "dur": 2,
          "stripResist": true
        }
      },
      "desc": "【结构突变】剥离血咒阵在敌方2–3号位刻下「剥抗血格(2回合)」，站在此格的敌人免疫护甲与异常抗性失效。",
      "addEff": {
        "type": "struct_lla_s1_hex_tile",
        "structKind": "tile_zone",
        "mutationId": "lla_s1_hex_tile"
      },
      "passive": {
        "zh": "剥抗血阵格·构型",
        "desc": "【结构突变】剥离血咒阵在敌方2–3号位刻下「剥抗血格(2回合)」，站在此格的敌人免疫护甲与异常抗性失效。",
        "mods": {
          "structKind": "tile_zone",
          "onHitElem": "curse"
        }
      }
    },
    {
      "id": "lla_s1_martyr_rewrite",
      "zh": "全阵蚀命",
      "icon": "💜",
      "color": "#c084fc",
      "elem": "heal",
      "tag": "射程改写",
      "prefix": "蚀渡·",
      "doctrine": "element_catalyst",
      "structKind": "range_rewrite",
      "targetSkillIdx": 2,
      "mutation": {
        "fromRanksOverride": [
          1,
          2,
          3,
          4
        ],
        "targetScopeOverride": "all_allies",
        "absorbAllDotsToSelf": true
      },
      "desc": "【结构突变】蚀命转嫁愈改写为全队范围净化，把全队持续异常尽数吸入自身并转化为下回合诅咒弹药。",
      "addEff": {
        "type": "struct_lla_s1_martyr_rewrite",
        "structKind": "range_rewrite",
        "mutationId": "lla_s1_martyr_rewrite"
      },
      "passive": {
        "zh": "全排蚀命渡·构型",
        "desc": "【结构突变】蚀命转嫁愈改写为全队范围净化，把全队持续异常尽数吸入自身并转化为下回合诅咒弹药。",
        "mods": {
          "structKind": "range_rewrite",
          "onHitElem": "heal"
        }
      }
    },
    {
      "id": "lla_s1_pact_torch",
      "zh": "绝暗血契",
      "icon": "🕯️",
      "color": "#7c3aed",
      "elem": "curse",
      "tag": "火把交易",
      "prefix": "暗契·",
      "doctrine": "guardian_bastion",
      "structKind": "torch_trade",
      "targetSkillIdx": 3,
      "mutation": {
        "torchDelta": -20,
        "purgeEnemyBuffs": true,
        "applyCurseAll": true
      },
      "desc": "【结构突变】血咒灌注契主动献祭20点火把光照，驱散敌方全体护盾与增益并施加衰变诅咒。",
      "addEff": {
        "type": "struct_lla_s1_pact_torch",
        "structKind": "torch_trade",
        "mutationId": "lla_s1_pact_torch"
      },
      "passive": {
        "zh": "血咒熄灯契·构型",
        "desc": "【结构突变】血咒灌注契主动献祭20点火把光照，驱散敌方全体护盾与增益并施加衰变诅咒。",
        "mods": {
          "structKind": "torch_trade",
          "onHitElem": "curse"
        }
      }
    },
    {
      "id": "lla_s1_doom_bomb",
      "zh": "厄运终咒",
      "icon": "⏳",
      "color": "#f43f5e",
      "elem": "curse",
      "tag": "延迟引信",
      "prefix": "厄咒·",
      "doctrine": "tempo_skirmisher",
      "structKind": "delayed_bomb",
      "targetSkillIdx": 4,
      "mutation": {
        "plantBomb": {
          "id": "doom_rebound_hex",
          "turns": 2,
          "elem": "curse",
          "detonateOnDebuff": true
        }
      },
      "desc": "【结构突变】厄运反噬爆改为埋下「厄运定时咒(2回合)」，期间目标每新增1个减益则倒计时提前1回合引爆。",
      "addEff": {
        "type": "struct_lla_s1_doom_bomb",
        "structKind": "delayed_bomb",
        "mutationId": "lla_s1_doom_bomb"
      },
      "passive": {
        "zh": "厄运延时咒·构型",
        "desc": "【结构突变】厄运反噬爆改为埋下「厄运定时咒(2回合)」，期间目标每新增1个减益则倒计时提前1回合引爆。",
        "mods": {
          "structKind": "delayed_bomb",
          "onHitElem": "curse"
        }
      }
    }
  ],
  "mimo_jester": [
    {
      "id": "mimo_s1_charm_link",
      "zh": "魅惑傀儡",
      "icon": "💋",
      "color": "#f472b6",
      "elem": "curse",
      "tag": "傀儡链接",
      "prefix": "魅链·",
      "doctrine": "cleave_vanguard",
      "structKind": "unit_link",
      "targetSkillIdx": 0,
      "mutation": {
        "createLink": {
          "kind": "charm_redirect_link",
          "dur": 2
        }
      },
      "desc": "【结构突变】兔耳魅惑吻将两名敌人连成「魅惑链(2回合)」，被魅惑者攻击时偏转伤害溅射给另一名同伴。",
      "addEff": {
        "type": "struct_mimo_s1_charm_link",
        "structKind": "unit_link",
        "mutationId": "mimo_s1_charm_link"
      },
      "passive": {
        "zh": "魅惑傀儡链·构型",
        "desc": "【结构突变】兔耳魅惑吻将两名敌人连成「魅惑链(2回合)」，被魅惑者攻击时偏转伤害溅射给另一名同伴。",
        "mods": {
          "structKind": "unit_link",
          "onHitElem": "curse"
        }
      }
    },
    {
      "id": "mimo_s1_encore_stance",
      "zh": "聚光安可",
      "icon": "🎭",
      "color": "#ec4899",
      "elem": "light",
      "tag": "双态切换",
      "prefix": "安可·",
      "doctrine": "sniper_pierce",
      "structKind": "stance_shift",
      "targetSkillIdx": 1,
      "mutation": {
        "setStance": "encore_spotlight",
        "swapSelfRank": 3,
        "grantAllyExtraTurn": true
      },
      "desc": "【结构突变】小丑安可舞切换「聚光安可态」并后撤至3号位，令1名队友行动条前推并解除迟缓。",
      "addEff": {
        "type": "struct_mimo_s1_encore_stance",
        "structKind": "stance_shift",
        "mutationId": "mimo_s1_encore_stance"
      },
      "passive": {
        "zh": "安可双拍态·构型",
        "desc": "【结构突变】小丑安可舞切换「聚光安可态」并后撤至3号位，令1名队友行动条前推并解除迟缓。",
        "mods": {
          "structKind": "stance_shift",
          "onHitElem": "light"
        }
      }
    },
    {
      "id": "mimo_s1_knife_shuffle",
      "zh": "飞刀乱阵",
      "icon": "🗡️",
      "color": "#fb7185",
      "elem": "bleed",
      "tag": "强制换位",
      "prefix": "乱刀·",
      "doctrine": "element_catalyst",
      "structKind": "rank_disrupt",
      "targetSkillIdx": 2,
      "mutation": {
        "targetScopeOverride": "all",
        "addEffect": {
          "type": "shuffle",
          "chance": 115
        }
      },
      "desc": "【结构突变】杂耍飞刀舞改写为全排飞刀散射并强制洗牌敌方全体1–4号站位。",
      "addEff": {
        "type": "struct_mimo_s1_knife_shuffle",
        "structKind": "rank_disrupt",
        "mutationId": "mimo_s1_knife_shuffle"
      },
      "passive": {
        "zh": "杂耍乱阵刀·构型",
        "desc": "【结构突变】杂耍飞刀舞改写为全排飞刀散射并强制洗牌敌方全体1–4号站位。",
        "mods": {
          "structKind": "rank_disrupt",
          "onHitElem": "bleed"
        }
      }
    },
    {
      "id": "mimo_s1_perfume_tile",
      "zh": "迷香幻雾",
      "icon": "🌸",
      "color": "#f9a8d4",
      "elem": "void",
      "tag": "格位结界",
      "prefix": "香雾·",
      "doctrine": "guardian_bastion",
      "structKind": "tile_zone",
      "targetSkillIdx": 3,
      "mutation": {
        "deployTileZone": {
          "side": "enemy",
          "kind": "phantom_perfume_tile",
          "dur": 2,
          "onAct": "miss_and_mark"
        }
      },
      "desc": "【结构突变】在敌方后排铺设「迷香格」(2回合)；格内敌人出手前强制挂标记并致盲(命中-25)。",
      "addEff": {
        "type": "struct_mimo_s1_perfume_tile",
        "structKind": "tile_zone",
        "mutationId": "mimo_s1_perfume_tile"
      },
      "passive": {
        "zh": "迷香幻雾格·构型",
        "desc": "【结构突变】在敌方后排铺设「迷香格」(2回合)；格内敌人出手前强制挂标记并致盲(命中-25)。",
        "mods": {
          "structKind": "tile_zone",
          "onHitElem": "void"
        }
      }
    },
    {
      "id": "mimo_s1_finale_bomb",
      "zh": "谢幕焰火",
      "icon": "🎆",
      "color": "#f43f5e",
      "elem": "burn",
      "tag": "延迟引信",
      "prefix": "谢幕·",
      "doctrine": "tempo_skirmisher",
      "structKind": "delayed_bomb",
      "targetSkillIdx": 4,
      "mutation": {
        "plantBomb": {
          "id": "bunny_finale_firework",
          "turns": 2,
          "elem": "burn",
          "detonateAllMarks": true
        }
      },
      "desc": "【结构突变】终曲谢幕爆改为埋下「谢幕礼花弹(2回合)」，引爆时同时清算敌方全队标记并强退自身1格。",
      "addEff": {
        "type": "struct_mimo_s1_finale_bomb",
        "structKind": "delayed_bomb",
        "mutationId": "mimo_s1_finale_bomb"
      },
      "passive": {
        "zh": "谢幕礼花弹·构型",
        "desc": "【结构突变】终曲谢幕爆改为埋下「谢幕礼花弹(2回合)」，引爆时同时清算敌方全队标记并强退自身1格。",
        "mods": {
          "structKind": "delayed_bomb",
          "onHitElem": "burn"
        }
      }
    }
  ]
};

  const KIT_DOCTRINES = {
    cleave_vanguard: {
      id: 'cleave_vanguard', zh: '破阵横扫流', summary: '单攻扩展前排双目标横扫 · 前排全位压制 · 附加破甲/击退',
    },
    sniper_pierce: {
      id: 'sniper_pierce', zh: '贯甲狙杀流', summary: '射程贯通敌方1-4全位 · 附加穿甲与标记增伤 · 辅助技附带标记/破隐',
    },
    dot_catalyst: {
      id: 'dot_catalyst', zh: '异变引爆流', summary: '技能扩散双目标挂异常 · 终结技获得引爆/扩散异常 · 形成叠层-引爆闭环',
    },
    guardian_riposte: {
      id: 'guardian_riposte', zh: '铁壁反击流', summary: '防守技附加护卫+反击+护甲 · 攻技前中排全位可放并触发反击姿态',
    },
    medic_sanctuary: {
      id: 'medic_sanctuary', zh: '圣域群疗流', summary: '单体治疗升级为全队群疗并净化异常 · 攻击技附带全队减压且全位可施放',
    },
    assassin_shadow: {
      id: 'assassin_shadow', zh: '暗影奇袭流', summary: '核心输出全1-4位自由切入 · 战术技获得隐匿与分身追击 · 攻技穿甲破隐',
    },
    tempo_commander: {
      id: 'tempo_commander', zh: '极速统帅流', summary: '全套技能冷却-1 · 增益技升级为全队加速/减压 · 战位全解并带拉扯控场',
    },
    vamp_drain: {
      id: 'vamp_drain', zh: '猩红汲取流', summary: '全攻技获得吸血+流血 · 主攻扩展前排双目标血扫 · 辅助技附加狂暴增伤',
    },
    aoe_cataclysm: {
      id: 'aoe_cataclysm', zh: '全域核爆流', summary: '单体技升级双目标轰炸 · 终结技升格敌方全体4目标AOE · 全套元素统一共振',
    },
    control_disrupt: {
      id: 'control_disrupt', zh: '控场扰阵流', summary: '攻技射程扩展1-4全位 · 附加拉扯/打乱/驱散增益/衰变 · 彻底瓦解敌方阵型',
    },
    thorns_bulwark: {
      id: 'thorns_bulwark', zh: '荆棘反震流', summary: '攻防同步叠格挡盾与荆棘反伤 · 前排承压触发强化反震 · 越打越硬',
    },
    blind_mirage: {
      id: 'blind_mirage', zh: '致盲幻影流', summary: '攻技附加致盲与缓速压制敌方命中 · 针对致盲/缓速目标额外增伤减压',
    },
    grievous_reaper: {
      id: 'grievous_reaper', zh: '重伤禁疗流', summary: '全攻技挂重伤禁疗克制回血怪 · 攻击重伤目标穿透护甲并转化真伤',
    },
    haste_echo: {
      id: 'haste_echo', zh: '疾风回响流', summary: '核心技冷却-1并赋予自身迅捷提速 · 迅捷态暴击缩减冷却并触发回响连击',
    },
    vuln_executioner: {
      id: 'vuln_executioner', zh: '易伤处决流', summary: '主攻挂2回合易伤放大全队输出 · 击杀易伤目标刷新冷却并连环斩杀',
    },
  };

  // V3 Deep Branch Mechanics: Active Combat Loop + Build-Defining Trade-Off per Doctrine
  const DOCTRINE_MECHANICS = {
    cleave_vanguard: {
      loopZh: '【破阵势】打前排/破甲目标暴击+10%；击杀前排全队减压-4且自身提速+3',
      tradeoffZh: '代价：后排(3-4位)释放近战技伤害-15%',
      tradeoffMods: {},
    },
    sniper_pierce: {
      loopZh: '【弱点锁定】暴击标记目标缩减冷却(全队每回合限1次)并追加18%真伤，暴伤+25%且穿透护甲',
      tradeoffZh: '代价：被拉至前排1位时闪避-10',
      tradeoffMods: {},
    },
    dot_catalyst: {
      loopZh: '【灾厄链爆】异常与持续状态层数+1；目标每有1种持续伤害受击+12%(最高+48%)；引爆异常自疗10%并减压-4',
      tradeoffZh: '代价：基础直伤-8%（逼迫叠层引爆）',
      tradeoffMods: { effectStackBonus: 1 },
    },
    guardian_riposte: {
      loopZh: '【逆鳞反震】每10%护甲转化为+4%技能伤；反击自疗8%、获+8%护甲并破甲攻击者',
      tradeoffZh: '代价：基础速度-1',
      tradeoffMods: { spd: -1 },
    },
    medic_sanctuary: {
      loopZh: '【圣泉溢流】持续治疗与增益回合+1；治疗同时叠加1层格挡盾并净化1个异常，过量治疗转为减压',
      tradeoffZh: '代价：输出技基础伤害-10%',
      tradeoffMods: { effectDurBonus: 1 },
    },
    assassin_shadow: {
      loopZh: '【影袭收割】隐匿或目标≥85%血时暴击+25%/暴伤+30%；击杀立刻重入隐匿',
      tradeoffZh: '代价：最大生命-8%',
      tradeoffMods: { maxHpPct: -8 },
    },
    tempo_commander: {
      loopZh: '【疾风号令】加速与护佑回合+1；首回合速度+4/暴击+12%；每2次出手为最高压队友减压-5并提速+2',
      tradeoffZh: '代价：单次基础伤害-6%',
      tradeoffMods: { effectDurBonus: 1 },
    },
    vamp_drain: {
      loopZh: '【血契狂涌】每损10%血增伤+6%/吸血+3%；击杀流血目标回血18%并减压-6',
      tradeoffZh: '代价：受他人治疗效果-20%',
      tradeoffMods: {},
    },
    aoe_cataclysm: {
      loopZh: '【过载蓄能】每命中1敌叠1层核能(上限4)；终结技耗尽核能每层+12%伤并扩散元素',
      tradeoffZh: '代价：释放群攻技自身压力+3',
      tradeoffMods: {},
    },
    control_disrupt: {
      loopZh: '【失衡处决】位移或驱散敌人增益时，立刻造成12%当前生命真伤并附加2回合缓速；控场与减益回合+1',
      tradeoffZh: '代价：纯木桩伤害-6%',
      tradeoffMods: { effectDurBonus: 1 },
    },
    thorns_bulwark: {
      loopZh: '【荆棘壁垒】施放防/辅技叠1层格挡与2回合荆棘；受击反伤威力+35%并自提+4%护甲',
      tradeoffZh: '代价：基础速度-1',
      tradeoffMods: { spd: -1 },
    },
    blind_mirage: {
      loopZh: '【迷雾致盲】核心技附带2回合致盲/缓速；攻击致盲或缓速目标增伤+18%并自减压-3',
      tradeoffZh: '代价：最大生命-6%',
      tradeoffMods: { maxHpPct: -6 },
    },
    grievous_reaper: {
      loopZh: '【断疗收割】攻技附加2回合重伤(-45%受疗)；攻击重伤目标无视25%护甲并附12%真伤',
      tradeoffZh: '代价：自身受治疗量-15%',
      tradeoffMods: {},
    },
    haste_echo: {
      loopZh: '【迅捷连动】出手赋予自身2回合迅捷(+4速)；迅捷态暴击+10%且30%概率随机冷却-1',
      tradeoffZh: '代价：单次基础伤害-5%',
      tradeoffMods: {},
    },
    vuln_executioner: {
      loopZh: '【破绽处决】主攻挂2回合易伤(+25%承伤)；打易伤目标暴伤+20%，击杀冷却-1(全队每回合限1次)',
      tradeoffZh: '代价：被集火时闪避-8',
      tradeoffMods: { dodge: -8 },
    },
  };


  // M5_R14_STAGE1_DEHOMO: 75/75 Hero-Unique Stage-1 Build Cards (Zero 15-template cross-hero shell)
  const HERO_STAGE1_UNIQUE_CARDS = Object.freeze({
  "ds_whale_0": {
    "roleTag": "潮墙反震",
    "roleColor": "#38bdf8",
    "statuses": [
      "🌊 潮墙格 2回合反震",
      "⬅️ 受击击退1格"
    ],
    "loopShort": "【潮墙护阵】渊潮壁垒在受护格立2回合潮墙格，敌方命中该格必吃浪涌反震并击退1格",
    "tradeoffShort": "代价：潮墙重锚负重，速度-1",
    "tradeoffMods": {
      "spd": -1
    }
  },
  "ds_whale_1": {
    "roleTag": "漩涡拖阵",
    "roleColor": "#0ea5e9",
    "statuses": [
      "🌀 鲸尾拖拉 2格",
      "🎯 射程延展3位"
    ],
    "loopShort": "【漩涡强曳】沧澜尾击探至3号位将后排强拖2格贴脸，撞入前排格区即触发潮汐压制",
    "tradeoffShort": "代价：漩涡摆尾露绽，闪避-6",
    "tradeoffMods": {
      "dodge": -6
    }
  },
  "ds_whale_2": {
    "roleTag": "潜冰引信",
    "roleColor": "#22d3ee",
    "statuses": [
      "🧊 潜冰雷 2回合延时",
      "❄️ 邻格溅射冻结"
    ],
    "loopShort": "【潜冰延时】深渊寒潮在敌脚下埋2回合潜冰引信，归零冻结目标并波及左右相邻格位",
    "tradeoffShort": "代价：潜冰盲埋校准慢，命中-4",
    "tradeoffMods": {
      "acc": -4
    }
  },
  "ds_whale_3": {
    "roleTag": "同潮承链",
    "roleColor": "#60a5fa",
    "statuses": [
      "🔗 同潮链 50%分伤",
      "🛡️ 异常转护盾"
    ],
    "loopShort": "【同潮转盾】苦修代承契与队友结2回合同潮链分摊50%直伤，并将队友1层异常转为自身护盾",
    "tradeoffShort": "代价：同潮链共担惊惧，受压+8%",
    "tradeoffMods": {
      "stressTakenPct": 8
    }
  },
  "ds_whale_4": {
    "roleTag": "净潮突阵",
    "roleColor": "#2dd4bf",
    "statuses": [
      "🍵 全位净潮安神茶雾",
      "⚡ 施放突进1位"
    ],
    "loopShort": "【茶雾冲锋】净潮安神茶改写为全位可放的群体净化茶雾，施放后自身自动突进至1号位顶阵",
    "tradeoffShort": "代价：净潮突阵卸甲前冲，护甲-4",
    "tradeoffMods": {
      "prot": -4
    }
  },
  "gpt_dragon_0": {
    "roleTag": "滞空吐息",
    "roleColor": "#f97316",
    "statuses": [
      "🦅 滞空态 挡近战",
      "🌋 熔岩格 2回合灼烧"
    ],
    "loopShort": "【龙翼升空】炽焰龙息升空切换滞空态抵挡近战，并在目标脚下铺设2回合持续灼烧的熔岩格",
    "tradeoffShort": "代价：滞空迎风目标显眼，闪避-7",
    "tradeoffMods": {
      "dodge": -7
    }
  },
  "gpt_dragon_1": {
    "roleTag": "俯冲重砸",
    "roleColor": "#ef4444",
    "statuses": [
      "☄️ 俯冲接地 双砸",
      "💫 前排眩晕破阵"
    ],
    "loopShort": "【陨星俯冲】破阵龙冲自高空砸地切换接地态，前排双格重砸眩晕并引爆脚下熔岩格",
    "tradeoffShort": "代价：俯冲砸地震裂鳞甲，护甲-5",
    "tradeoffMods": {
      "prot": -5
    }
  },
  "gpt_dragon_2": {
    "roleTag": "余烬引爆",
    "roleColor": "#fb923c",
    "statuses": [
      "💣 余烬核 1回合延时",
      "💥 推拉提前引爆"
    ],
    "loopShort": "【移位引核】陨翼坠击在目标体内埋设1回合余烬核，倒计时内被推拉移位即刻提前引爆",
    "tradeoffShort": "代价：余烬蓄势引爆偏慢，速度-1且命中-3",
    "tradeoffMods": {
      "spd": -1,
      "acc": -3
    }
  },
  "gpt_dragon_3": {
    "roleTag": "龙威碎阵",
    "roleColor": "#f59e0b",
    "statuses": [
      "🐉 全排洗牌 1-4位",
      "🛑 打断后排蓄力"
    ],
    "loopShort": "【龙威震阵】震狱龙啸强制打乱敌方1-4号全体站位顺序，并当场打断后排蓄力预警",
    "tradeoffShort": "代价：龙威咆哮碎阵回气，速度-2",
    "tradeoffMods": {
      "spd": -2
    }
  },
  "gpt_dragon_4": {
    "roleTag": "熔壳反灼",
    "roleColor": "#ea580c",
    "statuses": [
      "🔥 熔壳格 2回合护身",
      "🛡️ 触碰必吃灼烧"
    ],
    "loopShort": "【熔壳护格】龙鳞壁垒在自身脚下铺设2回合熔壳格，任何近战触碰龙娘的敌人必吃灼烧",
    "tradeoffShort": "代价：熔壳凝甲倾注守势，直伤-6%",
    "tradeoffMods": {
      "dmgPct": -6
    }
  },
  "claude_flame_0": {
    "roleTag": "燃炬神罚",
    "roleColor": "#facc15",
    "statuses": [
      "🔦 燃炬-25火把",
      "☀️ 无甲全排射线"
    ],
    "loopShort": "【燃炬贯罚】日冕裁决直耗25点全局火把，改写为无视护甲与站位限制的全排神罚射线",
    "tradeoffShort": "代价：燃炬孤注灼身，腐蚀抗性-15%",
    "tradeoffMods": {
      "res_blight": -15
    }
  },
  "claude_flame_1": {
    "roleTag": "血燃耀域",
    "roleColor": "#f59e0b",
    "statuses": [
      "🩸 燃血10% +35光",
      "👁️ 全排剥除潜行"
    ],
    "loopShort": "【血燃强光】燃血圣灯献祭10%当前生命瞬拉+35全局火把，并剥除敌方全体潜行状态",
    "tradeoffShort": "代价：血燃耀域透支生机，最大生命-6%",
    "tradeoffMods": {
      "maxHpPct": -6
    }
  },
  "claude_flame_2": {
    "roleTag": "日冕灼格",
    "roleColor": "#fbbf24",
    "statuses": [
      "🌞 日冕格 2回合前排",
      "🎯 踏入灼烧+标记"
    ],
    "loopShort": "【日冕种格】阳炎花雨在敌方1-2号位种下2回合日冕格，敌方踏入或被推入即挂灼烧与标记",
    "tradeoffShort": "代价：日冕立阵步履沉缓，速度-1且闪避-4",
    "tradeoffMods": {
      "spd": -1,
      "dodge": -4
    }
  },
  "claude_flame_3": {
    "roleTag": "圣火延葬",
    "roleColor": "#eab308",
    "statuses": [
      "🕯️ 圣火引信 2回合",
      "🔥 高光≥75全扩散"
    ],
    "loopShort": "【高光延葬】圣焰耀斑爆改写为2回合圣火引信，引爆瞬间若火把≥75则额外扩散至敌方全体",
    "tradeoffShort": "代价：圣火延葬分散收束，暴击-4%",
    "tradeoffMods": {
      "crit": -4
    }
  },
  "claude_flame_4": {
    "roleTag": "共明压链",
    "roleColor": "#fde047",
    "statuses": [
      "🔗 共明链 2回合队友",
      "🔦 受10压转+5光"
    ],
    "loopShort": "【压转明光】暖阳心火盾与队友结2回合共明链，队友每受10点压力即转化为+5点全局火把",
    "tradeoffShort": "代价：共明压链分流圣光，治疗效果-15%",
    "tradeoffMods": {
      "healPct": -15
    }
  },
  "gemini_cat_0": {
    "roleTag": "昼阳贯刺",
    "roleColor": "#fbbf24",
    "statuses": [
      "☀️ 昼阳态 切换",
      "⚡ 穿透1+3号位"
    ],
    "loopShort": "【昼阳星贯】破晓利爪切换昼阳形态，将技能改写为穿透敌方1+3号位的直线星光贯刺",
    "tradeoffShort": "代价：昼阳亮影舍弃潜匿，闪避-5",
    "tradeoffMods": {
      "dodge": -5
    }
  },
  "gemini_cat_1": {
    "roleTag": "夜幕折星雷狙",
    "roleColor": "#818cf8",
    "statuses": [
      "🌙 夜幕态 1回合潜行",
      "🎯 锁定3-4号后排"
    ],
    "loopShort": "【夜幕折星雷矢】夜幕折星雷切换夜幕形态进入1回合潜行，星矢无视前排直锁敌方3-4号后排",
    "tradeoffShort": "代价：夜幕折星雷狙紧绷心神，受压+10%",
    "tradeoffMods": {
      "stressTakenPct": 10
    }
  },
  "gemini_cat_2": {
    "roleTag": "星影替身",
    "roleColor": "#a78bfa",
    "statuses": [
      "🔄 任意队友换位",
      "🪞 原格星影替身"
    ],
    "loopShort": "【双相留影】双相星轨步与任意队友互换站位，并在原格留1回合星影替身吸收下次单体攻击",
    "tradeoffShort": "代价：星影分身削薄本体，最大生命-7%",
    "tradeoffMods": {
      "maxHpPct": -7
    }
  },
  "gemini_cat_3": {
    "roleTag": "折叠换位",
    "roleColor": "#c084fc",
    "statuses": [
      "💣 折叠引信 1回合",
      "🔀 强制队尾对调"
    ],
    "loopShort": "【维度折爆】星界幻影袭埋下1回合维度折叠引信，引爆时强制将目标与队尾敌人对调站位",
    "tradeoffShort": "代价：折叠换位轻装卸防，护甲-3",
    "tradeoffMods": {
      "prot": -3
    }
  },
  "gemini_cat_4": {
    "roleTag": "星索溅链",
    "roleColor": "#6366f1",
    "statuses": [
      "🔗 星索链 绑双敌",
      "✨ 反应40%溅射"
    ],
    "loopShort": "【双子星链】双星锁链将两名敌人绑成2回合星索链，任一触发元素反应另一名同步吃40%溅射",
    "tradeoffShort": "代价：星索分流牵扯单体，直伤-5%",
    "tradeoffMods": {
      "dmgPct": -5
    }
  },
  "grok_vamp_0": {
    "roleTag": "血链转嫁",
    "roleColor": "#f43f5e",
    "statuses": [
      "🩸 鲜血链 2回合绑敌",
      "♻️ 45%受击转嫁"
    ],
    "loopShort": "【鲜血透支】血宴幕帘将自身与目标绑为2回合鲜血链接：敌掉血己回血，自身受击45%转嫁目标",
    "tradeoffShort": "代价：鲜血转嫁排斥外疗，治疗效果-18%",
    "tradeoffMods": {
      "healPct": -18
    }
  },
  "grok_vamp_1": {
    "roleTag": "血池反哺",
    "roleColor": "#e11d48",
    "statuses": [
      "🕳️ 血池格 2回合流血",
      "🩸 回合末反哺回血"
    ],
    "loopShort": "【血池陷落】绯红恶语咒在目标脚下化出2回合血池格，停留敌人回合末必吃流血并反哺吸血鬼生命",
    "tradeoffShort": "代价：血池沸涌畏惧圣焰，灼烧抗性-15%",
    "tradeoffMods": {
      "res_burn": -15
    }
  },
  "grok_vamp_2": {
    "roleTag": "凝血延爆",
    "roleColor": "#be123c",
    "statuses": [
      "💣 凝血咒 2回合延时",
      "💥 结算全层流血"
    ],
    "loopShort": "【凝血清算】圣杯凝血爆改为埋设2回合凝血定时咒，引爆时立刻一次性结算目标全部剩余流血",
    "tradeoffShort": "代价：凝血蓄咒延迟爆发，速度-1且灼烧抗性-12%",
    "tradeoffMods": {
      "spd": -1,
      "res_burn": -12
    }
  },
  "grok_vamp_3": {
    "roleTag": "蝠群远穿",
    "roleColor": "#9f1239",
    "statuses": [
      "🦇 蝠群态 后撤2格",
      "🏹 全排血蝠穿透"
    ],
    "loopShort": "【蝠群虚化】沸血反击切换蝠群形态并后撤2格，期间所有咬击改写为全排远程血蝠穿透",
    "tradeoffShort": "代价：蝠群虚化削弱体魄，护甲-4且最大生命-5%",
    "tradeoffMods": {
      "prot": -4,
      "maxHpPct": -5
    }
  },
  "grok_vamp_4": {
    "roleTag": "噬喉拽杀",
    "roleColor": "#fb7185",
    "statuses": [
      "🪝 3位拽前1格",
      "🩸 流血续杯血链"
    ],
    "loopShort": "【噬喉拖咬】猩红噬咬探至3号位将猎物拖前1格，若目标正流血则额外为鲜血链接续杯1回合",
    "tradeoffShort": "代价：噬喉拽杀透支血契，最大生命-8%",
    "tradeoffMods": {
      "maxHpPct": -8
    }
  },
  "minimax_conch_0": {
    "roleTag": "共鸣音域",
    "roleColor": "#38bdf8",
    "statuses": [
      "🎵 共鸣格 2回合我方",
      "🔊 出手减压+回响"
    ],
    "loopShort": "【音域回响】潮汐咏叹在我方格位展开2回合共鸣音域，格内队友出手即减压并触发音波回响",
    "tradeoffShort": "代价：共鸣音域消耗元气，最大生命-5%",
    "tradeoffMods": {
      "maxHpPct": -5
    }
  },
  "minimax_conch_1": {
    "roleTag": "强弱双拍",
    "roleColor": "#22d3ee",
    "statuses": [
      "🥁 强拍群体破防",
      "🛡️ 弱拍全队护盾"
    ],
    "loopShort": "【双拍变奏】珊瑚齐奏切换强拍/弱拍双形态：强拍群体破防压制，弱拍全队护盾净压",
    "tradeoffShort": "代价：强弱双拍切破防调，治疗效果-16%",
    "tradeoffMods": {
      "healPct": -16
    }
  },
  "minimax_conch_2": {
    "roleTag": "海妖诱拉",
    "roleColor": "#06b6d4",
    "statuses": [
      "🌊 锁定后排双格",
      "🪝 双目标前拉1格"
    ],
    "loopShort": "【诱潮拖阵】海妖寒潮改写为锁定敌方后排双格并同时前拉1格，强行瓦解远程阵型",
    "tradeoffShort": "代价：海妖引吭暴露站位，护甲-4且闪避-4",
    "tradeoffMods": {
      "prot": -4,
      "dodge": -4
    }
  },
  "minimax_conch_3": {
    "roleTag": "延迟和弦",
    "roleColor": "#818cf8",
    "statuses": [
      "🎼 延迟和弦 1回合",
      "🔁 自动回放元素技"
    ],
    "loopShort": "【和弦复奏】贝壳终章埋下1回合延迟和弦，下回合末自动再回放一次本回合最高元素技",
    "tradeoffShort": "代价：延迟和弦放慢节拍，速度-1且暴击-3%",
    "tradeoffMods": {
      "spd": -1,
      "crit": -3
    }
  },
  "minimax_conch_4": {
    "roleTag": "和声共链",
    "roleColor": "#34d399",
    "statuses": [
      "🔗 和声链 2回合队友",
      "💚 治疗减压同步享"
    ],
    "loopShort": "【和声共振】螺音穿刺连结1名队友入2回合和声链，海螺每次治疗或减压同步共享给该队友",
    "tradeoffShort": "代价：和声共链专注辅唱，直伤-7%",
    "tradeoffMods": {
      "dmgPct": -7
    }
  },
  "kimi_moon_0": {
    "roleTag": "全排月狙",
    "roleColor": "#eab308",
    "statuses": [
      "🎯 1-4位全图点杀",
      "🛡️ 无视护卫拦截"
    ],
    "loopShort": "【月轮穿卫】赏金月轮改写为无视护卫与站位限制的1-4号位全图点杀，精准收割后排",
    "tradeoffShort": "代价：全排月狙远距风偏，命中-5",
    "tradeoffMods": {
      "acc": -5
    }
  },
  "kimi_moon_1": {
    "roleTag": "悬赏斩印",
    "roleColor": "#f59e0b",
    "statuses": [
      "⏳ 处决印 2回合延时",
      "💀 ≤25%血直接斩杀"
    ],
    "loopShort": "【悬赏处决】银月印记附加2回合定时处决印，倒计时结束时若目标血量≤25%直接执行斩杀",
    "tradeoffShort": "代价：悬赏斩印偏重收尾，暴伤-12%",
    "tradeoffMods": {
      "critDmg": -12
    }
  },
  "kimi_moon_2": {
    "roleTag": "月光聚域",
    "roleColor": "#fde047",
    "statuses": [
      "🔦 拉升+25火把",
      "🌕 后排聚光破潜行"
    ],
    "loopShort": "【信号聚光】月辉照明瞬拉+25全局火把并在敌后排立2回合聚光格，彻底破除潜行与闪避",
    "tradeoffShort": "代价：月光聚域照亮自身，闪避-8",
    "tradeoffMods": {
      "dodge": -8
    }
  },
  "kimi_moon_3": {
    "roleTag": "钩锁逆换",
    "roleColor": "#38bdf8",
    "statuses": [
      "↩️ 自身撤至4号位",
      "🪝 猎物强拉2格"
    ],
    "loopShort": "【逆向钩锁】女仆钩锁将自身稳撤至4号位，同时把猎物强拉2格至前排暴露给近战队友",
    "tradeoffShort": "代价：钩锁逆换轻甲机动，护甲-5",
    "tradeoffMods": {
      "prot": -5
    }
  },
  "kimi_moon_4": {
    "roleTag": "新月封区",
    "roleColor": "#c084fc",
    "statuses": [
      "🌙 2-3位月轮封锁",
      "🏹 移入移出自动补射"
    ],
    "loopShort": "【月轮封阵】新月齐射在敌方2-3号位布设2回合封锁区，敌人移入或移出该区自动补射一箭",
    "tradeoffShort": "代价：新月封区架枪固守，速度-1且直伤-4%",
    "tradeoffMods": {
      "spd": -1,
      "dmgPct": -4
    }
  },
  "glm_fox_0": {
    "roleTag": "狐火墨阵",
    "roleColor": "#fb923c",
    "statuses": [
      "🦊 狐火格 2回合铺场",
      "🔥 踏入灼烧+致盲"
    ],
    "loopShort": "【墨阵狐火】狐火论文在目标格铺设2回合狐火墨阵，敌方踏入或换位入格即吃灼烧与致盲",
    "tradeoffShort": "代价：狐火墨阵疏于护体，流血抗性-15%",
    "tradeoffMods": {
      "res_bleed": -15
    }
  },
  "glm_fox_1": {
    "roleTag": "熄灯暗幕",
    "roleColor": "#6366f1",
    "statuses": [
      "🌑 压暗-20火把",
      "💤 潜行+全体催眠"
    ],
    "loopShort": "【暗幕讲座】熄灯讲座主动压暗20点全局火把，自身入潜行并改写为敌全体催眠减命中",
    "tradeoffShort": "代价：熄灯暗幕侵蚀心智，受压+9%",
    "tradeoffMods": {
      "stressTakenPct": 9
    }
  },
  "glm_fox_2": {
    "roleTag": "九尾窃链",
    "roleColor": "#a855f7",
    "statuses": [
      "🔗 窃魂链 2回合绑敌",
      "✨ 敌增益自动转移"
    ],
    "loopShort": "【秘典窃魂】九尾窃魂与目标结2回合窃魂链，目标获得任何护甲或增益时自动转移给GLM 狐狸",
    "tradeoffShort": "代价：九尾窃链折损体格，最大生命-6%且护甲-3",
    "tradeoffMods": {
      "maxHpPct": -6,
      "prot": -3
    }
  },
  "glm_fox_3": {
    "roleTag": "幻狐留替",
    "roleColor": "#c084fc",
    "statuses": [
      "🦊 幻狐态 闪退4位",
      "🪞 原格替身吃伤"
    ],
    "loopShort": "【虚实幻狐】幽影幻境切换幻狐形态闪退至4号位，并在原格留下替身吸收下次攻击",
    "tradeoffShort": "代价：幻狐留替分神控影，直伤-4%",
    "tradeoffMods": {
      "dmgPct": -4
    }
  },
  "glm_fox_4": {
    "roleTag": "寒霜延时",
    "roleColor": "#38bdf8",
    "statuses": [
      "❄️ 霜穴引信 2回合",
      "🛑 归零冻结断蓄力"
    ],
    "loopShort": "【点穴霜爆】霜尾点穴在敌体内封入2回合霜穴引信，倒计时归零立刻冻结并打断敌方蓄力",
    "tradeoffShort": "代价：寒霜延时凝滞步态，速度-1且灼烧抗性-10%",
    "tradeoffMods": {
      "spd": -1,
      "res_burn": -10
    }
  },
  "qwen_summon_0": {
    "roleTag": "蜂巢雷域",
    "roleColor": "#38bdf8",
    "statuses": [
      "🐝 电蜂巢 2回合前排",
      "⚡ 回合末感电脉冲"
    ],
    "loopShort": "【蜂巢脉冲】感电机蜂在敌方前排布设2回合电蜂巢格，每回合末对格内敌人释放感电脉冲",
    "tradeoffShort": "代价：蜂巢雷域遥控分心，闪避-5且护甲-3",
    "tradeoffMods": {
      "dodge": -5,
      "prot": -3
    }
  },
  "qwen_summon_1": {
    "roleTag": "全域集火",
    "roleColor": "#facc15",
    "statuses": [
      "🎯 无视护卫全锁定",
      "🤖 全召唤体齐转向"
    ],
    "loopShort": "【蜂群集火】集火指令改写为无视护卫的全排锁定，强制所有已部署召唤体立刻转向齐射",
    "tradeoffShort": "代价：全域集火分散校准，暴击-5%",
    "tradeoffMods": {
      "crit": -5
    }
  },
  "qwen_summon_2": {
    "roleTag": "哨兵炮台",
    "roleColor": "#fb923c",
    "statuses": [
      "🔥 超载炮台态",
      "🔫 普攻改双格扫射"
    ],
    "loopShort": "【炮台架设】烈焰哨兵切换超载炮台态，在脚下架设火炮格并让普攻改写为双格扫射",
    "tradeoffShort": "代价：哨兵炮台架设迟缓，速度-2且闪避-5",
    "tradeoffMods": {
      "spd": -2,
      "dodge": -5
    }
  },
  "qwen_summon_3": {
    "roleTag": "灵阵共生",
    "roleColor": "#4ade80",
    "statuses": [
      "🔗 共生链 2回合绑蜂",
      "🛡️ 机蜂代承致死伤"
    ],
    "loopShort": "【机蜂代死】灵阵急救将濒危队友与机蜂连成2回合共生链，致命伤害优先由机蜂代承抵死",
    "tradeoffShort": "代价：灵阵共生分流生命，最大生命-5%且治疗效果-12%",
    "tradeoffMods": {
      "maxHpPct": -5,
      "healPct": -12
    }
  },
  "qwen_summon_4": {
    "roleTag": "蜂群延核",
    "roleColor": "#22d3ee",
    "statuses": [
      "💣 蜂群核 1回合延时",
      "⚡ 感电扩散相邻格"
    ],
    "loopShort": "【过载延核】蜂群终结改为埋设1回合蜂群延时核，引爆时将感电电荷同步扩散至左右相邻格",
    "tradeoffShort": "代价：蜂群延核过载耗神，压抗-6",
    "tradeoffMods": {
      "stressResist": -6
    }
  },
  "mistral_baguette_0": {
    "roleTag": "长棍突刺",
    "roleColor": "#f59e0b",
    "statuses": [
      "🥖 3位突进1号位",
      "⚔️ 穿透前排双格"
    ],
    "loopShort": "【恩加德突】长棍突刺可由3号位突进至1号位，并将攻击改写为穿透敌方前两格直线刺击",
    "tradeoffShort": "代价：长棍突刺孤身入阵，闪避-6且流血抗性-10%",
    "tradeoffMods": {
      "dodge": -6,
      "res_bleed": -10
    }
  },
  "mistral_baguette_1": {
    "roleTag": "华尔兹舞",
    "roleColor": "#ec4899",
    "statuses": [
      "💃 命中前拉1格",
      "🔄 滑步换位触发连"
    ],
    "loopShort": "【三连舞步】西洋剑华尔兹命中将目标前拉1格破阵，自身滑步换位触发队友顺位联动",
    "tradeoffShort": "代价：华尔兹舞轻身旋步，护甲-4且暴伤-10%",
    "tradeoffMods": {
      "prot": -4,
      "critDmg": -10
    }
  },
  "mistral_baguette_2": {
    "roleTag": "断头死刑",
    "roleColor": "#ef4444",
    "statuses": [
      "⚖️ 死刑印 1回合延时",
      "🗡️ 下回合无甲斩首"
    ],
    "loopShort": "【断头判决】凌空断首处决改为挂上1回合死刑判决，下回合末无视护甲落下斩首处决一击",
    "tradeoffShort": "代价：断头死刑蓄势偏慢，速度-1且命中-4",
    "tradeoffMods": {
      "spd": -1,
      "acc": -4
    }
  },
  "mistral_baguette_3": {
    "roleTag": "剑舞格圆",
    "roleColor": "#38bdf8",
    "statuses": [
      "🛡️ 剑舞反击态",
      "⭕ 原格留格挡圆环"
    ],
    "loopShort": "【圆环缴械】后撤格挡切剑舞反击态并在原格留2回合格挡圆环，敌方近战触碰必吃缴械反刺",
    "tradeoffShort": "代价：剑舞格圆以守代攻，直伤-6%且速度-1",
    "tradeoffMods": {
      "dmgPct": -6,
      "spd": -1
    }
  },
  "mistral_baguette_4": {
    "roleTag": "决斗拦链",
    "roleColor": "#fb923c",
    "statuses": [
      "🔗 决斗链 2回合挑衅",
      "⚔️ 跨格拦截反刺"
    ],
    "loopShort": "【决斗约战】剑意凝神与目标结2回合决斗链，目标攻击其他队友时法棍立刻跨格拦截反刺",
    "tradeoffShort": "代价：决斗拦链锁死视野，暴击-4%且闪避-4",
    "tradeoffMods": {
      "crit": -4,
      "dodge": -4
    }
  },
  "llama_alpaca_0": {
    "roleTag": "宿命转链",
    "roleColor": "#c084fc",
    "statuses": [
      "🔗 转嫁链 2回合敌我",
      "☣️ 异常压力转给敌"
    ],
    "loopShort": "【宿命转嫁】咒缚锁链绑定敌我两名单位为2回合转嫁链，我方受异常或压力时自动转嫁敌人",
    "tradeoffShort": "代价：宿命转链反噬灵台，受压+12%",
    "tradeoffMods": {
      "stressTakenPct": 12
    }
  },
  "llama_alpaca_1": {
    "roleTag": "剥抗血格",
    "roleColor": "#a855f7",
    "statuses": [
      "🩸 剥抗格 2-3位",
      "🚫 护甲与抗性失效"
    ],
    "loopShort": "【剥抗血阵】血阵在敌方2-3号位刻下2回合剥抗血格，站在此格的敌人护甲与异常抗性失效",
    "tradeoffShort": "代价：剥抗血格献祭血肉，最大生命-8%且流血抗性-12%",
    "tradeoffMods": {
      "maxHpPct": -8,
      "res_bleed": -12
    }
  },
  "llama_alpaca_2": {
    "roleTag": "蚀命吸净",
    "roleColor": "#e879f9",
    "statuses": [
      "🧹 全队净化吸异常",
      "💀 转为下回合咒弹"
    ],
    "loopShort": "【吸蚀化咒】蚀命疗愈改写为全队净化，把全队持续异常尽数吸入自身转为下回合诅咒弹药",
    "tradeoffShort": "代价：蚀命吸净毒浊入腑，腐蚀抗性-16%",
    "tradeoffMods": {
      "res_blight": -16
    }
  },
  "llama_alpaca_3": {
    "roleTag": "血咒熄灯",
    "roleColor": "#7c3aed",
    "statuses": [
      "🌑 献祭-20火把",
      "💥 全排驱盾+衰变"
    ],
    "loopShort": "【熄灯血契】血咒契约主动献祭20点火把光照，驱散敌方全体护盾增益并施加衰变诅咒",
    "tradeoffShort": "代价：血咒熄灯自损定力，压抗-10",
    "tradeoffMods": {
      "stressResist": -10
    }
  },
  "llama_alpaca_4": {
    "roleTag": "厄运延咒",
    "roleColor": "#9333ea",
    "statuses": [
      "💣 厄运咒 2回合延时",
      "⏩ 新增减益提前爆"
    ],
    "loopShort": "【叠衰催爆】厄运爆裂改为埋2回合厄运定时咒，期间目标每新增1个减益倒计时提前1回合引爆",
    "tradeoffShort": "代价：厄运延咒隔绝圣愈，治疗效果-14%",
    "tradeoffMods": {
      "healPct": -14
    }
  },
  "mimo_jester_0": {
    "roleTag": "魅惑傀链",
    "roleColor": "#ec4899",
    "statuses": [
      "🔗 魅惑链 绑双敌",
      "💘 攻击偏转溅同伴"
    ],
    "loopShort": "【傀儡互伤】魅惑之吻将两名敌人连成2回合魅惑链，被魅惑者攻击时偏转伤害溅射给同伴",
    "tradeoffShort": "代价：魅惑傀链轻衫戏敌，护甲-5且压抗-6",
    "tradeoffMods": {
      "prot": -5,
      "stressResist": -6
    }
  },
  "mimo_jester_1": {
    "roleTag": "安可聚光",
    "roleColor": "#f472b6",
    "statuses": [
      "🎭 聚光安可态",
      "⏩ 推队友条解迟缓"
    ],
    "loopShort": "【安可提速】小丑华尔兹切聚光安可态并后撤至3号位，令1名队友行动条前推并解除迟缓",
    "tradeoffShort": "代价：安可聚光独揽注视，闪避-6且受压+8%",
    "tradeoffMods": {
      "dodge": -6,
      "stressTakenPct": 8
    }
  },
  "mimo_jester_2": {
    "roleTag": "杂耍洗阵",
    "roleColor": "#fb7185",
    "statuses": [
      "🗡️ 全排飞刀散射",
      "🔀 强制洗牌1-4位"
    ],
    "loopShort": "【乱阵飞刀】杂耍乱舞改写为全排飞刀散射，并强制洗牌打乱敌方全体1-4号站位顺序",
    "tradeoffShort": "代价：杂耍洗阵飞刀散射，命中-5且暴伤-10%",
    "tradeoffMods": {
      "acc": -5,
      "critDmg": -10
    }
  },
  "mimo_jester_3": {
    "roleTag": "迷香幻格",
    "roleColor": "#e879f9",
    "statuses": [
      "🌸 迷香格 2回合后排",
      "🎯 出手前强挂标记"
    ],
    "loopShort": "【迷香失准】在敌后排铺设2回合迷香格；格内敌人出手前强制挂标记并致盲(命中-25)",
    "tradeoffShort": "代价：迷香幻格偏重扰乱，直伤-7%且最大生命-5%",
    "tradeoffMods": {
      "dmgPct": -7,
      "maxHpPct": -5
    }
  },
  "mimo_jester_4": {
    "roleTag": "谢幕礼花",
    "roleColor": "#f43f5e",
    "statuses": [
      "🎆 礼花弹 2回合延时",
      "💥 清算全队标记"
    ],
    "loopShort": "【谢幕清算】兔女郎谢幕改为埋下2回合谢幕礼花弹，引爆时清算敌方全队标记并自身后撤1格",
    "tradeoffShort": "代价：谢幕礼花压轴蓄爆，速度-1且暴击-5%",
    "tradeoffMods": {
      "spd": -1,
      "crit": -5
    }
  }
});
  function getUniqueStage1Card(heroId, s1Idx) {
    const key = String(heroId || '') + '_' + String(s1Idx);
    return Object.prototype.hasOwnProperty.call(HERO_STAGE1_UNIQUE_CARDS, key) ? HERO_STAGE1_UNIQUE_CARDS[key] : null;
  }
  // END_M5_R14_STAGE1_DEHOMO

  const DOCTRINE_BADGES = Object.freeze({
    cleave_vanguard:  { roleTag: '破阵横扫', roleColor: '#f97316', statuses: ['vulnerable'] },
    sniper_pierce:    { roleTag: '贯甲狙杀', roleColor: '#eab308', statuses: ['vulnerable'] },
    dot_catalyst:     { roleTag: '灾厄引爆', roleColor: '#ec4899', statuses: ['grievous'] },
    guardian_riposte: { roleTag: '铁壁反击', roleColor: '#60a5fa', statuses: ['block'] },
    medic_sanctuary:  { roleTag: '圣域护盾', roleColor: '#4ade80', statuses: ['block'] },
    assassin_shadow:  { roleTag: '暗影奇袭', roleColor: '#c084fc', statuses: ['vulnerable'] },
    tempo_commander:  { roleTag: '极速统帅', roleColor: '#22d3ee', statuses: ['haste'] },
    vamp_drain:       { roleTag: '猩红汲取', roleColor: '#f43f5e', statuses: ['grievous'] },
    aoe_cataclysm:    { roleTag: '全域核爆', roleColor: '#fb923c', statuses: ['vulnerable'] },
    control_disrupt:  { roleTag: '控场扰阵', roleColor: '#818cf8', statuses: ['slow'] },
    thorns_bulwark:   { roleTag: '荆棘反震', roleColor: '#34d399', statuses: ['thorns', 'block'] },
    blind_mirage:     { roleTag: '致盲控场', roleColor: '#a78bfa', statuses: ['blind', 'slow'] },
    grievous_reaper:  { roleTag: '重伤禁疗', roleColor: '#fb7185', statuses: ['grievous'] },
    haste_echo:       { roleTag: '疾风回响', roleColor: '#38bdf8', statuses: ['haste'] },
    vuln_executioner: { roleTag: '易伤处决', roleColor: '#f59e0b', statuses: ['vulnerable'] },
  });

  const STAGE2_SYNERGY_BY_KEYSTONE = [
    (b) => `破晓联动【${b.roleTag}】：对首领/精英触发本流派核心状态时，额外造成+15%处决暴伤`,
    (b) => `共鸣联动【${b.roleTag}】：元素反应同时刷新本流派战术状态(+1回合)并溅射真伤`,
    (b) => `疾风联动【${b.roleTag}】：追击回响同步继承本流派战术状态，连动压缩核心技冷却`,
    (b) => `不朽联动【${b.roleTag}】：不朽壁垒触发时额外叠2层格挡盾与2回合荆棘护体`,
    (b) => `深渊联动【${b.roleTag}】：对≤45%血敌人必挂重伤禁疗，击杀冷却-1（全队每回合限1次）`,
  ];

  // V3 Stage-2 Awakening Keystones (Active Synergy Triggers)
  const STAGE2_KEYSTONES = [
    { idx: 0, zh: '破晓斩首', desc: '对Boss/精英暴伤+30%；击杀任意敌人冷却-1(全队每回合限1次)且全队减压-5' },
    { idx: 1, zh: '极意元素链', desc: '触发元素反应时向另一名敌人溅射15%真伤并自减压-3' },
    { idx: 2, zh: '疾风连携', desc: '暴击时50%概率触发免费35%威力追击回响（附带25%穿甲）' },
    { idx: 3, zh: '圣域不朽', desc: '每战首次血量<35%自动触发不朽壁垒(回25%血+2回合反击+15%护甲)' },
    { idx: 4, zh: '深渊终章', desc: '对≤45%血目标额外+35%处决伤，击杀获+25%狂潮(代价:每动压力+4)' },
  ];

  function resolveKitDoctrine(s1) {
    if (!s1) return 'cleave_vanguard';
    const effType = s1.addEff && s1.addEff.type;
    const tag = String(s1.tag || '');
    const id = String(s1.id || '');
    if (effType === 'cureDots' || s1.elem === 'heal' || /疗|医|奶|净化|圣泉|续命/.test(tag)) return 'medic_sanctuary';
    if (effType === 'riposte' || (effType === 'buff' && s1.addEff.stat === 'prot') || /反击|壁垒|守护|铁壁|护盾|嘲讽/.test(tag)) return 'guardian_riposte';
    if (effType === 'lifesteal' || /吸血|再生|真祖|割裂/.test(tag)) return 'vamp_drain';
    if (effType === 'stealth' || effType === 'cloneEcho' || /隐匿|分身|暗杀|淘金|幻境|游击/.test(tag)) return 'assassin_shadow';
    if (effType === 'armorPierce' || /狙|穿甲|破甲突刺|巨兽|终结|处决|斩杀/.test(tag)) return 'sniper_pierce';
    if (effType === 'stressHeal' || (effType === 'buff' && s1.addEff.stat === 'spd') || /加速|统帅|叠层|守夜|全队|连斩|指挥/.test(tag)) return 'tempo_commander';
    if (/核爆|群攻|群燃|齐射|蜂群|弹幕|奇点|爆破|吐息/.test(tag) || /detonator|overload_core|grand_finale|nova_swarm|glacier/.test(id)) return 'aoe_cataclysm';
    if (effType === 'burn' || effType === 'blight' || effType === 'bleed' || /催化|瘟疫|剧毒|引爆|蔓延|爆发|狐火/.test(tag)) return 'dot_catalyst';
    if (effType === 'curse' || effType === 'mark' || effType === 'shock' || effType === 'void' || effType === 'deStealth' || effType === 'purgeBuffs' || /控|咒|乱序|瘫痪|魅惑|标记|破隐|拉扯/.test(tag)) return 'control_disrupt';
    return 'cleave_vanguard';
  }

  const _HERO_DOCTRINE_CACHE = Object.create(null);
  const _FALLBACK_POOL_BY_DOC = {
    medic_sanctuary:  ['thorns_bulwark', 'tempo_commander', 'blind_mirage', 'guardian_riposte', 'haste_echo'],
    guardian_riposte: ['thorns_bulwark', 'cleave_vanguard', 'vuln_executioner', 'blind_mirage', 'control_disrupt'],
    sniper_pierce:    ['vuln_executioner', 'haste_echo', 'blind_mirage', 'grievous_reaper', 'assassin_shadow'],
    vamp_drain:       ['grievous_reaper', 'vuln_executioner', 'dot_catalyst', 'cleave_vanguard', 'haste_echo'],
    dot_catalyst:     ['grievous_reaper', 'blind_mirage', 'aoe_cataclysm', 'vuln_executioner', 'control_disrupt'],
    aoe_cataclysm:    ['vuln_executioner', 'haste_echo', 'blind_mirage', 'dot_catalyst', 'grievous_reaper'],
    assassin_shadow:  ['haste_echo', 'blind_mirage', 'vuln_executioner', 'grievous_reaper', 'sniper_pierce'],
    tempo_commander:  ['haste_echo', 'blind_mirage', 'thorns_bulwark', 'vuln_executioner', 'medic_sanctuary'],
    control_disrupt:  ['blind_mirage', 'grievous_reaper', 'thorns_bulwark', 'haste_echo', 'vuln_executioner'],
    cleave_vanguard:  ['vuln_executioner', 'thorns_bulwark', 'grievous_reaper', 'haste_echo', 'blind_mirage'],
  };
  const _ALL_15_DOCTRINES = [
    'vuln_executioner', 'thorns_bulwark', 'blind_mirage', 'grievous_reaper', 'haste_echo',
    'cleave_vanguard', 'sniper_pierce', 'dot_catalyst', 'guardian_riposte', 'medic_sanctuary',
    'assassin_shadow', 'tempo_commander', 'vamp_drain', 'aoe_cataclysm', 'control_disrupt'
  ];

  function resolveHeroStage1Doctrines(heroId) {
    const key = (typeof heroId === 'string' && heroId && heroId !== '__proto__' && heroId !== 'constructor' && heroId !== 'prototype') ? heroId : 'gpt_dragon';
    if (_HERO_DOCTRINE_CACHE[key]) return _HERO_DOCTRINE_CACHE[key];
    const list = getHeroStage1List(heroId);
    const used = new Set();
    const assigned = [];
    for (let i = 0; i < list.length; i++) {
      const baseDoc = resolveKitDoctrine(list[i]);
      let chosen = baseDoc;
      if (used.has(chosen)) {
        const pool = (_FALLBACK_POOL_BY_DOC[baseDoc] || []).concat(_ALL_15_DOCTRINES);
        chosen = pool.find(d => !used.has(d)) || _ALL_15_DOCTRINES[i % _ALL_15_DOCTRINES.length];
      }
      used.add(chosen);
      assigned.push(chosen);
    }
    _HERO_DOCTRINE_CACHE[key] = assigned;
    return assigned;
  }

  // M4_R83-R85: Full 15x5x5 = 375 Zero-Homogenization Skill Evolutions (75 exclusive Stage-1 x 75 hero-exclusive Stage-2, ZERO shared templates, ZERO stat pads)
  const STAGE2_QUALITATIVE_BRANCHES = [
    { idx: 0, key: 'stage2_0', evoBranch: 'branchA', suffix: '·一式觉醒', tag: '二阶觉醒I', kitTag: '激活英雄专属二阶终极觉醒I' },
    { idx: 1, key: 'stage2_1', evoBranch: 'branchB', suffix: '·二式觉醒', tag: '二阶觉醒II', kitTag: '激活英雄专属二阶终极觉醒II' },
    { idx: 2, key: 'stage2_2', evoBranch: 'branchA', suffix: '·三式觉醒', tag: '二阶觉醒III', kitTag: '激活英雄专属二阶终极觉醒III' },
    { idx: 3, key: 'stage2_3', evoBranch: 'branchB', suffix: '·四式觉醒', tag: '二阶觉醒IV', kitTag: '激活英雄专属二阶终极觉醒IV' },
    { idx: 4, key: 'stage2_4', evoBranch: 'branchA', suffix: '·五式觉醒', tag: '二阶觉醒V', kitTag: '激活英雄专属二阶终极觉醒V' },
  ];

  function getHeroStage2List(heroId) {
    const b1 = global && global.DDEvoStage2B1 && global.DDEvoStage2B1.HERO_STAGE2_AWAKENINGS_B1;
    const b2 = global && global.DDEvoStage2B2 && global.DDEvoStage2B2.HERO_STAGE2_AWAKENINGS_B2;
    const b3 = global && global.DDEvoStage2B3 && global.DDEvoStage2B3.HERO_STAGE2_AWAKENINGS_B3;
    if (b1 && Object.prototype.hasOwnProperty.call(b1, heroId)) return b1[heroId];
    if (b2 && Object.prototype.hasOwnProperty.call(b2, heroId)) return b2[heroId];
    if (b3 && Object.prototype.hasOwnProperty.call(b3, heroId)) return b3[heroId];
    return null;
  }

  function _isEvoS2En() {
    try {
      if (global && global.G && global.G.lang) return global.G.lang === 'en';
      if (typeof window !== 'undefined') {
        if (typeof window.DD_LANG === 'string') return /^en/i.test(window.DD_LANG);
        if (typeof window.__DD_LANG === 'string') return /^en/i.test(window.__DD_LANG);
        if (typeof window.__DD_LANG__ === 'string') return /^en/i.test(window.__DD_LANG__);
      }
      if (typeof document !== 'undefined') {
        var dl = document.documentElement && document.documentElement.lang;
        if (dl) return /^en/i.test(dl);
        var lb = document.getElementById('btnLangHamlet');
        if (lb && /中文|ZH/i.test(lb.textContent || '')) return true;
      }
      if (typeof localStorage !== 'undefined') {
        var savedLang = localStorage.getItem('dd_lang') || localStorage.getItem('overload_dd_lang_v1');
        if (savedLang) return /^en/i.test(savedLang);
        var raw = localStorage.getItem('overload_dd_rpg_save_v1');
        if (raw && /"lang"\s*:\s*"en"/.test(raw)) return true;
      }
    } catch (_) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_); }
    return false;
  }

  var _S2_PRIM_EN = {
    tile_zone:           'Reshapes battlefield tile zones with persistent terrain hazards & triggers',
    range_rewrite:       'Rewrites attack reach to pierce Guard, Stealth, or Marked targets',
    unit_link:           'Forms a tactical fate link that shares wards, counters, or damage',
    rank_disrupt:        'Forces enemy rank disruption and triggers collision/trap chains',
    delayed_bomb:        'Plants a timed detonation hex that chains with status stacks',
    stance:              'Unlocks an awakened combat stance with transformed skill mechanics',
    resource_alchemy:    'Converts Torch, Stress, or Corpses into tactical combat tempo',
    reaction_cascade:    'Chains elemental reactions into secondary debuffs & team buffs',
    structural_mutation: 'Awakens a hero-exclusive Stage-2 structural combat mutation'
  };

  function _s2TitleEn(awId) {
    var clean = String(awId || 'stage2_awakening').replace(/^[a-z0-9]+_s2_/, '');
    return clean.split('_').filter(Boolean).map(function (w) {
      return w.charAt(0).toUpperCase() + w.slice(1);
    }).join(' ');
  }

  function getStage2QualitativeBranch(heroId, s2Idx) {
    const bIdx = (Number.isInteger(s2Idx) && s2Idx >= 0) ? (s2Idx % 5) : 0;
    const base = STAGE2_QUALITATIVE_BRANCHES[bIdx];
    const heroS2List = getHeroStage2List(heroId);
    const aw = (Array.isArray(heroS2List) && heroS2List[bIdx]) ? heroS2List[bIdx] : null;
    if (aw) {
      const en = _isEvoS2En();
      const title = en ? (aw.en || aw.nameEn || _s2TitleEn(aw.id)) : aw.zh;
      const primKey = aw.primitive || 'structural_mutation';
      const desc = en ? (aw.descEn || _S2_PRIM_EN[primKey] || _S2_PRIM_EN.structural_mutation) : aw.desc;
      const syn = en ? (aw.synergyHookEn || ('Synergy: ' + title + ' chains with Stage-1 mutation.')) : (aw.synergyHook || '');
      return {
        idx: bIdx,
        key: aw.id,
        evoBranch: base.evoBranch,
        suffix: en ? (' · ' + title) : ('·' + aw.zh),
        tag: title,
        icon: aw.icon || '★',
        kitTag: desc,
        synergyHook: syn,
        primitive: primKey,
        rule: aw.rule || {},
        branchId: aw.id,
        hook: aw.primitive || 'on_hit',
      };
    }
    const mat = (global && global.DDHeroEvoMatrix && global.DDHeroEvoMatrix.HERO_EVO_MATRIX) || null;
    const hEntry = (mat && heroId && Object.prototype.hasOwnProperty.call(mat, heroId)) ? mat[heroId] : null;
    const br = hEntry ? hEntry[base.evoBranch] : null;
    const enFb = _isEvoS2En();
    const brName = br ? (enFb ? (br.nameEn || br.name) : br.name) : '';
    const brDesc = br ? (enFb ? (br.descEn || br.desc) : br.desc) : '';
    return {
      idx: bIdx,
      key: br && br.id ? (br.id + '_' + bIdx) : (String(heroId || 'hero') + '_' + base.key),
      evoBranch: base.evoBranch,
      suffix: brName ? (enFb ? (' · ' + brName) : ('·' + brName)) : base.suffix,
      tag: brName || base.tag,
      kitTag: brDesc || base.kitTag,
      synergyHook: '',
      primitive: 'structural_mutation',
      rule: {},
      branchId: br && br.id ? (br.id + '_' + bIdx) : (String(heroId || 'hero') + '_' + base.key),
      hook: br && br.hook ? br.hook : 'on_hit',
    };
  }

  const SCOPE_ZH = {
    single: '单体',
    front2: '敌方前排(1-2)',
    back2: '敌方后排(3-4)',
    front_and_back: '前后排',
    pierce_1_2: '前排贯穿(1-2)',
    pierce_1_3: '三列贯穿(1-3)',
    pierce_2_4: '中后贯穿(2-4)',
    all: '敌方全体',
    all_enemies: '敌方全体',
    all_allies: '友方全体',
    ally: '友方单体',
    self: '自身',
    random: '随机目标',
  };

  const EFF_ZH = {
    armorPierce: '无视护甲',
    sunder: '破甲',
    mark: '标记',
    deStealth: '破隐',
    purgeBuffs: '驱散增益',
    detonateDot: '引爆异常',
    spreadElements: '元素扩散',
    riposte: '反击姿态',
    guard: '护卫队友',
    stealth: '隐匿',
    cloneEcho: '分身追击',
    cureDots: '净化异常',
    stressHeal: '减压',
    lifesteal: '吸血',
    bonusVsMarked: '对标记增伤',
    bonusVsBoss: '对首领增伤',
    burn: '灼烧',
    blight: '剧毒',
    bleed: '流血',
    freeze: '寒霜',
    shock: '感电',
    curse: '衰变',
    void: '虚空',
    pull: '拉扯',
    push: '击退',
    shuffle: '扰乱阵型',
    buff: '属性增幅',
    heal: '治疗',
    vulnerable: '易伤(+25%承伤)',
    thorns: '荆棘反伤',
    blind: '致盲(-25精准)',
    grievous: '重伤禁疗',
    haste: '迅捷(+4速)',
    slow: '缓速(-3速)',
    block: '格挡盾(-45%伤)',
  };

  const SCOPE_EN = {
    single: 'Single',
    front2: 'Enemy Front (1-2)',
    back2: 'Enemy Back (3-4)',
    front_and_back: 'Front & Back',
    pierce_1_2: 'Pierce (1-2)',
    pierce_1_3: 'Pierce (1-3)',
    pierce_2_4: 'Pierce (2-4)',
    all: 'All Enemies',
    all_enemies: 'All Enemies',
    all_allies: 'All Allies',
    ally: 'Single Ally',
    self: 'Self',
    random: 'Random Target',
  };

  const EFF_EN = {
    armorPierce: 'Armor Pierce',
    sunder: 'Sunder',
    mark: 'Mark',
    deStealth: 'De-Stealth',
    purgeBuffs: 'Purge Buffs',
    detonateDot: 'Detonate DoT',
    spreadElements: 'Spread Elements',
    riposte: 'Riposte',
    guard: 'Guard Ally',
    stealth: 'Stealth',
    cloneEcho: 'Clone Echo',
    cureDots: 'Cure DoTs',
    stressHeal: 'Stress Relief',
    lifesteal: 'Lifesteal',
    bonusVsMarked: 'Bonus vs Marked',
    bonusVsBoss: 'Bonus vs Boss',
    burn: 'Burn',
    blight: 'Blight',
    bleed: 'Bleed',
    freeze: 'Freeze',
    shock: 'Shock',
    curse: 'Curse',
    void: 'Void',
    pull: 'Pull',
    push: 'Push',
    shuffle: 'Shuffle',
    buff: 'Stat Buff',
    heal: 'Heal',
    vulnerable: 'Vulnerable (+25% DMG)',
    thorns: 'Thorns',
    blind: 'Blind (-25 ACC)',
    grievous: 'Grievous (-45% Heal)',
    haste: 'Haste (+4 SPD)',
    slow: 'Slow (-3 SPD)',
    block: 'Block (-45% DMG)',
  };

  function ensureEvolutionFields(hero) {
    if (!hero) return hero;
    if (!hero.skillUseCounts || typeof hero.skillUseCounts !== 'object') hero.skillUseCounts = {};
    if (!hero.skillEvolution || typeof hero.skillEvolution !== 'object') {
      hero.skillEvolution = { stage: 0, s1Idx: null, s2Idx: null };
    }
    return hero;
  }

  function getHeroStage1List(heroId) {
    return (typeof heroId === 'string' && Object.prototype.hasOwnProperty.call(HERO_STAGE1_STYLES, heroId))
      ? HERO_STAGE1_STYLES[heroId]
      : HERO_STAGE1_STYLES.gpt_dragon;
  }


  // === M6_B99_R262: Complete EN Localization for Stage-1 Primitives, Tags, Loops & Tradeoffs ===
  const EVO_TAG_EN = Object.freeze({
    '格位结界': 'Tile Zone',
    '强制换位': 'Forced Shift',
    '延迟引信': 'Delayed Fuse',
    '实体链接': 'Entity Link',
    '射程改写': 'Range Rewrite',
    '双态切换': 'Dual Stance',
    '火把交易': 'Torch Pact',
    '格位陷阱': 'Tile Trap',
    '灵魂链接': 'Soul Link',
    '格位部署': 'Tile Deploy',
    '实体联动': 'Entity Sync',
    '决斗链接': 'Duel Link',
    '负面转嫁': 'Debuff Transfer',
    '傀儡链接': 'Puppet Link',
  });

  const S1_SPEC_EN = Object.freeze({
    whale_s1_tidewall: { en: 'Tidewall Bulwark', role: 'Tidewall Recoil', loop: 'Waterwall Shield deploys a 2-rd Tidewall tile; attackers suffer recoil and Push 1.', trade: 'Cost: Heavy tide anchor, SPD -1', statuses: ['🌊 Tidewall Tile (2rd)', '⬅️ On-Hit Push 1'] },
    whale_s1_abyss_pull: { en: 'Maelstrom Drag', role: 'Vortex Pull', loop: 'Tail Cleave extends to Rank 3 and yanks backline foes forward 2 ranks.', trade: 'Cost: Wide tail swing, Dodge -6', statuses: ['🌀 Pull 2 Ranks', '🎯 Range +Rank 3'] },
    whale_s1_frost_mine: { en: 'Subzero Undertow', role: 'Frost Fuse', loop: 'Deep Chill plants a 2-rd Frost Mine that detonates to Freeze target + adjacent tiles.', trade: 'Cost: Blind fuse aim, ACC -4', statuses: ['🧊 Frost Mine (2rd)', '❄️ Adjacent Freeze'] },
    whale_s1_martyr_link: { en: 'Tidal Martyrdom', role: 'Tidal Link', loop: 'Penance Pact links an ally for 2rd (50% shared DMG) and converts 1 ally debuff into Shield.', trade: 'Cost: Shared dread, Stress Taken +8%', statuses: ['🔗 50% Shared DMG', '🛡️ Debuff to Shield'] },
    whale_s1_backline_tea: { en: 'Tidal Purge', role: 'Tide Surge', loop: 'Tidal Surge reaches all ranks to cleanse and pressure backline targets.', trade: 'Cost: Vanguard rush, Armor -4', statuses: ['🌊 Full-Rank Reach', '✨ Tide Cleanse'] },
    dragon_s1_sky_stance: { en: 'Skyborne Breath', role: 'Aerial Breath', loop: 'Toggles Aerial Stance to rain Dragonfire across multiple ranks from above.', trade: 'Cost: Exposed aloft, Dodge -7', statuses: ['🐉 Aerial Stance', '🔥 Wide Breath'] },
    dragon_s1_meteor_dive: { en: 'Meteor Cataclysm', role: 'Meteor Slam', loop: 'Toggles Dive Stance to slam frontline foes with heavy stagger and AoE Burn.', trade: 'Cost: Cracked scales, Armor -5', statuses: ['☄️ Dive Stance', '💥 Frontline Slam'] },
    dragon_s1_cinder_bomb: { en: 'Cinder Brand', role: 'Cinder Fuse', loop: 'Implants a delayed Cinder Core that erupts into Burn across adjacent ranks.', trade: 'Cost: Slow ignition, SPD -1 & ACC -3', statuses: ['💣 Cinder Fuse (2rd)', '🔥 AoE Eruption'] },
    dragon_s1_roar_scatter: { en: 'Shatter Roar', role: 'Scatter Roar', loop: 'Dragon Roar shatters enemy formation with forced Shuffle and Push.', trade: 'Cost: Heavy recovery, SPD -2', statuses: ['🐲 Formation Shuffle', '⬅️ Forced Push'] },
    dragon_s1_molten_tile: { en: 'Molten Carapace', role: 'Molten Zone', loop: 'Deploys a Molten Tile that sears attackers and vents Stress into Armor.', trade: 'Cost: Defensive posture, Direct DMG -6%', statuses: ['🌋 Molten Tile', '🛡️ Thorns Burn'] },
    flame_s1_torch_smite: { en: 'Torchburn Smite', role: 'Torch Smite', loop: 'Spends Torchlight to unleash Armor-Piercing radiant judgment.', trade: 'Cost: Self-scorch, Blight RES -15%', statuses: ['🔥 Torch Spend', '⚔️ Armor Pierce'] },
    flame_s1_blood_beacon: { en: 'Bloodlit Beacon', role: 'Blood Beacon', loop: 'Sacrifices vitality to surge Torchlight and empower radiant team buffs.', trade: 'Cost: Life drain, Max HP -6%', statuses: ['🩸 Torch Surge', '✨ Radiant Aura'] },
    flame_s1_sun_tile: { en: 'Corona Sanctum', role: 'Corona Zone', loop: 'Consecrates an enemy tile with Solar Fire that burns anyone stepping on it.', trade: 'Cost: Heavy stance, SPD -1 & Dodge -4', statuses: ['☀️ Corona Tile', '🔥 Turn-Start Burn'] },
    flame_s1_delayed_pyre: { en: 'Sacred Pyre', role: 'Sacred Fuse', loop: 'Marks target with a Sacred Pyre fuse that detonates with radiant AoE Burn.', trade: 'Cost: Dispersed focus, CRIT -4%', statuses: ['🕯️ Pyre Fuse (2rd)', '🔥 Radiant Blast'] },
    flame_s1_hearth_link: { en: 'Hearthlight Pact', role: 'Hearth Link', loop: 'Links party morale to share Stress relief and radiant protection.', trade: 'Cost: Split light, Heal Power -15%', statuses: ['🔗 Stress Share', '💛 Hearth Ward'] },
    cat_s1_solar_form: { en: 'Solar Pierce', role: 'Solar Pierce', loop: 'Toggles Solar Stance for relentless piercing strikes that ignore Guard.', trade: 'Cost: Drops stealth, Dodge -5', statuses: ['☀️ Solar Stance', '🎯 Pierce Guard'] },
    cat_s1_lunar_form: { en: 'Lunar Veil', role: 'Lunar Snipe', loop: 'Toggles Lunar Stance to snipe from Stealth with amplified Shock bursts.', trade: 'Cost: Mental strain, Stress Taken +10%', statuses: ['🌙 Lunar Stance', '⚡ Stealth Snipe'] },
    cat_s1_phase_swap: { en: 'Phase Mirage', role: 'Mirage Shift', loop: 'Blinks across ranks leaving an astral mirage that disrupts enemy positioning.', trade: 'Cost: Split form, Max HP -7%', statuses: ['✨ Mirage Clone', '🔄 Phase Swap'] },
    cat_s1_rift_bomb: { en: 'Rift Singularity', role: 'Rift Fuse', loop: 'Plants a Dimensional Fold charge that detonates and scrambles enemy ranks.', trade: 'Cost: Light frame, Armor -3', statuses: ['🌀 Rift Fuse (2rd)', '🔀 Rank Scramble'] },
    cat_s1_twin_tether: { en: 'Twin-Star Resonance', role: 'Star Tether', loop: 'Tethers two enemies so single-target strikes splash cosmic DMG between them.', trade: 'Cost: Split focus, Direct DMG -5%', statuses: ['🔗 Damage Splash', '✨ Twin Link'] },
    vamp_s1_blood_tether: { en: 'Sanguine Overdraft', role: 'Blood Link', loop: 'Tethers a foe to siphon vitality and transfer incoming wounds.', trade: 'Cost: Rejects aid, Heal Received -18%', statuses: ['🩸 Life Siphon', '🔗 Wound Transfer'] },
    vamp_s1_crimson_trap: { en: 'Crimson Mire', role: 'Blood Pool', loop: 'Floods an enemy tile with Crimson Blood that inflicts Bleed and heals self.', trade: 'Cost: Fears holy fire, Burn RES -15%', statuses: ['🩸 Crimson Tile', '💚 Blood Leech'] },
    vamp_s1_clot_bomb: { en: 'Coagulate Verdict', role: 'Clot Fuse', loop: 'Injects a delayed Blood Clot that detonates all Bleed stacks at once.', trade: 'Cost: Slow chant, SPD -1 & Burn RES -12%', statuses: ['💣 Clot Fuse (2rd)', '🩸 Bleed Detonate'] },
    vamp_s1_bat_stance: { en: 'Bat Swarm Veil', role: 'Bat Swarm', loop: 'Toggles Bat Form for ranged backline pierce and agile repositioning.', trade: 'Cost: Frail swarm, Armor -4 & Max HP -5%', statuses: ['🦇 Swarm Stance', '🎯 Backline Pierce'] },
    vamp_s1_fang_pull: { en: 'Throatfang Drag', role: 'Fang Pull', loop: 'Hooks backline prey forward into melee range with guaranteed Bleed.', trade: 'Cost: Blood pact, Max HP -8%', statuses: ['🩸 Pull Forward', '🦷 Bleed'] },
    mmx_s1_sonic_zone: { en: 'Resonance Field', role: 'Sonic Zone', loop: 'Establishes a Sonic Zone that amplifies Freeze/Shock reactions on that tile.', trade: 'Cost: Vocal strain, Max HP -5%', statuses: ['🎵 Sonic Tile', '⚡ Reaction Amp'] },
    mmx_s1_duo_stance: { en: 'Forte-Piano Cadence', role: 'Tempo Stance', loop: 'Alternates Forte (Armor Break) and Piano (Stress Relief) stances each cast.', trade: 'Cost: Split cadence, Heal Power -16%', statuses: ['🎼 Dual Tempo', '🛡️ Sunder / Calm'] },
    mmx_s1_siren_pull: { en: 'Siren Undertow', role: 'Siren Pull', loop: 'Lures backline foes forward with hypnotic song and strips Dodge.', trade: 'Cost: Exposed pose, Armor -4 & Dodge -4', statuses: ['🌊 Siren Pull', '🎯 Dodge Break'] },
    mmx_s1_echo_bomb: { en: 'Resonant Shatter', role: 'Chord Fuse', loop: 'Sustains a Delayed Chord that shatters enemy guards after 2 rounds.', trade: 'Cost: Slower beat, SPD -1 & CRIT -3%', statuses: ['🎵 Chord Fuse (2rd)', '💥 Guard Break'] },
    mmx_s1_harmony_link: { en: 'Harmonic Chorus', role: 'Chorus Link', loop: 'Links allies in harmony to echo healing and Stress relief across the squad.', trade: 'Cost: Support focus, Direct DMG -7%', statuses: ['🔗 Echo Heal', '🎶 Stress Relief'] },
    kimi_s1_snipe_rewrite: { en: 'Full-Rank Snipe', role: 'Omni Snipe', loop: 'Rewrites targeting to snipe any enemy rank (1-4) with high CRIT precision.', trade: 'Cost: Long-range drift, ACC -5', statuses: ['🌙 Any-Rank Snipe', '🎯 High Precision'] },
    kimi_s1_bounty_bomb: { en: 'Bounty Warrant', role: 'Bounty Fuse', loop: 'Places a Timed Bounty Mark that detonates for massive execute damage.', trade: 'Cost: Finisher bias, CRIT DMG -12%', statuses: ['🎯 Bounty Fuse', '💥 Execute Burst'] },
    kimi_s1_flare_torch: { en: 'Moonflare Reveal', role: 'Flare Beacon', loop: 'Ignites a Moonflare to surge Torchlight and expose all Stealthed foes.', trade: 'Cost: Self-lit, Dodge -8', statuses: ['🔥 Torch Surge', '👁️ Anti-Stealth'] },
    kimi_s1_hook_swap: { en: 'Grapple Invert', role: 'Grapple Swap', loop: 'Grapples enemies to invert their ranks while vaulting to safety.', trade: 'Cost: Light armor, Armor -5', statuses: ['🪝 Rank Invert', '🔄 Backstep'] },
    kimi_s1_barrage_zone: { en: 'Crescent Lockdown', role: 'Barrage Zone', loop: 'Locks down an enemy tile with suppressing moonlight volleys.', trade: 'Cost: Braced stance, SPD -1 & DMG -4%', statuses: ['🌙 Barrage Tile', '🎯 Suppress Fire'] },
    fox_s1_ink_trap: { en: 'Foxfire Ink Trap', role: 'Ink Trap', loop: 'Paints an Ink Trap tile that ignites Foxfire Burn when triggered.', trade: 'Cost: Thin guard, Bleed RES -15%', statuses: ['🦊 Ink Tile Trap', '🔥 Foxfire Burn'] },
    fox_s1_blackout_torch: { en: 'Blackout Veil', role: 'Blackout Veil', loop: 'Dims Torchlight to empower dark-state ambush damage and Stealth.', trade: 'Cost: Mind strain, Stress Taken +9%', statuses: ['🌑 Torch Drain', '👻 Stealth Amp'] },
    fox_s1_soul_tether: { en: 'Nine-Tail Siphon', role: 'Soul Link', loop: 'Links target souls to siphon buffs and mirror Curse/Burn damage.', trade: 'Cost: Frail vessel, Max HP -6% & Armor -3', statuses: ['🔗 Soul Siphon', '✨ Buff Steal'] },
    fox_s1_mist_stance: { en: 'Mirage Fox', role: 'Mirage Stance', loop: 'Toggles Illusion Stance, leaving a decoy that absorbs the next strike.', trade: 'Cost: Split focus, Direct DMG -4%', statuses: ['🦊 Illusion Stance', '🛡️ Decoy Evade'] },
    fox_s1_acupoint_bomb: { en: 'Frost Meridian', role: 'Acupoint Fuse', loop: 'Seals an enemy meridian with a delayed Frost-Curse detonation.', trade: 'Cost: Slow step, SPD -1 & Burn RES -10%', statuses: ['❄️ Meridian Fuse', '☠️ Delayed Freeze'] },
    qwen_s1_hive_tile: { en: 'Volt Hive Zone', role: 'Hive Zone', loop: 'Deploys a Thunder Hive tile that shocks any enemy acting on it.', trade: 'Cost: Remote focus, Dodge -5 & Armor -3', statuses: ['🐝 Hive Tile', '⚡ Shock Relay'] },
    qwen_s1_crossfire_range: { en: 'Omni Crossfire', role: 'Crossfire Net', loop: 'Expands drone targeting to lock onto all enemy ranks simultaneously.', trade: 'Cost: Wide spread, CRIT -5%', statuses: ['🎯 All-Rank Lock', '⚡ Volley Net'] },
    qwen_s1_pyro_sentry_stance: { en: 'Pyro Overwatch', role: 'Sentry Stance', loop: 'Anchors into Sentry Mode to fire automatic Burn/Shock overwatch volleys.', trade: 'Cost: Heavy setup, SPD -2 & Dodge -5', statuses: ['🤖 Sentry Stance', '🔥 Overwatch'] },
    qwen_s1_spirit_link: { en: 'Matrix Symbiosis', role: 'Matrix Link', loop: 'Links ally drones to share Shields and trigger synchronized follow-up heals.', trade: 'Cost: Shared core, Max HP -5% & Heal -12%', statuses: ['🔗 Shield Sync', '💚 Drone Aid'] },
    qwen_s1_swarm_bomb: { en: 'Overcharge Swarm', role: 'Swarm Fuse', loop: 'Attaches an Overcharge Drone that detonates in an AoE Shock wave.', trade: 'Cost: Mental load, Stress RES -6', statuses: ['💣 Swarm Fuse', '⚡ AoE Shock'] },
    mis_s1_lunge_rewrite: { en: 'Piercing Lunge', role: 'Piercing Lunge', loop: 'Rewrites lunge range to skewer through frontline into Rank 3.', trade: 'Cost: Overextend, Dodge -6 & Bleed RES -10%', statuses: ['🥖 Piercing Reach', '⚔️ Forward Lunge'] },
    mis_s1_waltz_disrupt: { en: 'Waltz Disruptor', role: 'Waltz Shift', loop: 'Spins through enemy lines, shuffling formations and applying Bleed.', trade: 'Cost: Light poise, Armor -4 & CRIT DMG -10%', statuses: ['💃 Rank Shuffle', '🩸 Dancing Cut'] },
    mis_s1_guillotine_bomb: { en: 'Sky-Guillotine Seal', role: 'Guillotine Fuse', loop: 'Marks target for delayed execution that scales with missing HP.', trade: 'Cost: Heavy windup, SPD -1 & ACC -4', statuses: ['⚔️ Execute Fuse', '💥 Missing-HP Burst'] },
    mis_s1_parry_stance: { en: 'Blade-Dance Parry', role: 'Parry Stance', loop: 'Toggles Riposte Stance to parry incoming blows with counter-strikes.', trade: 'Cost: Guard focus, DMG -6% & SPD -1', statuses: ['🛡️ Parry Stance', '⚔️ Riposte Counter'] },
    mis_s1_duel_link: { en: 'Duelist Oath', role: 'Duel Link', loop: 'Locks a rival into a 1v1 duel, intercepting their attacks with Riposte.', trade: 'Cost: Tunnel vision, CRIT -4% & Dodge -4', statuses: ['🔗 Duel Lock', '⚔️ Riposte Intercept'] },
    lla_s1_fate_link: { en: 'Fate Transfer', role: 'Fate Transfer', loop: 'Links an enemy to transfer party debuffs and Stress backlash onto them.', trade: 'Cost: Mind backlash, Stress Taken +12%', statuses: ['🔗 Debuff Transfer', '☠️ Stress Mirror'] },
    lla_s1_hex_tile: { en: 'Blood-Hex Field', role: 'Hex Tile', loop: 'Curses an enemy tile to strip elemental resistances every round.', trade: 'Cost: Blood toll, Max HP -8% & Bleed RES -12%', statuses: ['🩸 Hex Tile', '⬇️ RES Strip'] },
    lla_s1_martyr_rewrite: { en: 'Full-Rank Siphon', role: 'Siphon Rite', loop: 'Extends soul-drain reach across all ranks to cleanse and leech vitality.', trade: 'Cost: Toxic load, Blight RES -16%', statuses: ['🌑 Full-Rank Drain', '💚 Soul Leech'] },
    lla_s1_pact_torch: { en: 'Blackout Bloodpact', role: 'Blackout Pact', loop: 'Extinguishes Torchlight to unleash catastrophic Curse/Blight amplification.', trade: 'Cost: Resolve toll, Stress RES -10', statuses: ['🌑 Torch Pact', '☠️ Curse Surge'] },
    lla_s1_doom_bomb: { en: 'Doom Curse', role: 'Doom Fuse', loop: 'Plants a ticking Doom Curse that erupts into Blight and Stress.', trade: 'Cost: Seals holy aid, Heal Power -14%', statuses: ['💣 Doom Fuse (2rd)', '☠️ Blight Eruption'] },
    mimo_s1_charm_link: { en: 'Puppet Charm', role: 'Puppet Link', loop: 'Strings enemies together so debuffs and displacement echo between them.', trade: 'Cost: Light attire, Armor -5 & Stress RES -6', statuses: ['🎭 Puppet Link', '🔀 Echo Debuff'] },
    mimo_s1_encore_stance: { en: 'Spotlight Encore', role: 'Encore Stance', loop: 'Toggles Spotlight Stance to grant party CRIT/Stress buffs on every beat.', trade: 'Cost: Draws focus, Dodge -6 & Stress Taken +8%', statuses: ['🎪 Encore Stance', '✨ Party CRIT'] },
    mimo_s1_knife_shuffle: { en: 'Juggler Shuffle', role: 'Knife Shuffle', loop: 'Hurls juggling daggers that scramble enemy ranks and inflict Bleed.', trade: 'Cost: Wide scatter, ACC -5 & CRIT DMG -10%', statuses: ['🗡️ Rank Shuffle', '🩸 Bleed Volley'] },
    mimo_s1_perfume_tile: { en: 'Mirage Perfume', role: 'Mirage Tile', loop: 'Deploys a 2T Mirage Perfume tile on enemy back ranks; enemies acting inside receive Mark & Blind (-25 ACC).', trade: 'Cost: Trickster bias, DMG -7% & Max HP -5%', statuses: ['🌫️ Mirage Tile (2T)', '🎯 Mark & -25 ACC'] },
    mimo_s1_finale_bomb: { en: 'Finale Pyre', role: 'Finale Fuse', loop: 'Primes a grand Finale charge that detonates in an explosive curtain call.', trade: 'Cost: Grand windup, SPD -1 & CRIT -5%', statuses: ['🎆 Finale Fuse', '💥 Curtain Burst'] },
  });

  function getStyleSpec(heroId, s1Idx, s2Idx) {
    const list = getHeroStage1List(heroId);
    const n1 = (s1Idx === null || s1Idx === undefined || s1Idx === '') ? NaN : Number(s1Idx);
    if (!Number.isInteger(n1) || n1 < 0 || n1 >= list.length) return null;
    s1Idx = n1;
    const s1 = list[s1Idx];
    const heroDocs = resolveHeroStage1Doctrines(heroId);
    const doctrineId = heroDocs[s1Idx] || resolveKitDoctrine(s1);
    const doctrine = KIT_DOCTRINES[doctrineId] || KIT_DOCTRINES.cleave_vanguard;
    const uCard = getUniqueStage1Card(heroId, s1Idx);
    const activeTradeoffMods = (uCard && uCard.tradeoffMods && typeof uCard.tradeoffMods === 'object')
      ? uCard.tradeoffMods
      : {};
    const effBadge = uCard
      ? { roleTag: uCard.roleTag, roleColor: uCard.roleColor, statuses: uCard.statuses }
      : (DOCTRINE_BADGES[doctrineId] || DOCTRINE_BADGES.cleave_vanguard);
    const effMech = uCard
      ? { id: `${heroId}_s1_${s1Idx}`, loopZh: uCard.loopShort, tradeoffZh: uCard.tradeoffShort, tradeoffMods: Object.assign({}, activeTradeoffMods) }
      : { id: doctrineId, loopZh: s1.desc || '', tradeoffZh: '', tradeoffMods: {} };
    const _s1En = S1_SPEC_EN[s1.id] || null;
    const _tagEn = EVO_TAG_EN[s1.tag] || s1.tag || 'Doctrine';
    const _s1TitleEn = (_s1En && _s1En.en) || _tagEn;
    const _s1LoopEn = (_s1En && _s1En.loop) || `[${_tagEn}] Structural skill mutation.`;
    const _s1TradeEn = (_s1En && _s1En.trade) || '';
    const _s1RoleEn = (_s1En && _s1En.role) || _tagEn;
    const _s1StatusesEn = (_s1En && Array.isArray(_s1En.statuses)) ? _s1En.statuses.slice() : [_tagEn];
    const makeHook = (kIdx, s2Obj) => ({
      id: uCard ? `${heroId}_s1_${s1Idx}` : doctrineId,
      roleTag: effBadge.roleTag,
      roleTagEn: _s1RoleEn,
      roleColor: effBadge.roleColor,
      tacticalStatuses: (effBadge.statuses || []).slice(),
      tacticalStatusesEn: _s1StatusesEn,
      loopShort: effMech.loopZh,
      loopShortEn: _s1LoopEn,
      tradeoffShort: effMech.tradeoffZh,
      tradeoffShortEn: _s1TradeEn,
      tradeoffMods: Object.assign({}, activeTradeoffMods),
      s2Synergy: (s2Obj && s2Obj.synergyHook)
        ? (_isEvoS2En() ? `[${s2Obj.tag || 'Stage 2'} Synergy] ${s2Obj.synergyHook}` : `【${s2Obj.zh || '二阶'}联动】${s2Obj.synergyHook}`)
        : ((kIdx != null && STAGE2_SYNERGY_BY_KEYSTONE[kIdx]) ? STAGE2_SYNERGY_BY_KEYSTONE[kIdx](effBadge) : ''),
    });
    const n2 = (s2Idx === null || s2Idx === undefined || s2Idx === '') ? NaN : Number(s2Idx);
    const validS2 = Number.isInteger(n2) && n2 >= 0 && n2 < 5;
    if (validS2) s2Idx = n2;
    if (!validS2) {
      const s1Mods = Object.assign({}, s1.passive.mods);
      Object.entries(activeTradeoffMods).forEach(([k, v]) => { s1Mods[k] = (s1Mods[k] || 0) + v; });
      return {
        stage: 1,
        s1Idx,
        s2Idx: null,
        id: `${heroId}_s1_${s1.id}`,
        zh: s1.zh,
        en: _s1TitleEn,
        icon: s1.icon,
        color: s1.color,
        elem: s1.elem,
        tag: s1.tag,
        tagEn: _tagEn,
        doctrineId,
        doctrineZh: doctrine.zh,
        doctrineSummary: uCard ? `${uCard.loopShort}（${uCard.tradeoffShort}）` : `${doctrine.summary} ｜ ${effMech.loopZh}`,
        doctrineMechanic: effMech,
        branchHook: makeHook(null),
        keystone: null,
        prefix: s1.prefix,
        structKind: s1.structKind,
        targetSkillIdx: s1.targetSkillIdx,
        mutation: s1.mutation,
        desc: s1.desc,
        descEn: _s1LoopEn,
        addEff: s1.addEff,
        passive: {
          zh: s1.passive.zh,
          en: _s1TitleEn + ' Form',
          desc: uCard ? `${uCard.loopShort}（${uCard.tradeoffShort}）` : `${s1.passive.desc}`,
          descEn: _s1TradeEn ? `${_s1LoopEn} (${_s1TradeEn})` : _s1LoopEn,
          mods: s1Mods,
        },
      };
    }
    const s2 = getStage2QualitativeBranch(heroId, s2Idx);
    const s2Focus = list[s2Idx % list.length] || s1;
    const keystone = STAGE2_KEYSTONES[s2.idx] || STAGE2_KEYSTONES[0];
    const mergedMods = Object.assign({}, s1.passive.mods, { evoBranchKey: s2.key, evoBranchId: s2.branchId });
    Object.entries(activeTradeoffMods).forEach(([k, v]) => { mergedMods[k] = (mergedMods[k] || 0) + v; });
    const comboPrefix = s1.prefix;
    return {
      stage: 2,
      s1Idx,
      s2Idx: s2.idx,
      id: `${heroId}_s2_${s1.id}_${s2.key}`,
      zh: `${s1.zh}${s2.suffix}`,
      en: `${_s1TitleEn}${s2.suffix && !/[\u4e00-\u9fff]/.test(s2.suffix) ? s2.suffix : (' · ' + (s2.tag && !/[\u4e00-\u9fff]/.test(s2.tag) ? s2.tag : 'Apex'))}`,
      icon: s1.icon,
      color: s1.color,
      elem: s1.elem,
      tag: `${s1.tag}×${s2.tag}`,
      tagEn: `${_tagEn} × ${s2.tag && !/[\u4e00-\u9fff]/.test(s2.tag) ? s2.tag : 'Stage 2'}`,
      descEn: (s2.kitTag && !/[\u4e00-\u9fff]/.test(s2.kitTag)) ? `[Stage 2] ${s2.kitTag}` : `[Stage 2] ${_s1LoopEn}`,
      structKind: s1.structKind,
      targetSkillIdx: s1.targetSkillIdx,
      mutation: s1.mutation,
      desc: s2.synergyHook ? (_isEvoS2En() ? `[Stage 2] ${s2.kitTag}` : `【二阶觉醒】${s2.kitTag}`) : `${s1.desc} ｜ ${s2.kitTag}`,
      stage2Id: s2.branchId,
      stage2Rule: s2.rule || {},
      evoBranch: s2.evoBranch || 'branchA',
      doctrineId,
      doctrineZh: `${doctrine.zh}×${s2.tag}`,
      doctrineSummary: `${s1.desc} ｜ ${s2.kitTag}${s2.synergyHook ? (' ｜ ' + s2.synergyHook) : ''}`,
      doctrineMechanic: effMech,
      branchHook: makeHook(s2.idx, s2),
      keystone,
      evoBranchKey: s2.key,
      prefix: comboPrefix,
      addEff: s1.addEff,
      addEff2: { type: 'evo_qualitative_branch', branchId: s2.branchId, hook: s2.hook },
      passive: {
        zh: `${s1.passive.zh}·${s2.tag}`,
        desc: `${s1.desc} ｜ 二阶质变【${s2.tag}】：${s2.kitTag}`,
        mods: mergedMods,
      },
    };
  }

  function _isSupportSkill(sk) {
    if (!sk) return false;
    return sk.type === 'heal' || sk.type === 'buff' || sk.targetScope === 'self' || sk.targetScope === 'ally' || sk.targetScope === 'all_allies';
  }

  function _pushUniqueEff(effList, eff, addedLabels) {
    if (!eff || !eff.type) return false;
    const exists = effList.find(e => e && e.type === eff.type && (!eff.stat || e.stat === eff.stat));
    if (exists) return false;
    effList.push(Object.assign({}, eff));
    if (addedLabels) addedLabels.push(_isEvoS2En() ? (EFF_EN[eff.type] || (eff.type === 'evo_qualitative_branch' ? 'Stage-2 Mutation' : eff.type)) : (EFF_ZH[eff.type] || (eff.type === 'evo_qualitative_branch' ? '二阶质变分支' : eff.type)));
    return true;
  }

  function _sameRanks(a, b) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
    return true;
  }

  function _scaleDamage(sk, mul) {
    if (sk.dmgMax > 0) {
      sk.dmgMin = Math.max(1, Math.round((sk.dmgMin || 1) * mul));
      sk.dmgMax = Math.max(sk.dmgMin, Math.round(sk.dmgMax * mul));
    }
  }

  function transformHeroSkills(baseSkills, spec) {
    if (!spec || !Array.isArray(baseSkills)) return baseSkills;
    const _specStage = spec.stage || (spec.idx != null && spec.suffix ? 2 : 1);
    const _specId = spec.id || spec.name || (spec.idx != null ? ('s2_' + spec.idx) : (spec.tag || spec.suffix || 'evo'));
    const _specLabel = spec.zh || spec.name || spec.tag || (spec.suffix ? String(spec.suffix).replace(/^·/, '') : '真解进化');
    const _specTag = `${_specStage}:${_specId}:v2kit`;
    if (baseSkills.some(s => s && s._evoApplied === _specTag)) {
      return baseSkills.map(s => Object.assign({}, s, {
        effects: (s.effects || []).map(e => Object.assign({}, e)),
        fromRanks: Array.isArray(s.fromRanks) ? s.fromRanks.slice() : [1, 2, 3, 4],
        targetRanks: Array.isArray(s.targetRanks) ? s.targetRanks.slice() : [1, 2, 3, 4],
        evoChanges: Array.isArray(s.evoChanges) ? s.evoChanges.slice() : [],
      }));
    }

    const total = baseSkills.length;
    const doctrine = spec.doctrineId || 'cleave_vanguard';
    let s1WidenedOnce = false;
    let s2WidenedOnce = false;

    return baseSkills.map((sk, idx) => {
      const orig = (sk && sk._rawBase) ? sk._rawBase : sk;
      const cloned = Object.assign({}, orig, {
        fromRanks: Array.isArray(orig.fromRanks) ? orig.fromRanks.slice() : [1, 2, 3, 4],
        targetRanks: Array.isArray(orig.targetRanks) ? orig.targetRanks.slice() : [1, 2, 3, 4],
        effects: Array.isArray(orig.effects) ? orig.effects.map(e => Object.assign({}, e)) : [],
        _rawBase: Object.assign({}, orig, {
          fromRanks: Array.isArray(orig.fromRanks) ? orig.fromRanks.slice() : [1, 2, 3, 4],
          targetRanks: Array.isArray(orig.targetRanks) ? orig.targetRanks.slice() : [1, 2, 3, 4],
          effects: Array.isArray(orig.effects) ? orig.effects.map(e => Object.assign({}, e)) : [],
        }),
      });

      const origScope = orig.targetScope || 'single';
      const origFrom = Array.isArray(orig.fromRanks) ? orig.fromRanks.slice() : [1, 2, 3, 4];
      const origTargets = Array.isArray(orig.targetRanks) ? orig.targetRanks.slice() : [1, 2, 3, 4];
      const origCd = orig.cooldown || 0;
      const origElem = orig.element || null;
      const isSup = _isSupportSkill(orig);
      const isOff = !isSup && (orig.dmgMax > 0 || orig.type === 'melee' || orig.type === 'ranged');
      const isLast = idx === total - 1;
      const addedEffLabels = [];

      const cleanName = String(orig.name || '').replace(/^【[^】]+】/, '');
      cloned.baseName = orig.name;
      cloned.name = `${spec.prefix}${cleanName}`;

      // M4_R75/R76: Zero numerical stat-pad scaling; apply real structural mutation on targetSkillIdx
      if (spec.mutation && idx === spec.targetSkillIdx) {
        const mut = spec.mutation;
        cloned.structuralMutation = Object.assign({ kind: spec.structKind, id: spec.id }, mut);
        if (Array.isArray(mut.fromRanksOverride)) cloned.fromRanks = mut.fromRanksOverride.slice();
        if (Array.isArray(mut.targetRanksOverride)) cloned.targetRanks = mut.targetRanksOverride.slice();
        if (mut.targetScopeOverride) cloned.targetScope = mut.targetScopeOverride;
        if (mut.ignoreProt) cloned.ignoreProt = true;
        if (mut.ignoreGuard) cloned.ignoreGuard = true;
        if (mut.addEffect) _pushUniqueEff(cloned.effects, mut.addEffect, addedEffLabels);
        if (spec.desc) addedEffLabels.push(spec.desc);
      }

      // Apply Stage-1 Full-Kit Structural Doctrine
      if (doctrine === 'cleave_vanguard') {
        if (isOff && origScope === 'single' && !s1WidenedOnce) {
          cloned.targetScope = 'front2';
          cloned.targetRanks = [1, 2];
          _scaleDamage(cloned, 0.88);
          s1WidenedOnce = true;
        }
        if (isOff && idx <= 2) {
          cloned.fromRanks = [1, 2, 3];
          _pushUniqueEff(cloned.effects, { type: 'sunder', chance: 100 }, addedEffLabels);
        }
        if (isOff && isLast) {
          _pushUniqueEff(cloned.effects, { type: 'armorPierce', ratio: 0.35 }, addedEffLabels);
          _pushUniqueEff(cloned.effects, { type: 'push', dist: 1, chance: 95 }, addedEffLabels);
        }
        if (isSup) {
          cloned.fromRanks = [1, 2, 3, 4];
          _pushUniqueEff(cloned.effects, { type: 'buff', stat: 'dmgPct', val: 16, dur: 2 }, addedEffLabels);
        }
      } else if (doctrine === 'sniper_pierce') {
        if (isOff) {
          cloned.targetRanks = [1, 2, 3, 4];
          if (idx <= 1) cloned.fromRanks = [1, 2, 3, 4];
          if (idx === 0 || isLast) _pushUniqueEff(cloned.effects, { type: 'armorPierce', ratio: 0.35 }, addedEffLabels);
          if (idx === 1 || idx === 2) _pushUniqueEff(cloned.effects, { type: 'bonusVsMarked', pct: 35 }, addedEffLabels);
          cloned.acc = (cloned.acc || 90) + 6;
        }
        if (isSup) {
          cloned.fromRanks = [1, 2, 3, 4];
          _pushUniqueEff(cloned.effects, { type: 'buff', stat: 'crit', val: 14, dur: 2 }, addedEffLabels);
          _pushUniqueEff(cloned.effects, { type: 'buff', stat: 'acc', val: 12, dur: 2 }, addedEffLabels);
        } else if (idx === 2) {
          _pushUniqueEff(cloned.effects, { type: 'mark', dur: 3 }, addedEffLabels);
          _pushUniqueEff(cloned.effects, { type: 'deStealth' }, addedEffLabels);
        }
      } else if (doctrine === 'dot_catalyst') {
        const dotType = (spec.elem === 'burn' || spec.elem === 'bleed') ? spec.elem : 'blight';
        if (isOff && origScope === 'single' && !s1WidenedOnce && idx >= 1) {
          cloned.targetScope = (idx % 2 === 1) ? 'front2' : 'back2';
          cloned.targetRanks = cloned.targetScope === 'front2' ? [1, 2] : [3, 4];
          _scaleDamage(cloned, 0.88);
          s1WidenedOnce = true;
        }
        if (isOff && idx <= 2) {
          _pushUniqueEff(cloned.effects, { type: dotType, dmg: 4, dur: 3, chance: 110 }, addedEffLabels);
        }
        if (isOff && (idx === 3 || isLast)) {
          _pushUniqueEff(cloned.effects, { type: 'detonateDot', ratio: 0.75 }, addedEffLabels);
          _pushUniqueEff(cloned.effects, { type: 'spreadElements' }, addedEffLabels);
        }
        if (isSup) {
          cloned.fromRanks = [1, 2, 3, 4];
          _pushUniqueEff(cloned.effects, { type: 'buff', stat: 'acc', val: 10, dur: 2 }, addedEffLabels);
        }
      } else if (doctrine === 'guardian_riposte') {
        if (isSup) {
          cloned.fromRanks = [1, 2, 3, 4];
          if (origScope === 'self') cloned.targetScope = 'all_allies';
          _pushUniqueEff(cloned.effects, { type: 'buff', stat: 'prot', val: 12, dur: 2 }, addedEffLabels);
          _pushUniqueEff(cloned.effects, { type: 'riposte', dur: 2 }, addedEffLabels);
        }
        if (isOff) {
          if (idx <= 2) cloned.fromRanks = [1, 2, 3];
          if (idx === 0 || idx === 2) _pushUniqueEff(cloned.effects, { type: 'riposte', dur: 2 }, addedEffLabels);
          if (idx === 1 && origScope === 'single' && !s1WidenedOnce) {
            cloned.targetScope = 'front2';
            cloned.targetRanks = [1, 2];
            _scaleDamage(cloned, 0.90);
            s1WidenedOnce = true;
          }
        }
      } else if (doctrine === 'medic_sanctuary') {
        if (isSup) {
          cloned.fromRanks = [1, 2, 3, 4];
          if (origScope === 'ally' || origScope === 'self') {
            cloned.targetScope = 'all_allies';
            cloned.targetRanks = [1, 2, 3, 4];
          }
          _pushUniqueEff(cloned.effects, { type: 'cureDots' }, addedEffLabels);
          _pushUniqueEff(cloned.effects, { type: 'stressHeal', val: 7 }, addedEffLabels);
        }
        if (isOff) {
          cloned.fromRanks = [1, 2, 3, 4];
          if (idx <= 2) _pushUniqueEff(cloned.effects, { type: 'stressHeal', val: 5 }, addedEffLabels);
          if (isLast) _pushUniqueEff(cloned.effects, { type: 'cureDots' }, addedEffLabels);
        }
      } else if (doctrine === 'assassin_shadow') {
        if (isOff) {
          if (idx <= 2) cloned.fromRanks = [1, 2, 3, 4];
          if (idx === 0 || isLast) _pushUniqueEff(cloned.effects, { type: 'armorPierce', ratio: 0.35 }, addedEffLabels);
          if (idx === 1) _pushUniqueEff(cloned.effects, { type: 'cloneEcho', ratio: 0.38 }, addedEffLabels);
          if (idx === 2) _pushUniqueEff(cloned.effects, { type: 'deStealth' }, addedEffLabels);
        }
        if (isSup) {
          cloned.fromRanks = [1, 2, 3, 4];
          _pushUniqueEff(cloned.effects, { type: 'stealth', dur: 1 }, addedEffLabels);
          _pushUniqueEff(cloned.effects, { type: 'buff', stat: 'crit', val: 14, dur: 2 }, addedEffLabels);
        }
      } else if (doctrine === 'tempo_commander') {
        if (cloned.cooldown && cloned.cooldown > 0) cloned.cooldown = Math.max(0, cloned.cooldown - 1);
        if (isSup) {
          cloned.fromRanks = [1, 2, 3, 4];
          if (origScope === 'self' || origScope === 'ally') {
            cloned.targetScope = 'all_allies';
            cloned.targetRanks = [1, 2, 3, 4];
          }
          _pushUniqueEff(cloned.effects, { type: 'buff', stat: 'spd', val: 3, dur: 2 }, addedEffLabels);
          _pushUniqueEff(cloned.effects, { type: 'stressHeal', val: 6 }, addedEffLabels);
        }
        if (isOff) {
          if (idx <= 2) cloned.fromRanks = [1, 2, 3, 4];
          if (idx === 1) _pushUniqueEff(cloned.effects, { type: 'pull', dist: 1, chance: 95 }, addedEffLabels);
          if (isLast) _pushUniqueEff(cloned.effects, { type: 'stressHeal', val: 6 }, addedEffLabels);
        }
      } else if (doctrine === 'vamp_drain') {
        if (isOff) {
          if (origScope === 'single' && !s1WidenedOnce && idx >= 1) {
            cloned.targetScope = 'front2';
            cloned.targetRanks = [1, 2];
            _scaleDamage(cloned, 0.89);
            s1WidenedOnce = true;
          }
          if (idx <= 2 || isLast) _pushUniqueEff(cloned.effects, { type: 'lifesteal', ratio: 0.22 }, addedEffLabels);
          if (idx === 0 || idx === 2) _pushUniqueEff(cloned.effects, { type: 'bleed', dmg: 4, dur: 2, chance: 105 }, addedEffLabels);
        }
        if (isSup) {
          cloned.fromRanks = [1, 2, 3, 4];
          _pushUniqueEff(cloned.effects, { type: 'buff', stat: 'dmgPct', val: 20, dur: 2 }, addedEffLabels);
        }
      } else if (doctrine === 'aoe_cataclysm') {
        if (isOff) {
          if (isLast && origScope !== 'all') {
            cloned.targetScope = 'all';
            cloned.targetRanks = [1, 2, 3, 4];
            _scaleDamage(cloned, 0.78);
          } else if (origScope === 'single' && !s1WidenedOnce) {
            cloned.targetScope = (idx % 2 === 0) ? 'front2' : 'back2';
            cloned.targetRanks = cloned.targetScope === 'front2' ? [1, 2] : [3, 4];
            _scaleDamage(cloned, 0.88);
            s1WidenedOnce = true;
          }
          if (idx >= 2) _pushUniqueEff(cloned.effects, { type: 'sunder', chance: 95 }, addedEffLabels);
        }
        if (isSup) {
          cloned.fromRanks = [1, 2, 3, 4];
          _pushUniqueEff(cloned.effects, { type: 'buff', stat: 'dmgPct', val: 18, dur: 2 }, addedEffLabels);
        }
      } else if (doctrine === 'control_disrupt') {
        if (isOff) {
          cloned.targetRanks = [1, 2, 3, 4];
          if (idx === 0) _pushUniqueEff(cloned.effects, { type: 'mark', dur: 3 }, addedEffLabels);
          if (idx === 1) _pushUniqueEff(cloned.effects, { type: 'pull', dist: 1, chance: 100 }, addedEffLabels);
          if (idx === 2) _pushUniqueEff(cloned.effects, { type: 'purgeBuffs' }, addedEffLabels);
          if (isLast) _pushUniqueEff(cloned.effects, { type: 'shuffle', chance: 100 }, addedEffLabels);
        }
        if (isSup) {
          cloned.fromRanks = [1, 2, 3, 4];
          _pushUniqueEff(cloned.effects, { type: 'buff', stat: 'acc', val: 12, dur: 2 }, addedEffLabels);
        }
      } else if (doctrine === 'thorns_bulwark') {
        if (isSup) {
          cloned.fromRanks = [1, 2, 3, 4];
          _pushUniqueEff(cloned.effects, { type: 'block', stacks: 1, chance: 100 }, addedEffLabels);
          _pushUniqueEff(cloned.effects, { type: 'thorns', dur: 2, chance: 100 }, addedEffLabels);
        } else if (isOff) {
          cloned.fromRanks = [1, 2, 3];
          if (idx === 0 || isLast) _pushUniqueEff(cloned.effects, { type: 'thorns', dur: 2, chance: 100 }, addedEffLabels);
          else _pushUniqueEff(cloned.effects, { type: 'block', stacks: 1, chance: 100 }, addedEffLabels);
        }
      } else if (doctrine === 'blind_mirage') {
        if (isOff) {
          cloned.targetRanks = [1, 2, 3, 4];
          if (idx % 2 === 0) _pushUniqueEff(cloned.effects, { type: 'blind', dur: 2, chance: 120 }, addedEffLabels);
          else _pushUniqueEff(cloned.effects, { type: 'slow', dur: 2, chance: 120 }, addedEffLabels);
        } else {
          cloned.fromRanks = [1, 2, 3, 4];
          _pushUniqueEff(cloned.effects, { type: 'buff', stat: 'dodge', val: 12, dur: 2 }, addedEffLabels);
        }
      } else if (doctrine === 'grievous_reaper') {
        if (isOff) {
          _pushUniqueEff(cloned.effects, { type: 'grievous', dur: 2, chance: 125 }, addedEffLabels);
          if (idx === 0 || isLast) _pushUniqueEff(cloned.effects, { type: 'armorPierce', ratio: 0.25 }, addedEffLabels);
        } else {
          cloned.fromRanks = [1, 2, 3, 4];
          _pushUniqueEff(cloned.effects, { type: 'buff', stat: 'dmgPct', val: 15, dur: 2 }, addedEffLabels);
        }
      } else if (doctrine === 'haste_echo') {
        if (cloned.cooldown && cloned.cooldown > 0) cloned.cooldown = Math.max(0, cloned.cooldown - 1);
        if (isSup || idx === 0) {
          cloned.fromRanks = [1, 2, 3, 4];
          _pushUniqueEff(cloned.effects, { type: 'haste', dur: 2, chance: 100 }, addedEffLabels);
        } else if (isOff && isLast) {
          _pushUniqueEff(cloned.effects, { type: 'cloneEcho', dur: 2 }, addedEffLabels);
        }
      } else if (doctrine === 'vuln_executioner') {
        if (isOff) {
          if (idx === 0 || idx === 1) _pushUniqueEff(cloned.effects, { type: 'vulnerable', dur: 2, chance: 125 }, addedEffLabels);
          if (isLast) _pushUniqueEff(cloned.effects, { type: 'armorPierce', ratio: 0.30 }, addedEffLabels);
          cloned.crit = (cloned.crit || 0) + 6;
        } else {
          cloned.fromRanks = [1, 2, 3, 4];
          _pushUniqueEff(cloned.effects, { type: 'buff', stat: 'crit', val: 10, dur: 2 }, addedEffLabels);
        }
      }

      // Unified element conversion on offensive skills
      if (spec.elem && spec.elem !== 'heal' && spec.elem !== 'buff' && cloned.dmgMax > 0) {
        if (spec.elem === 'light') {
          cloned.crit = (cloned.crit || 0) + 5;
        } else if (!cloned.element || spec.stage === 2) {
          cloned.element = spec.elem;
        }
      }

      // Inject Stage-1 signature effect
      const _supEffTypes = ['stressHeal', 'cureDots', 'buff', 'riposte', 'stealth', 'cloneEcho', 'guard'];
      if (spec.addEff && (cloned.dmgMax > 0 || _supEffTypes.includes(spec.addEff.type))) {
        _pushUniqueEff(cloned.effects, spec.addEff, addedEffLabels);
      }

      // Apply Stage-2 Ultimate Full-Kit Doctrinal Overhaul
      if (spec.stage === 2) {
        const cat = spec.s2CatalystIdx != null ? spec.s2CatalystIdx : 0;
        if (cat === 0) {
          // 破晓真解: 破阵斩首体系
          if (idx === 0) cloned.fromRanks = [1, 2, 3, 4];
          if (isOff && cloned.targetScope === 'single' && !s2WidenedOnce) {
            cloned.targetScope = 'front2';
            cloned.targetRanks = [1, 2];
            _scaleDamage(cloned, 0.90);
            s2WidenedOnce = true;
          }
          if (isOff) {
            _pushUniqueEff(cloned.effects, { type: 'armorPierce', ratio: 0.35 }, addedEffLabels);
            if (isLast || idx === 0) _pushUniqueEff(cloned.effects, { type: 'bonusVsBoss', pct: 30 }, addedEffLabels);
          }
        } else if (cat === 1) {
          // 极意共鸣: 全域元素共振体系
          if (isOff && isLast && cloned.targetScope !== 'all') {
            cloned.targetScope = 'all';
            cloned.targetRanks = [1, 2, 3, 4];
            _scaleDamage(cloned, 0.80);
          }
          if (isOff && idx <= 2) _pushUniqueEff(cloned.effects, { type: 'spreadElements' }, addedEffLabels);
          if (isOff && (idx === 3 || isLast)) _pushUniqueEff(cloned.effects, { type: 'detonateDot', ratio: 0.85 }, addedEffLabels);
        } else if (cat === 2) {
          // 疾风连舞: 零滞全位连携体系
          if (cloned.cooldown && cloned.cooldown > 0) cloned.cooldown = Math.max(0, cloned.cooldown - 1);
          if (idx <= 3) cloned.fromRanks = [1, 2, 3, 4];
          if (isOff && (idx === 0 || idx === spec.s2Idx)) {
            _pushUniqueEff(cloned.effects, { type: 'cloneEcho', ratio: 0.35 }, addedEffLabels);
          }
          if (isSup) _pushUniqueEff(cloned.effects, { type: 'buff', stat: 'spd', val: 3, dur: 2 }, addedEffLabels);
        } else if (cat === 3) {
          // 圣域不朽: 铁壁群护反击体系
          if (isSup) {
            cloned.fromRanks = [1, 2, 3, 4];
            cloned.targetScope = 'all_allies';
            cloned.targetRanks = [1, 2, 3, 4];
            _pushUniqueEff(cloned.effects, { type: 'cureDots' }, addedEffLabels);
            _pushUniqueEff(cloned.effects, { type: 'stressHeal', val: 8 }, addedEffLabels);
          }
          if (isOff && idx <= 1) _pushUniqueEff(cloned.effects, { type: 'riposte', dur: 2 }, addedEffLabels);
          if (isOff && idx >= 2) _pushUniqueEff(cloned.effects, { type: 'lifesteal', ratio: 0.18 }, addedEffLabels);
        } else if (cat === 4) {
          // 深渊终章: 禁断斩杀收割体系
          if (isOff && cloned.targetScope === 'single' && !s2WidenedOnce) {
            cloned.targetScope = 'back2';
            cloned.targetRanks = [3, 4];
            _scaleDamage(cloned, 0.90);
            s2WidenedOnce = true;
          }
          if (isOff && idx <= 1) _pushUniqueEff(cloned.effects, { type: 'mark', dur: 3 }, addedEffLabels);
          if (isOff && (idx === 2 || isLast)) {
            _pushUniqueEff(cloned.effects, { type: 'armorPierce', ratio: 0.35 }, addedEffLabels);
            _pushUniqueEff(cloned.effects, { type: 'bonusVsMarked', pct: 45 }, addedEffLabels);
          }
        }

        // Secondary focus signature boost on focus slot
        if (spec.addEff2 && idx === spec.s2Idx) {
          const _supOnlyEff = _supEffTypes.includes(spec.addEff2.type);
          if (cloned.dmgMax > 0 || _supOnlyEff) {
            const added = _pushUniqueEff(cloned.effects, spec.addEff2, addedEffLabels);
            if (!added) {
              const _existing = cloned.effects.find(e => e && e.type === spec.addEff2.type);
              if (_existing) {
                if (typeof _existing.dmg === 'number') _existing.dmg += 2;
                if (typeof _existing.dur === 'number') _existing.dur += 1;
                if (typeof _existing.chance === 'number') _existing.chance = Math.min(180, _existing.chance + 25);
                if (typeof _existing.val === 'number') _existing.val += (_existing.val >= 0 ? Math.max(2, Math.round(Math.abs(_existing.val) * 0.25)) : -Math.max(2, Math.round(Math.abs(_existing.val) * 0.25)));
                if (typeof _existing.ratio === 'number') _existing.ratio = Math.min(0.85, +(_existing.ratio + 0.08).toFixed(2));
              }
              if (cloned.dmgMax > 0) {
                cloned.dmgMax = Math.max(cloned.dmgMax + 2, Math.round(cloned.dmgMax * 1.10));
                cloned.crit = (cloned.crit || 0) + 6;
              }
            }
          } else {
            _pushUniqueEff(cloned.effects, { type: 'buff', stat: 'dmgPct', val: 18, dur: 2 }, addedEffLabels);
          }
        }
      }

      // Compute concise structural diff tags for this skill
      const _enCh = _isEvoS2En();
      const evoChanges = [];
      const newScope = cloned.targetScope || 'single';
      if (newScope !== origScope) {
        evoChanges.push(_enCh ? `Target:${SCOPE_EN[origScope] || origScope}→${SCOPE_EN[newScope] || newScope}` : `目标:${SCOPE_ZH[origScope] || origScope}→${SCOPE_ZH[newScope] || newScope}`);
      }
      if (!_sameRanks(cloned.fromRanks, origFrom)) {
        evoChanges.push(_enCh ? (cloned.fromRanks.length === 4 ? 'Pos:Any R1-4' : `Pos:R${cloned.fromRanks.join('')}`) : (cloned.fromRanks.length === 4 ? '站位:全1-4位可放' : `站位:位${cloned.fromRanks.join('')}`));
      }
      if (newScope === origScope && !_sameRanks(cloned.targetRanks, origTargets)) {
        evoChanges.push(_enCh ? (cloned.targetRanks.length === 4 ? 'Range:Any R1-4' : `Range:R${cloned.targetRanks.join('')}`) : (cloned.targetRanks.length === 4 ? '射程:全1-4位' : `射程:位${cloned.targetRanks.join('')}`));
      }
      if ((cloned.cooldown || 0) !== origCd) {
        evoChanges.push(_enCh ? `CD:${origCd}→${cloned.cooldown || 0}` : `冷却:${origCd}→${cloned.cooldown || 0}`);
      }
      if (cloned.element && cloned.element !== origElem) {
        const _ELEM_ZH = { burn: '灼烧', fire: '灼烧', sunder: '破甲', curse: '诅咒', bleed: '流血', void: '虚空', blight: '剧毒', poison: '剧毒', shock: '感电', thunder: '感电', freeze: '冰冻', ice: '冰冻' };
        const _ELEM_EN = { burn: 'Burn', fire: 'Burn', sunder: 'Sunder', curse: 'Curse', bleed: 'Bleed', void: 'Void', blight: 'Blight', poison: 'Blight', shock: 'Shock', thunder: 'Shock', freeze: 'Freeze', ice: 'Freeze' };
        evoChanges.push(_enCh ? `Elem:${_ELEM_EN[cloned.element] || cloned.element}` : `元素:${_ELEM_ZH[cloned.element] || cloned.element}`);
      }
      if (addedEffLabels.length) {
        const uniq = Array.from(new Set(addedEffLabels.map(l => (/^struct_/i.test(String(l || '')) || String(l || '').startsWith('【结构突变】')) ? (_enCh ? 'Signature Mutation' : `专属突变(${(spec.branchHook && spec.branchHook.roleTag) || spec.zh || '原语'})`) : l))).slice(0, 3);
        evoChanges.push(_enCh ? `Added:${uniq.join(' · ')}` : `新增:${uniq.join('·')}`);
      }

      cloned.evoChanges = evoChanges;
      cloned.evoStage = _specStage;
      cloned.evoColor = spec.color || '#f0c040';
      const _cleanOrigDesc = String(orig.desc || '').replace(/^\[[^\]]+\]\s*/, '').replace(/^[^｜]+｜\s*/, '');
      cloned.desc = evoChanges.length
        ? `[${_specLabel}] ${evoChanges.join(' / ')} ｜ ${_cleanOrigDesc}`
        : `[${_specLabel}] ${_cleanOrigDesc}`;
      cloned._evoApplied = _specTag;
      return cloned;
    });
  }

  function previewKitTransformation(hero, spec) {
    if (!hero || typeof hero !== 'object' || !spec) return { changedCount: 0, totalCount: 0, summaryText: '', items: [] };
    const tpl = (typeof DD_HEROES !== 'undefined' && DD_HEROES.find(x => x && x.id === hero.id)) || hero;
    const _rawBase = (tpl && tpl.skills) || hero.skills || [];
    const baseSkills = Array.isArray(_rawBase) ? _rawBase.filter(sk => sk && typeof sk === 'object') : [];
    const transformed = transformHeroSkills(baseSkills, spec);
    const items = transformed.map((sk, idx) => ({
      idx,
      skillId: (baseSkills[idx] && baseSkills[idx].id) || sk.id || '',
      baseName: sk.baseName || (baseSkills[idx] && baseSkills[idx].name) || sk.name,
      baseNameEn: (baseSkills[idx] && (baseSkills[idx].en_name || baseSkills[idx].nameEn)) || sk.en_name || sk.baseName || sk.name,
      newName: sk.name,
      changes: Array.isArray(sk.evoChanges) ? sk.evoChanges : [],
    }));
    const changedCount = items.filter(it => it.changes.length > 0).length;
    const totalCount = items.length;
    const summaryText = `${changedCount}/${totalCount} 技能重构（${spec.zh || spec.tag}）`;
    const summaryEn = `${changedCount}/${totalCount} Skills Reworked (${spec.en || spec.tagEn || EVO_TAG_EN[spec.tag] || 'Doctrine'})`;
    return { changedCount, totalCount, summaryText, summaryEn, items };
  }

  function resolveHeroKit(hero) {
    if (!hero || typeof hero !== 'object') {
      return { stage: 0, spec: null, skills: [], passive: null, mods: {}, kitSummary: '', kitChanges: [] };
    }
    ensureEvolutionFields(hero);
    const tpl = (typeof DD_HEROES !== 'undefined' && DD_HEROES.find(x => x && x.id === hero.id)) || hero;
    if (hero && hero.isDegraded) {
      const _rawD = (Array.isArray(hero.skills) && hero.skills.length)
        ? hero.skills
        : ((tpl && tpl.degradedSkills) || []);
      const dSk = Array.isArray(_rawD) ? _rawD.filter(sk => sk && typeof sk === 'object') : [];
      return { stage: 0, spec: null, skills: dSk, passive: null, mods: {}, kitSummary: '', kitChanges: [] };
    }
    const _rawBase = (hero && hero._skillsScaled && Array.isArray(hero.skills) && hero.skills.length)
      ? hero.skills
      : ((tpl && tpl.skills) || (hero && hero.skills) || []);
    const baseSkills = Array.isArray(_rawBase) ? _rawBase.filter(sk => sk && typeof sk === 'object') : [];
    const evo = hero.skillEvolution || { stage: 0, s1Idx: null, s2Idx: null };
    const spec = evo.stage >= 1 ? getStyleSpec(hero.id, evo.s1Idx, evo.stage >= 2 ? evo.s2Idx : null) : null;
    const skills = transformHeroSkills(baseSkills, spec);
    const kitChanges = spec ? skills.map((sk, idx) => ({
      idx,
      baseName: sk.baseName || sk.name,
      newName: sk.name,
      changes: Array.isArray(sk.evoChanges) ? sk.evoChanges : [],
    })) : [];
    const changedCount = kitChanges.filter(x => x.changes.length > 0).length;
    const kitSummary = spec ? `${changedCount}/${skills.length} 技能重构 · ${spec.zh || spec.tag}` : '';
    return {
      stage: spec ? spec.stage : 0,
      spec,
      skills,
      passive: spec ? spec.passive : null,
      mods: (spec && spec.passive && spec.passive.mods) || {},
      kitSummary,
      kitChanges,
    };
  }

  function getAvailableEvolutions(hero, guildLv) {
    if (!hero || typeof hero !== 'object') return [];
    ensureEvolutionFields(hero);
    if (hero && hero.isDegraded) return [];
    const tpl = (typeof DD_HEROES !== 'undefined' && DD_HEROES.find(x => x && x.id === hero.id)) || hero;
    const _rawBase = (tpl && tpl.skills) || hero.skills || [];
    const baseSkills = Array.isArray(_rawBase) ? _rawBase.filter(sk => sk && typeof sk === 'object') : [];
    const evo = hero.skillEvolution;
    const list = getHeroStage1List(hero.id);
    const gLv = guildLv || 1;
    const nextStage = evo.stage === 0 ? 1 : (evo.stage === 1 ? 2 : 0);
    const reqUses = nextStage === 1 ? STAGE1_REQUIRED_USES : STAGE2_REQUIRED_USES;
    const cost = nextStage === 1 ? STAGE1_COST : STAGE2_COST;
    return baseSkills.map((sk, idx) => {
      const _rawUses = Number((hero.skillUseCounts && hero.skillUseCounts[sk.id]) || 0); const uses = (Number.isFinite(_rawUses) && _rawUses > 0) ? Math.floor(_rawUses) : 0;
      const previewSpec = nextStage === 1
        ? getStyleSpec(hero.id, idx, null)
        : (nextStage === 2 ? getStyleSpec(hero.id, evo.s1Idx, idx) : getStyleSpec(hero.id, evo.s1Idx, evo.s2Idx));
      const ready = nextStage > 0 && uses >= reqUses && gLv >= cost.guildLv;
      const kitPreview = previewSpec ? previewKitTransformation(hero, previewSpec) : null;
      return {
        idx,
        skillId: sk.id,
        skillName: sk.name,
        uses,
        reqUses,
        pct: Math.min(100, Math.round((uses / reqUses) * 100)),
        nextStage,
        cost,
        guildOk: gLv >= cost.guildLv,
        ready,
        previewSpec,
        kitPreview,
        s1Style: list[idx],
      };
    });
  }


  function recommendNextEvolutionTarget(hero, guildLv) {
    const evos = getAvailableEvolutions(hero, guildLv);
    if (!Array.isArray(evos) || !evos.length) return null;
    const candidates = evos.filter(e => e && e.nextStage > 0);
    if (!candidates.length) return null;
    candidates.sort((a, b) => {
      if (a.ready !== b.ready) return a.ready ? -1 : 1;
      if (b.pct !== a.pct) return b.pct - a.pct;
      return b.uses - a.uses;
    });
    const best = candidates[0];
    const remainingUses = Math.max(0, best.reqUses - best.uses);
    const stageLbl = best.nextStage === 1 ? '一阶流派' : '二阶终极';
    const specZh = (best.previewSpec && best.previewSpec.zh) ? best.previewSpec.zh : best.skillName;
    const summaryZh = best.ready
      ? `✨ 可立即觉醒${stageLbl}【${specZh}】（熟练度 ${best.uses}/${best.reqUses}）`
      : (best.guildOk
        ? `📈 距${stageLbl}【${specZh}】还差 ${remainingUses} 次「${best.skillName}」（${best.pct}%）`
        : `🏛️ 熟练度已达 ${best.pct}%，需升级公会至 Lv.${best.cost.guildLv} 解锁${stageLbl}`);
    const stageLblEn = best.nextStage === 1 ? 'Stage 1 Doctrine' : 'Stage 2 Apex';
    const specEn = (best.previewSpec && (best.previewSpec.en || best.previewSpec.tagEn || EVO_TAG_EN[best.previewSpec.tag])) ? (best.previewSpec.en || best.previewSpec.tagEn || EVO_TAG_EN[best.previewSpec.tag]) : 'Doctrine';
    const summaryEn = best.ready
      ? `✨ Ready to unlock ${stageLblEn} [${specEn}] (Mastery ${best.uses}/${best.reqUses})`
      : (best.guildOk
        ? `📈 ${remainingUses} more casts to unlock ${stageLblEn} [${specEn}] (${best.pct}%)`
        : `🏛️ Mastery ${best.pct}% — upgrade Guild to Lv.${best.cost.guildLv} for ${stageLblEn}`);
    return {
      idx: best.idx,
      skillId: best.skillId,
      skillName: best.skillName,
      nextStage: best.nextStage,
      uses: best.uses,
      reqUses: best.reqUses,
      remainingUses,
      pct: best.pct,
      ready: best.ready,
      specZh,
      summaryZh,
      summaryEn,
    };
  }

  function recommendBestDoctrineForHero(heroId, party, opts) {
    if (typeof heroId !== 'string' || !heroId) return null;
    const styles = getHeroStage1List(heroId);
    const docs = resolveHeroStage1Doctrines(heroId);
    if (!Array.isArray(styles) || !styles.length) return null;
    const isEn = (opts && typeof opts.forceEn === 'boolean') ? opts.forceEn : (typeof globalThis !== 'undefined' && ((globalThis.G && globalThis.G.lang === 'en') || (globalThis.DDI18n && typeof globalThis.DDI18n.getLang === 'function' && globalThis.DDI18n.getLang() === 'en')));
    const difficulty = (opts && opts.difficulty) || 'apprentice';
    const heroes = Array.isArray(party) ? party.filter(Boolean) : [];

    // Diagnose party needs from teammates
    let hasHeal = false, hasStressHeal = false, hasGuard = false, dotSkillCount = 0;
    for (let i = 0; i < heroes.length; i++) {
      const h = heroes[i];
      const sks = Array.isArray(h.skills) ? h.skills : [];
      for (let j = 0; j < sks.length; j++) {
        const sk = sks[j];
        if (!sk) continue;
        if (sk.type === 'heal' || sk.type === 'healAll') hasHeal = true;
        if (sk.type === 'guard') hasGuard = true;
        const effs = Array.isArray(sk.effects) ? sk.effects : [];
        for (let k = 0; k < effs.length; k++) {
          const t = effs[k] && effs[k].type;
          if (t === 'heal' || t === 'healAll' || t === 'hot') hasHeal = true;
          if (t === 'stressHeal' || t === 'sot') hasStressHeal = true;
          if (t === 'guard') hasGuard = true;
          if (t === 'bleed' || t === 'blight' || t === 'poison' || t === 'burn') dotSkillCount++;
        }
      }
    }

    const highTier = difficulty === 'champion' || difficulty === 'darkest';
    const ranked = [];
    for (let idx = 0; idx < styles.length; idx++) {
      const st = styles[idx];
      const docId = (Array.isArray(docs) && docs[idx]) ? docs[idx] : `${heroId}_s1_${idx}`;
      const uCard = getUniqueStage1Card(heroId, idx);
      const roleTag = (uCard && uCard.roleTag) || st.zh || docId;
      const loopZh = (uCard && uCard.loopShort) || st.desc || '';
      const tradeoffZh = (uCard && uCard.tradeoffShort) || '';
      const tMods = (uCard && uCard.tradeoffMods) || {};
      const statusText = (uCard && Array.isArray(uCard.statuses)) ? uCard.statuses.join(' ') : '';
      const sig = `${roleTag} ${statusText} ${loopZh} ${st.tag || ''}`;

      const isSustain = /治疗|回血|反哺|净潮|茶雾|圣火|吸净|护盾|共生/.test(sig);
      const isStress = /减压|共明|和声|守夜|安可|净化/.test(sig);
      const isFrontline = /潮墙|护阵|承链|滞空|熔壳|格挡|替身|炮台|完碎|格圆|伏击|反震/.test(sig);
      const isDot = /灼烧|流血|毒|瘟疫|凝血|潜冰|寒霜|延爆|引信|余烬|釉火|厄运|剥抗/.test(sig);
      const isControl = /拖阵|拖拽|封位|换格|诱拉|逆换|封区|碎阵|震推|洗阵|捕夹|魅惑/.test(sig);
      const isBurst = /贯刺|星狙|月狙|斩印|突刺|死刑|贯阵|拽杀|集火|礼花|俯冲|神罚/.test(sig);

      let score = 50;
      let reasonZh = `【${roleTag}】机制均衡独立，均衡推进`;
      let reasonEn = `[${roleTag}] Balanced hero-specific loop for general progression`;

      if (!hasHeal && isSustain) {
        score += 44;
        reasonZh = `队伍缺乏稳定续航，【${roleTag}】可显著稳住血线并补足净化/护盾`;
        reasonEn = `Party lacks sustain — [${roleTag}] stabilizes HP and cleansing`;
      } else if (!hasStressHeal && isStress) {
        score += 36;
        reasonZh = `队伍缺少减压手段，【${roleTag}】可缓解高压崩溃风险`;
        reasonEn = `Party lacks stress relief — [${roleTag}] keeps sanity stable`;
      } else if ((!hasGuard || highTier) && isFrontline) {
        score += 33;
        reasonZh = highTier
          ? `高难度/冠军 Boss 爆发高，【${roleTag}】的前排承伤/格挡容错最高`
          : `补足前排护卫与阵型反制，【${roleTag}】可显著降低全队承伤`;
        reasonEn = highTier
          ? `[${roleTag}] provides top survivability vs Champion/Darkest bursts`
          : `[${roleTag}] reinforces frontline guard and counter pressure`;
      } else if (dotSkillCount >= 3 && isDot) {
        score += 34;
        reasonZh = `队内持续伤害密集，【${roleTag}】可高频叠层并触发延时结算收益`;
        reasonEn = `Strong DoT synergy — [${roleTag}] amplifies stack & detonation value`;
      } else if (isBurst) {
        score += 20;
        reasonZh = `【${roleTag}】强化核心点杀与破防效率，压缩关键回合数`;
        reasonEn = `[${roleTag}] accelerates priority burst to shorten combat TTK`;
      } else if (isControl) {
        score += 18;
        reasonZh = `【${roleTag}】强化位移打乱与战场封区控场覆盖率`;
        reasonEn = `[${roleTag}] strengthens displacement & zone control coverage`;
      }

      // Factor real tradeoffMods risk in Champion/Darkest difficulty
      if (highTier && ((tMods.maxHpPct || 0) <= -7 || (tMods.stressTakenPct || 0) >= 10)) {
        score -= 3;
      }

      ranked.push({
        idx,
        doctrineId: docId,
        styleZh: st.zh || st.name || docId,
        styleEn: st.en || st.zh || docId,
        roleTag,
        loopZh,
        tradeoffZh,
        tradeoffMods: Object.assign({}, tMods),
        score,
        reasonZh,
        reasonEn,
        reasonText: isEn ? reasonEn : reasonZh
      });
    }

    ranked.sort((a, b) => b.score - a.score);
    const best = ranked[0];
    return {
      heroId,
      best,
      ranked,
      summaryZh: `🧭 推荐流派：【${best.styleZh}】(${best.roleTag}) — ${best.reasonZh}`,
      summaryEn: `🧭 Recommended Doctrine: [${best.styleEn}] — ${best.reasonEn}`,
      summaryText: isEn ? `🧭 Recommended Doctrine: [${best.styleEn}] — ${best.reasonEn}` : `🧭 推荐流派：【${best.styleZh}】(${best.roleTag}) — ${best.reasonZh}`
    };
  }

  function evaluateDoctrineEquipmentSynergy(hero, equipList, opts) {
    if (!hero || typeof hero !== 'object') return null;
    const isEn = (opts && typeof opts.forceEn === 'boolean') ? opts.forceEn : (typeof globalThis !== 'undefined' && ((globalThis.G && globalThis.G.lang === 'en') || (globalThis.DDI18n && typeof globalThis.DDI18n.getLang === 'function' && globalThis.DDI18n.getLang() === 'en')));
    const heroId = hero.id || hero.templateId || '';
    const doctrines = getHeroStage1List(heroId);
    const chosenIdx = (hero.evo && Number.isFinite(Number(hero.evo.stage1Choice))) ? Number(hero.evo.stage1Choice) : 0;
    const activeStyle = (doctrines && doctrines[chosenIdx]) || (doctrines && doctrines[0]) || null;
    const docId = (opts && opts.doctrineId) || (activeStyle && (activeStyle.doctrine || activeStyle.id)) || resolveKitDoctrine(hero);

    const WANT_MAP = {
      guardian_riposte: ['prot', 'maxHp', 'dodge', 'dmgPct'],
      thorns_bulwark: ['prot', 'maxHp', 'dodge'],
      medic_sanctuary: ['healPct', 'maxHp', 'spd', 'dodge'],
      tempo_commander: ['spd', 'acc', 'dodge', 'crit'],
      dot_catalyst: ['acc', 'spd', 'dmgPct', 'crit'],
      vamp_drain: ['dmgPct', 'maxHp', 'crit', 'acc'],
      grievous_reaper: ['dmgPct', 'crit', 'acc', 'spd'],
      sniper_pierce: ['crit', 'dmgPct', 'acc', 'spd'],
      vuln_executioner: ['crit', 'dmgPct', 'spd', 'acc'],
      assassin_shadow: ['crit', 'spd', 'dodge', 'dmgPct'],
      cleave_vanguard: ['dmgPct', 'maxHp', 'prot', 'crit'],
      haste_echo: ['spd', 'crit', 'acc', 'dmgPct'],
      aoe_cataclysm: ['dmgPct', 'crit', 'acc', 'spd'],
      blind_mirage: ['dodge', 'spd', 'acc'],
      control_disrupt: ['acc', 'spd', 'prot', 'maxHp']
    };
    const STAT_LABELS_ZH = {
      prot: '护甲', maxHp: '生命', dodge: '闪避', dmgPct: '伤害', crit: '暴击',
      acc: '命中', spd: '速度', healPct: '治疗'
    };
    const desired = (typeof docId === 'string' && Object.prototype.hasOwnProperty.call(WANT_MAP, docId)) ? WANT_MAP[docId] : ['dmgPct', 'crit', 'spd', 'maxHp'];
    const items = Array.isArray(equipList) ? equipList.filter(Boolean) : [];
    const totals = Object.create(null);
    let implicitCount = 0;
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      const st = (it && it.stats && typeof it.stats === 'object') ? it.stats : {};
      const keys = Object.keys(st);
      for (let k = 0; k < keys.length; k++) {
        const key = keys[k];
        const v = Number(st[key]);
        if (Number.isFinite(v) && v > 0) totals[key] = (totals[key] || 0) + v;
      }
      if (it && (it.bossImplicit || it.implicitId || it.rarity === 'mythic')) implicitCount++;
    }

    const matched = [];
    const missing = [];
    for (let i = 0; i < desired.length; i++) {
      const statKey = desired[i];
      if ((totals[statKey] || 0) > 0) matched.push(statKey);
      else missing.push(statKey);
    }

    const matchRatio = desired.length ? (matched.length / desired.length) : 0;
    const score = Math.min(100, Math.round(matchRatio * 75 + Math.min(25, items.length * 5 + implicitCount * 5)));
    const grade = score >= 85 ? 'S' : score >= 68 ? 'A' : score >= 45 ? 'B' : 'C';
    const missZh = missing.slice(0, 2).map(k => (Object.prototype.hasOwnProperty.call(STAT_LABELS_ZH, k) ? STAT_LABELS_ZH[k] : k)).join('/');
    const missEn = missing.slice(0, 2).join('/');
    const styleNameZh = (activeStyle && (activeStyle.zh || activeStyle.name)) || docId;
    const styleNameEn = (activeStyle && (activeStyle.en || activeStyle.zh)) || docId;
    const summaryZh = missing.length
      ? `⚙️ 构筑契合 ${grade}(${score}分) · 流派「${styleNameZh}」建议补足：${missZh}`
      : `⚙️ 构筑契合 ${grade}(${score}分) · 流派「${styleNameZh}」核心词条全覆盖`;
    const summaryEn = missing.length
      ? `⚙️ Build Synergy ${grade} (${score}/100) · [${styleNameEn}] needs: ${missEn}`
      : `⚙️ Build Synergy ${grade} (${score}/100) · [${styleNameEn}] core affixes covered`;

    return {
      heroId,
      doctrineId: docId,
      score,
      grade,
      equippedCount: items.length,
      implicitCount,
      matchedStats: matched,
      missingStats: missing,
      summaryZh,
      summaryEn,
      summaryText: isEn ? summaryEn : summaryZh
    };
  }

  function computePartyDoctrineSynergyMatrix(partyHeroes, opts) {
    const isEn = (opts && typeof opts.forceEn === 'boolean') ? opts.forceEn : (typeof globalThis !== 'undefined' && ((globalThis.G && globalThis.G.lang === 'en') || (globalThis.DDI18n && typeof globalThis.DDI18n.getLang === 'function' && globalThis.DDI18n.getLang() === 'en')));
    const list = Array.isArray(partyHeroes) ? partyHeroes.filter(h => h && typeof h === 'object') : [];
    if (!list.length) {
      return {
        partySize: 0,
        score: 0,
        grade: 'C',
        distinctDoctrines: 0,
        distinctElements: 0,
        hooksZh: [],
        hooksEn: [],
        tipsZh: ['请先编入至少 2 名英雄以评估流派联动'],
        tipsEn: ['Assign at least 2 heroes to evaluate doctrine synergy'],
        summaryZh: '🧬 小队流派联动：未编队',
        summaryEn: '🧬 Squad Doctrine Synergy: Empty Party',
        summaryText: isEn ? '🧬 Squad Doctrine Synergy: Empty Party' : '🧬 小队流派联动：未编队'
      };
    }

    const docSet = Object.create(null);
    const elemSet = Object.create(null);
    let hasSustain = false;
    let hasTankOrGuard = false;
    let hasBurstOrCrit = false;
    let hasReactionPrimer = false;

    for (let i = 0; i < list.length; i++) {
      const h = list[i];
      const doc = String(h.doctrineId || h.stage1Style || h.archetype || h.role || 'balanced').toLowerCase();
      docSet[doc] = (docSet[doc] || 0) + 1;
      if (/heal|sustain|support|holy|calm|spirit/.test(doc)) hasSustain = true;
      if (/guard|tank|riposte|bulwark|bastion|shield/.test(doc)) hasTankOrGuard = true;
      if (/crit|burst|assassin|execute|strike|direct/.test(doc)) hasBurstOrCrit = true;
      if (/elem|react|dot|bleed|blight|pyro|frost|shock|burn|void/.test(doc)) hasReactionPrimer = true;

      const skills = Array.isArray(h.skills) ? h.skills : [];
      for (let s = 0; s < skills.length; s++) {
        const sk = skills[s];
        if (!sk) continue;
        const ek = sk.elem || sk.element;
        if (ek && typeof ek === 'string') { elemSet[ek] = true; hasReactionPrimer = true; }
        if (sk.heal || sk.stressHeal || sk.hot || sk.sot) hasSustain = true;
        if (sk.guard || sk.riposte || sk.taunt) hasTankOrGuard = true;
      }
    }

    const distinctDoctrines = Object.keys(docSet).length;
    const distinctElements = Object.keys(elemSet).length;
    const hooksZh = [];
    const hooksEn = [];
    let score = 35;

    if (distinctElements >= 3) {
      score += 22;
      hooksZh.push('🌟 三重元素反应链路完备（' + distinctElements + ' 种元素）');
      hooksEn.push('🌟 Triple-element reaction chain ready (' + distinctElements + ' elements)');
    } else if (distinctElements === 2) {
      score += 12;
      hooksZh.push('⚡ 双重元素反应就绪');
      hooksEn.push('⚡ Dual-element reaction ready');
    }
    if (hasSustain) { score += 16; hooksZh.push('💚 具备治疗/减压续航'); hooksEn.push('💚 Sustain / stress relief online'); }
    if (hasTankOrGuard) { score += 14; hooksZh.push('🛡️ 具备前排守护/反击承伤'); hooksEn.push('🛡️ Frontline guard/riposte coverage'); }
    if (hasBurstOrCrit) { score += 8; hooksZh.push('⚔️ 具备高爆发收割点'); hooksEn.push('⚔️ High-burst finisher present'); }
    if (distinctDoctrines >= Math.min(3, list.length)) score += 5;

    score = Math.max(0, Math.min(100, score));
    const grade = score >= 85 ? 'S' : score >= 70 ? 'A' : score >= 52 ? 'B' : 'C';

    const tipsZh = [];
    const tipsEn = [];
    if (!hasSustain) { tipsZh.push('建议补入 1 名带治疗或减压技能的辅助位'); tipsEn.push('Add 1 hero with HP/Stress sustain'); }
    if (!hasTankOrGuard) { tipsZh.push('前排缺乏护卫/反击，高层 Boss 压力较大'); tipsEn.push('Frontline lacks Guard/Riposte for Champion+ Bosses'); }
    if (distinctElements < 2) { tipsZh.push('队伍元素种类不足 2 种，难以触发元素反应'); tipsEn.push('Fewer than 2 elements; add a primer/detonator pair'); }

    const summaryZh = `🧬 小队流派联动 ${grade}（${score}分 · ${distinctDoctrines}流派 · ${distinctElements}元素）` + (hooksZh.length ? ` · ${hooksZh[0]}` : '');
    const summaryEn = `🧬 Squad Doctrine Synergy ${grade} (${score}/100 · ${distinctDoctrines} doctrines · ${distinctElements} elems)` + (hooksEn.length ? ` · ${hooksEn[0]}` : '');
    return {
      partySize: list.length,
      score,
      grade,
      distinctDoctrines,
      distinctElements,
      hasSustain,
      hasTankOrGuard,
      hasBurstOrCrit,
      hasReactionPrimer,
      hooksZh,
      hooksEn,
      tipsZh,
      tipsEn,
      summaryZh,
      summaryEn,
      summaryText: isEn ? summaryEn : summaryZh
    };
  }


  function getDoctrineBuildCard(heroId, s1Idx, s2Idx, opts) {
    const isEn = (opts && typeof opts.forceEn === 'boolean') ? opts.forceEn : (typeof globalThis !== 'undefined' && ((globalThis.G && globalThis.G.lang === 'en') || (globalThis.DDI18n && typeof globalThis.DDI18n.getLang === 'function' && globalThis.DDI18n.getLang() === 'en')));
    if (typeof heroId !== 'string' || !heroId || heroId === '__proto__' || heroId === 'constructor') {
      return { ok: false, heroId: '', title: '', coreLoop: '', summaryText: '' };
    }
    const idx1 = Number.isFinite(Number(s1Idx)) ? Math.max(0, Math.min(4, Math.floor(Number(s1Idx)))) : 0;
    const idx2 = (s2Idx != null && Number.isFinite(Number(s2Idx))) ? Math.max(0, Math.min(4, Math.floor(Number(s2Idx)))) : null;
    const spec = getStyleSpec(heroId, idx1, idx2);
    if (!spec) return { ok: false, heroId, title: '', coreLoop: '', summaryText: '' };
    const docId = spec.doctrineId || '';
    const uCard = getUniqueStage1Card(heroId, idx1);
    const title = isEn ? (spec.en || spec.tagEn || EVO_TAG_EN[spec.tag] || docId) : (spec.zh || spec.tag || docId);
    const coreLoop = isEn
      ? (spec.descEn || (spec.branchHook && spec.branchHook.loopShortEn) || 'Hero primitive combat loop')
      : (spec.desc || (uCard && uCard.loopShort) || '英雄专属原语循环');
    const stageTag = idx2 != null ? (isEn ? 'Stage-2 Ultimate' : '二阶终极流派') : (isEn ? 'Stage-1 Primitive' : '一阶专属突变');
    const summaryText = `📘 [${stageTag}] ${title} — ${coreLoop}`;
    return {
      ok: true,
      heroId,
      s1Idx: idx1,
      s2Idx: idx2,
      doctrineId: docId,
      roleTag: uCard ? uCard.roleTag : (spec.branchHook ? spec.branchHook.roleTag : ''),
      loopShort: uCard ? uCard.loopShort : (spec.branchHook ? spec.branchHook.loopShort : ''),
      tradeoffShort: uCard ? uCard.tradeoffShort : (spec.branchHook ? spec.branchHook.tradeoffShort : ''),
      tacticalStatuses: uCard ? uCard.statuses.slice() : [],
      title,
      coreLoop,
      stage: idx2 != null ? 2 : 1,
      summaryText
    };
  }


  // H14-10: Compute exact cast/gold/heirloom/guildLv deficits to unlock the hero's next Stage-1 or Stage-2 evolution
  function computeEvolutionUnlockRoadmap(hero, guildLv, resources, opts) {
    const isEn = (opts && typeof opts.forceEn === 'boolean') ? opts.forceEn : (typeof globalThis !== 'undefined' && ((globalThis.G && globalThis.G.lang === 'en') || (globalThis.DDI18n && typeof globalThis.DDI18n.getLang === 'function' && globalThis.DDI18n.getLang() === 'en')));
    const gLv = Math.max(1, Math.floor(Number(guildLv) || 1));
    const res = (resources && typeof resources === 'object') ? resources : {};
    const gold = Math.max(0, Number(res.gold || 0));
    const heirlooms = Math.max(0, Number(res.heirlooms || 0));
    if (!hero || typeof hero !== 'object') {
      return { ok: false, stage: 0, nextStage: 0, readyNow: false, closestBranch: null, deficits: null, summaryText: '' };
    }
    const stage = (hero.evoStage2Idx != null) ? 2 : ((hero.evoStage1Idx != null) ? 1 : 0);
    if (stage >= 2) {
      return {
        ok: true,
        stage: 2,
        nextStage: 0,
        readyNow: false,
        mastered: true,
        closestBranch: null,
        deficits: { casts: 0, gold: 0, heirlooms: 0, guildLv: 0 },
        summaryText: isEn ? '👑 Stage-2 Ultimate Mastered' : '👑 已达成二阶完全体终极流派'
      };
    }
    const nextStage = stage + 1;
    const costCfg = (nextStage === 1) ? STAGE1_COST : STAGE2_COST;
    const reqUses = (nextStage === 1) ? STAGE1_REQUIRED_USES : STAGE2_REQUIRED_USES;
    const reqGuildLv = Number((costCfg && costCfg.guildLv) || (nextStage === 1 ? 1 : 3));
    const reqGold = Number((costCfg && costCfg.gold) || 0);
    const reqHl = Number((costCfg && costCfg.heirlooms) || 0);

    const usesArr = Array.isArray(hero.skillUses) ? hero.skillUses : [0, 0, 0, 0, 0];
    let bestIdx = 0;
    let bestUses = -1;
    for (let i = 0; i < 5; i++) {
      const u = Math.max(0, Math.floor(Number(usesArr[i] || 0)));
      if (u > bestUses) { bestUses = u; bestIdx = i; }
    }
    const castsNeeded = Math.max(0, reqUses - bestUses);
    const goldNeeded = Math.max(0, reqGold - gold);
    const hlNeeded = Math.max(0, reqHl - heirlooms);
    const guildLvNeeded = Math.max(0, reqGuildLv - gLv);
    const readyNow = (castsNeeded === 0 && goldNeeded === 0 && hlNeeded === 0 && guildLvNeeded === 0);

    const spec = getStyleSpec(
      hero.id || hero.heroId || '',
      nextStage === 1 ? bestIdx : Number(hero.evoStage1Idx || 0),
      nextStage === 2 ? bestIdx : null
    );
    const branchName = spec ? (isEn ? (spec.en || spec.zh || spec.tag) : (spec.zh || spec.tag)) : ('#' + (bestIdx + 1));

    const gaps = [];
    if (guildLvNeeded > 0) gaps.push(isEn ? `Guild Lv.${reqGuildLv}` : `公会Lv.${reqGuildLv}`);
    if (castsNeeded > 0) gaps.push(isEn ? `${castsNeeded} casts` : `差${castsNeeded}次施放`);
    if (goldNeeded > 0) gaps.push(isEn ? `${goldNeeded}G` : `差${goldNeeded}🪙`);
    if (hlNeeded > 0) gaps.push(isEn ? `${hlNeeded} Heirlooms` : `差${hlNeeded}🏺`);

    const summaryText = readyNow
      ? (isEn
          ? `✨ Ready to unlock S${nextStage} [${branchName}]!`
          : `✨ 可立即解锁${nextStage === 1 ? '一阶' : '二阶'}【${branchName}】！`)
      : (isEn
          ? `📈 Next S${nextStage} [${branchName}] (${bestUses}/${reqUses}): need ${gaps.join(', ')}`
          : `📈 距${nextStage === 1 ? '一阶' : '二阶'}【${branchName}】(${bestUses}/${reqUses})：${gaps.join(' · ')}`);

    return {
      ok: true,
      stage,
      nextStage,
      readyNow,
      mastered: false,
      closestBranch: { skillIdx: bestIdx, name: branchName, uses: bestUses, reqUses },
      deficits: { casts: castsNeeded, gold: goldNeeded, heirlooms: hlNeeded, guildLv: guildLvNeeded },
      summaryText
    };
  }

  const api = {
    STAGE1_REQUIRED_USES,
    STAGE2_REQUIRED_USES,
    STAGE1_COST,
    STAGE2_COST,
    KIT_DOCTRINES,
    DOCTRINE_MECHANICS,
    STAGE2_KEYSTONES,
    HERO_STAGE1_STYLES,
    STRUCTURAL_KINDS,
    STAGE2_QUALITATIVE_BRANCHES,
    getHeroStage2List,
    getStage2QualitativeBranch,
    resolveKitDoctrine,
    ensureEvolutionFields,
    getHeroStage1List, resolveHeroStage1Doctrines, DOCTRINE_BADGES,
    getStyleSpec,
    transformHeroSkills,
    previewKitTransformation,
    resolveHeroKit,
    getAvailableEvolutions,
    recommendNextEvolutionTarget,
    recommendBestDoctrineForHero,
    evaluateDoctrineEquipmentSynergy,
    computePartyDoctrineSynergyMatrix,
    HERO_STAGE1_UNIQUE_CARDS, getUniqueStage1Card,
    getDoctrineBuildCard,
    computeEvolutionUnlockRoadmap,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (global) global.DDSkillEvolution = api;
  if (global && global.DDEvents && typeof global.DDEvents.on === 'function') {
    global.DDEvents.on('sanctuary:refresh', function (ev) {
      try {
        var st = (ev && ev.state) || (global && global.DDState) || {};
        var hero = (ev && ev.hero) || (Array.isArray(st.roster) && st.roster[0]) || null;
        if (!hero) return;
        var bestDoc = recommendBestDoctrineForHero(hero, st);
        var syn = evaluateDoctrineEquipmentSynergy(hero, bestDoc && bestDoc.doctrineId);
        var roadmap = computeEvolutionUnlockRoadmap(hero, st);
        if (ev && typeof ev.onResult === 'function') ev.onResult({ bestDoc: bestDoc, syn: syn, roadmap: roadmap });
      } catch (_e) { if (typeof globalThis !== 'undefined' && globalThis.__DD_DEBUG__) console.debug(_e); }
    });
  }
})(typeof window !== 'undefined' ? window : globalThis);

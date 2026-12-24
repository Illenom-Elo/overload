// Auto-generated — 350 Regional Equipment Items (7x50: 20 Boss + 15 Elite + 15 Normal) + 10 Distinct Body-Part Slots (5L+5R) + 21 Sets
(function(global){
  'use strict';
  const DD_EQUIP_SLOTS = [{"id": "hat", "zh": "帽子", "en": "Hat / Helm", "category": "hat", "side": "left", "icon": "../assets/dd_atlases/atlas_slot_icons.webp#dd_tile=5x2:0,1", "hint": "精准·抗压·技能急速", "hintEn": "ACC · Stress Res · Skill Haste"}, {"id": "weapon_l", "zh": "左手武器", "en": "Left Weapon", "category": "weapon", "side": "left", "icon": "../assets/dd_atlases/atlas_slot_icons.webp#dd_tile=5x2:3,1", "hint": "主攻伤害·暴伤·穿甲", "hintEn": "Main DMG · Crit DMG · Armor Pen"}, {"id": "clothes", "zh": "衣服", "en": "Clothes / Armor", "category": "clothes", "side": "left", "icon": "../assets/dd_atlases/atlas_slot_icons.webp#dd_tile=5x2:4,0", "hint": "生命·护甲防御", "hintEn": "Max HP · PROT Defense"}, {"id": "bracer", "zh": "护腕", "en": "Bracer / Cuff", "category": "bracer", "side": "left", "icon": "../assets/dd_atlases/atlas_slot_icons.webp#dd_tile=5x2:3,0", "hint": "暴击·触发率·穿甲", "hintEn": "CRIT · Proc Rate · Armor Pen"}, {"id": "acc_l", "zh": "左饰品", "en": "Left Accessory", "category": "accessory", "side": "left", "icon": "../assets/dd_atlases/atlas_slot_icons.webp#dd_tile=5x2:1,0", "hint": "暴击·暴伤·元素反应", "hintEn": "CRIT · Crit DMG · Reactions"}, {"id": "weapon_r", "zh": "右手武器", "en": "Right Weapon", "category": "weapon", "side": "right", "icon": "../assets/dd_atlases/atlas_slot_icons.webp#dd_tile=5x2:4,1", "hint": "精准·速度·异常效能", "hintEn": "ACC · SPD · Status Potency"}, {"id": "pants", "zh": "裤子", "en": "Pants / Greaves", "category": "pants", "side": "right", "icon": "../assets/dd_atlases/atlas_slot_icons.webp#dd_tile=5x2:1,1", "hint": "生命·闪避护腿", "hintEn": "Max HP · DODGE Greaves"}, {"id": "shoes", "zh": "鞋子", "en": "Shoes / Boots", "category": "shoes", "side": "right", "icon": "../assets/dd_atlases/atlas_slot_icons.webp#dd_tile=5x2:2,1", "hint": "速度·闪避·急速·触发", "hintEn": "SPD · DODGE · Haste · Proc"}, {"id": "acc_r", "zh": "右饰品", "en": "Right Accessory", "category": "accessory", "side": "right", "icon": "../assets/dd_atlases/atlas_slot_icons.webp#dd_tile=5x2:2,0", "hint": "抗压·治疗·异常效能", "hintEn": "Stress Res · Heal · Potency"}, {"id": "acc_c", "zh": "奇物护符", "en": "Charm / Trinket", "category": "accessory", "side": "right", "icon": "../assets/dd_atlases/atlas_slot_icons.webp#dd_tile=5x2:0,0", "hint": "圣徽·奇物·死门抗性", "hintEn": "Relics · Charms · Deathblow Res"}];
  const DD_EQUIP_CATEGORIES = [{"id": "weapon", "zh": "武器(左右手)", "en": "Weapons (L/R)", "slots": ["weapon_l", "weapon_r"], "icon": "../assets/dd_atlases/atlas_slot_icons.webp#dd_tile=5x2:3,1"}, {"id": "hat", "zh": "帽子", "en": "Hat", "slots": ["hat"], "icon": "../assets/dd_atlases/atlas_slot_icons.webp#dd_tile=5x2:0,1"}, {"id": "clothes", "zh": "衣服", "en": "Clothes", "slots": ["clothes"], "icon": "../assets/dd_atlases/atlas_slot_icons.webp#dd_tile=5x2:4,0"}, {"id": "pants", "zh": "裤子", "en": "Pants", "slots": ["pants"], "icon": "../assets/dd_atlases/atlas_slot_icons.webp#dd_tile=5x2:1,1"}, {"id": "shoes", "zh": "鞋子", "en": "Shoes", "slots": ["shoes"], "icon": "../assets/dd_atlases/atlas_slot_icons.webp#dd_tile=5x2:2,1"}, {"id": "bracer", "zh": "护腕", "en": "Bracer", "slots": ["bracer"], "icon": "../assets/dd_atlases/atlas_slot_icons.webp#dd_tile=5x2:3,0"}, {"id": "accessory", "zh": "饰品(3槽)", "en": "Accessories (3)", "slots": ["acc_l", "acc_r", "acc_c"], "icon": "../assets/dd_atlases/atlas_slot_icons.webp#dd_tile=5x2:1,0"}];
  const DD_SLOT_BY_ID = Object.create(null);
  DD_EQUIP_SLOTS.forEach(s => { DD_SLOT_BY_ID[s.id] = s; });
  const DD_SETS = [{"id": "set_nf_ragnarok", "zh": "诸神黄昏战装", "elem": "freeze", "b2": {"dmgPct": 12, "res_stun": 15}, "b4": {"crit": 10, "onHitElem": "freeze"}, "b6": {"dmgPct": 25, "prot": 15, "reactDmgPct": 30}, "desc": "2件:伤害+12%/晕抗+15% · 4件:暴击+10%/攻击附带冻结 · 6件:伤害+25%/护甲+15%/元素反应+30%", "region": "northern_frost", "regionZh": "极北霜林·黑森冰原", "en": "Ragnarok Warplate", "nameEn": "Ragnarok Warplate", "regionEn": "Northern Frost · Blackwood Icefield"}, {"id": "set_nf_blackwood", "zh": "黑森不死秘具", "elem": "bleed", "b2": {"maxHp": 10, "res_bleed": 20}, "b4": {"lifesteal": 0.12, "onHitElem": "bleed"}, "b6": {"deathblowResist": 12, "dmgPct": 20, "stressResist": 20}, "desc": "2件:生命+10/血抗+20% · 4件:吸血12%/攻击附带流血 · 6件:致死抗性+12%/伤害+20%/减压抗性+20%", "region": "northern_frost", "regionZh": "极北霜林·黑森冰原", "en": "Blackwood Undying Regalia", "nameEn": "Blackwood Undying Regalia", "regionEn": "Northern Frost · Blackwood Icefield"}, {"id": "set_nf_rune", "zh": "卢恩寒霜法器", "elem": "sunder", "b2": {"spd": 2, "acc": 8}, "b4": {"dodge": 10, "onHitElem": "sunder"}, "b6": {"spd": 4, "crit": 15, "reactDmgPct": 35, "effectDurBonus": 1}, "desc": "2件:速度+2/命中+8 · 4件:闪避+10/攻击附带破甲 · 6件:速度+4/暴击+15%/元素反应+35%/效果回合+1", "region": "northern_frost", "regionZh": "极北霜林·黑森冰原", "en": "Runic Frost Vestments", "nameEn": "Runic Frost Vestments", "regionEn": "Northern Frost · Blackwood Icefield"}, {"id": "set_cm_balor", "zh": "魔眼灾厄礼装", "elem": "curse", "b2": {"crit": 8, "acc": 10}, "b4": {"dmgPct": 18, "onHitElem": "curse", "effectStackBonus": 1}, "b6": {"crit": 18, "armorPierce": 0.35, "reactDmgPct": 35}, "desc": "2件:暴击+8%/命中+10 · 4件:伤害+18%/攻击附带衰变 · 6件:暴击+18%/穿甲+35%/元素反应+35%/效果层数+1", "region": "celtic_mists", "regionZh": "迷雾荒原·翡翠异界", "en": "Balor's Evil-Eye Raiment", "nameEn": "Balor's Evil-Eye Raiment", "regionEn": "Celtic Mists · Emerald Otherworld"}, {"id": "set_cm_druid", "zh": "德鲁伊翡翠圣装", "elem": "poison", "b2": {"dodge": 8, "res_blight": 20}, "b4": {"spd": 3, "onHitElem": "poison", "effectDurBonus": 1}, "b6": {"dodge": 18, "stressResist": 25, "healPct": 25}, "desc": "2件:闪避+8/毒抗+20% · 4件:速度+3/攻击附带剧毒 · 6件:闪避+18/压力抗性+25%/治疗+25%/效果回合+1", "region": "celtic_mists", "regionZh": "迷雾荒原·翡翠异界", "en": "Emerald Druid Sacred Garb", "nameEn": "Emerald Druid Sacred Garb", "regionEn": "Celtic Mists · Emerald Otherworld"}, {"id": "set_cm_unseelie", "zh": "暗夜妖精刺客装", "elem": "bleed", "b2": {"spd": 3, "dodge": 6}, "b4": {"crit": 12, "onHitElem": "bleed"}, "b6": {"dmgPct": 28, "spd": 4, "dodge": 12}, "desc": "2件:速度+3/闪避+6 · 4件:暴击+12%/攻击附带流血 · 6件:伤害+28%/速度+4/闪避+12", "region": "celtic_mists", "regionZh": "迷雾荒原·翡翠异界", "en": "Unseelie Shadow Assassin Set", "nameEn": "Unseelie Shadow Assassin Set", "regionEn": "Celtic Mists · Emerald Otherworld"}, {"id": "set_mh_olympus", "zh": "奥林匹斯神罚装", "elem": "shock", "b2": {"dmgPct": 14, "prot": 8}, "b4": {"crit": 10, "onHitElem": "shock"}, "b6": {"dmgPct": 26, "riposteBonus": 25, "reactDmgPct": 35}, "desc": "2件:伤害+14%/护甲+8% · 4件:暴击+10%/攻击附带感电 · 6件:伤害+26%/反击+25%/元素反应+35%", "region": "mediterranean_hades", "regionZh": "冥河神殿·地中海废土", "en": "Olympian Wrath Panoply", "nameEn": "Olympian Wrath Panoply", "regionEn": "Styx Sanctum · Mediterranean Wastes"}, {"id": "set_mh_duat", "zh": "杜阿特法老圣装", "elem": "burn", "b2": {"maxHp": 12, "res_bleed": 25}, "b4": {"prot": 14, "onHitElem": "burn"}, "b6": {"prot": 22, "deathblowResist": 15, "stressResist": 25}, "desc": "2件:生命+12/血抗+25% · 4件:护甲+14%/攻击附带灼烧 · 6件:护甲+22%/致死抗性+15%/压力抗性+25%", "region": "mediterranean_hades", "regionZh": "冥河神殿·地中海废土", "en": "Duat Pharaoh Sacred Plate", "nameEn": "Duat Pharaoh Sacred Plate", "regionEn": "Styx Sanctum · Mediterranean Wastes"}, {"id": "set_mh_styx", "zh": "冥河审判官套", "elem": "sunder", "b2": {"acc": 10, "crit": 6}, "b4": {"bonusVsMarked": 35, "onHitElem": "sunder"}, "b6": {"dmgPct": 30, "crit": 16, "goldBonus": 30}, "desc": "2件:命中+10/暴击+6% · 4件:标记增伤+35%/攻击附带破甲 · 6件:伤害+30%/暴击+16%/金币+30%", "region": "mediterranean_hades", "regionZh": "冥河神殿·地中海废土", "en": "Stygian Inquisitor Set", "nameEn": "Stygian Inquisitor Set", "regionEn": "Styx Sanctum · Mediterranean Wastes"}, {"id": "set_ac_babylon", "zh": "巴比伦天命套", "elem": "void", "b2": {"acc": 12, "res_debuff": 20}, "b4": {"dmgPct": 16, "onHitElem": "void"}, "b6": {"dmgPct": 28, "reactDmgPct": 45, "spd": 3, "effectStackBonus": 1}, "desc": "2件:命中+12/减益抗+20% · 4件:伤害+16%/攻击附带虚空 · 6件:伤害+28%/元素反应+45%/速度+3/效果层数+1", "region": "ancient_cradle", "regionZh": "两河圣域·须弥魔狱", "en": "Babylonian Tablet of Destiny", "nameEn": "Babylonian Tablet of Destiny", "regionEn": "Ancient Cradle · Meru Demonhold"}, {"id": "set_ac_asura", "zh": "阿修罗业火战装", "elem": "burn", "b2": {"dmgPct": 15, "res_burn": 25}, "b4": {"crit": 12, "onHitElem": "burn"}, "b6": {"dmgPct": 32, "crit": 14, "lifesteal": 0.15}, "desc": "2件:伤害+15%/火抗+25% · 4件:暴击+12%/攻击附带灼烧 · 6件:伤害+32%/暴击+14%/吸血15%", "region": "ancient_cradle", "regionZh": "两河圣域·须弥魔狱", "en": "Asura Karmic Flame Armor", "nameEn": "Asura Karmic Flame Armor", "regionEn": "Ancient Cradle · Meru Demonhold"}, {"id": "set_ac_naga", "zh": "那伽毒莲秘宝套", "elem": "poison", "b2": {"dodge": 10, "res_blight": 25}, "b4": {"spd": 3, "onHitElem": "poison"}, "b6": {"dodge": 16, "reactDmgPct": 40, "goldBonus": 35, "effectStackBonus": 1}, "desc": "2件:闪避+10/毒抗+25% · 4件:速度+3/攻击附带剧毒 · 6件:闪避+16/元素反应+40%/金币+35%/效果层数+1", "region": "ancient_cradle", "regionZh": "两河圣域·须弥魔狱", "en": "Naga Venom-Lotus Relics", "nameEn": "Naga Venom-Lotus Relics", "regionEn": "Ancient Cradle · Meru Demonhold"}, {"id": "set_yh_orochi", "zh": "八岐妖刀剑豪装", "elem": "bleed", "b2": {"spd": 3, "crit": 8}, "b4": {"dmgPct": 18, "onHitElem": "bleed"}, "b6": {"crit": 22, "spd": 5, "armorPierce": 0.35}, "desc": "2件:速度+3/暴击+8% · 4件:伤害+18%/攻击附带流血 · 6件:暴击+22%/速度+5/穿甲+35%", "region": "yomi_hyakki", "regionZh": "逢魔东瀛·黄泉百鬼", "en": "Orochi Demon-Blade Battlegear", "nameEn": "Orochi Demon-Blade Battlegear", "regionEn": "Yomi Hyakki · Night Parade"}, {"id": "set_yh_kitsune", "zh": "玉藻九尾幻术装", "elem": "curse", "b2": {"dodge": 12, "stressResist": 15}, "b4": {"spd": 3, "onHitElem": "curse"}, "b6": {"dodge": 22, "stressResist": 30, "reactDmgPct": 40, "effectDurBonus": 1}, "desc": "2件:闪避+12/压力抗+15% · 4件:速度+3/攻击附带衰变 · 6件:闪避+22/压力抗+30%/元素反应+40%/效果回合+1", "region": "yomi_hyakki", "regionZh": "逢魔东瀛·黄泉百鬼", "en": "Tamamo Nine-Tail Illusion Garb", "nameEn": "Tamamo Nine-Tail Illusion Garb", "regionEn": "Yomi Hyakki · Night Parade"}, {"id": "set_yh_raijin", "zh": "雷神风神天鼓套", "elem": "shock", "b2": {"acc": 10, "spd": 2}, "b4": {"dmgPct": 16, "onHitElem": "shock"}, "b6": {"dmgPct": 28, "spd": 4, "reactDmgPct": 40}, "desc": "2件:命中+10/速度+2 · 4件:伤害+16%/攻击附带感电 · 6件:伤害+28%/速度+4/元素反应+40%", "region": "yomi_hyakki", "regionZh": "逢魔东瀛·黄泉百鬼", "en": "Raijin & Fujin Sky-Drum Set", "nameEn": "Raijin & Fujin Sky-Drum Set", "regionEn": "Yomi Hyakki · Night Parade"}, {"id": "set_me_bloodsun", "zh": "血阳献祭战装", "elem": "bleed", "b2": {"dmgPct": 14, "lifesteal": 0.08}, "b4": {"crit": 12, "onHitElem": "bleed"}, "b6": {"dmgPct": 34, "lifesteal": 0.22, "crit": 15}, "desc": "2件:伤害+14%/吸血8% · 4件:暴击+12%/攻击附带流血 · 6件:伤害+34%/吸血22%/暴击+15%", "region": "mesoamerica_eclipse", "regionZh": "日蚀神庙·米克特兰死界", "en": "Blood-Sun Sacrifice Warplate", "nameEn": "Blood-Sun Sacrifice Warplate", "regionEn": "Eclipse Temple · Mictlan Underworld"}, {"id": "set_me_mirror", "zh": "烟雾镜暗影套", "elem": "void", "b2": {"dodge": 10, "lowLightDmg": 15}, "b4": {"crit": 12, "onHitElem": "void"}, "b6": {"lowLightDmg": 45, "dodge": 20, "goldBonus": 40}, "desc": "2件:闪避+10/低亮伤+15% · 4件:暴击+12%/攻击附带虚空 · 6件:低亮伤+45%/闪避+20/金币+40%", "region": "mesoamerica_eclipse", "regionZh": "日蚀神庙·米克特兰死界", "en": "Smoking Mirror Shadow Set", "nameEn": "Smoking Mirror Shadow Set", "regionEn": "Eclipse Temple · Mictlan Underworld"}, {"id": "set_me_jade", "zh": "羽蛇翡翠祭司装", "elem": "poison", "b2": {"maxHp": 12, "res_blight": 20}, "b4": {"healPct": 20, "onHitElem": "poison", "effectDurBonus": 1}, "b6": {"maxHp": 22, "stressResist": 28, "reactDmgPct": 40}, "desc": "2件:生命+12/毒抗+20% · 4件:治疗+20%/攻击附带剧毒 · 6件:生命+22/压力抗+28%/元素反应+40%/效果回合+1", "region": "mesoamerica_eclipse", "regionZh": "日蚀神庙·米克特兰死界", "en": "Plumed Serpent Jade Vestments", "nameEn": "Plumed Serpent Jade Vestments", "regionEn": "Eclipse Temple · Mictlan Underworld"}, {"id": "set_ra_cthulhu", "zh": "旧日支配者圣遗物", "elem": "void", "b2": {"dmgPct": 18, "stressResist": 18}, "b4": {"crit": 14, "onHitElem": "void"}, "b6": {"dmgPct": 38, "reactDmgPct": 55, "stressResist": 35}, "desc": "2件:伤害+18%/压力抗+18% · 4件:暴击+14%/攻击附带虚空 · 6件:伤害+38%/元素反应+55%/压力抗+35%", "region": "rlyeh_abyss", "regionZh": "拉莱耶深渊·极暗禁区", "en": "Great Old One Relics", "nameEn": "Great Old One Relics", "regionEn": "R'lyeh Abyss · Pitch-Dark Trench"}, {"id": "set_ra_hastur", "zh": "黄衣卡尔克萨装", "elem": "curse", "b2": {"spd": 4, "dodge": 10}, "b4": {"acc": 14, "onHitElem": "curse"}, "b6": {"spd": 6, "crit": 22, "armorPierce": 0.35}, "desc": "2件:速度+4/闪避+10 · 4件:命中+14/攻击附带衰变 · 6件:速度+6/暴击+22%/穿甲+35%", "region": "rlyeh_abyss", "regionZh": "拉莱耶深渊·极暗禁区", "en": "King in Yellow Carcosa Garb", "nameEn": "King in Yellow Carcosa Garb", "regionEn": "R'lyeh Abyss · Pitch-Dark Trench"}, {"id": "set_ra_yog", "zh": "万物归一时空套", "elem": "shock", "b2": {"maxHp": 14, "prot": 10}, "b4": {"healPct": 25, "onHitElem": "shock"}, "b6": {"deathblowResist": 18, "prot": 22, "reactDmgPct": 50, "effectDurBonus": 1}, "desc": "2件:生命+14/护甲+10% · 4件:治疗+25%/攻击附带感电 · 6件:致死抗性+18%/护甲+22%/元素反应+50%/效果回合+1", "region": "rlyeh_abyss", "regionZh": "拉莱耶深渊·极暗禁区", "en": "Yog-Sothoth Spacetime Set", "nameEn": "Yog-Sothoth Spacetime Set", "regionEn": "R'lyeh Abyss · Pitch-Dark Trench"}];
  const DD_SET_BY_ID = Object.create(null);
  DD_SETS.forEach(s => { DD_SET_BY_ID[s.id] = s; });
  const DD_EQUIPMENT = [{"id": "northern_frost_eq_01", "name": "吞世魔狼·战刃", "region": "northern_frost", "regionZh": "极北霜林·黑森冰原", "slot": "weapon_l", "slotZh": "左手武器", "dropSource": "boss", "bossId": "nor_b01", "bossZh": "吞世魔狼芬里尔", "rarity": "mythic", "rarityZh": "神话", "elem": "freeze", "icon": "../assets/dd_atlases/atlas_eq_northern_frost.webp#dd_tile=10x5:0,0", "stats": {"dmgPct": 33, "armorPen": 28, "critDmg": 31, "spd": -2}, "category": "weapon", "subTypeZh": "战刃", "en_name": "Fenrir Chain-Frenzy", "regionEn": "Northern Frost · Blackwood Glacier"}, {"id": "northern_frost_eq_02", "name": "尘世巨蟒·短刃", "region": "northern_frost", "regionZh": "极北霜林·黑森冰原", "slot": "weapon_r", "slotZh": "右手武器", "dropSource": "boss", "bossId": "nor_b02", "bossZh": "尘世巨蟒耶梦加得", "rarity": "mythic", "rarityZh": "神话", "elem": "freeze", "icon": "../assets/dd_atlases/atlas_eq_northern_frost.webp#dd_tile=10x5:1,0", "stats": {"statusPotency": 33, "crit": 17, "acc": 15, "dodge": -7}, "category": "weapon", "subTypeZh": "短刃", "en_name": "Frost Valkyrie's Chalice", "regionEn": "Northern Frost · Blackwood Glacier"}, {"id": "northern_frost_eq_03", "name": "冥界女王·帽冠", "region": "northern_frost", "regionZh": "极北霜林·黑森冰原", "slot": "hat", "slotZh": "帽子", "dropSource": "boss", "bossId": "nor_b03", "bossZh": "冥界女王海拉", "rarity": "mythic", "rarityZh": "神话", "elem": "freeze", "icon": "../assets/dd_atlases/atlas_eq_northern_frost.webp#dd_tile=10x5:2,0", "stats": {"maxHp": 24, "prot": 19, "res_bleed": 31, "spd": -2}, "category": "hat", "subTypeZh": "帽冠", "en_name": "Hela's Frost Reaping", "regionEn": "Northern Frost · Blackwood Glacier"}, {"id": "northern_frost_eq_04", "name": "火焰巨人·战袍", "region": "northern_frost", "regionZh": "极北霜林·黑森冰原", "slot": "clothes", "slotZh": "衣服", "dropSource": "boss", "bossId": "nor_b04", "bossZh": "火焰巨人王苏尔特尔", "rarity": "mythic", "rarityZh": "神话", "elem": "burn", "icon": "../assets/dd_atlases/atlas_eq_northern_frost.webp#dd_tile=10x5:3,0", "stats": {"dmgPct": 22, "executeBonus": 32, "acc": 10, "stressTakenPct": 21}, "category": "clothes", "subTypeZh": "战袍", "en_name": "Surtur Cinder-Mail Burst", "regionEn": "Northern Frost · Blackwood Glacier"}, {"id": "northern_frost_eq_05", "name": "绝望黑龙·战裤", "region": "northern_frost", "regionZh": "极北霜林·黑森冰原", "slot": "pants", "slotZh": "裤子", "dropSource": "boss", "bossId": "nor_b05", "bossZh": "绝望黑龙尼德霍格", "rarity": "mythic", "rarityZh": "神话", "elem": "freeze", "icon": "../assets/dd_atlases/atlas_eq_northern_frost.webp#dd_tile=10x5:4,0", "stats": {"prot": 23, "maxHp": 22, "res_stun": 34, "dodge": -8}, "category": "pants", "subTypeZh": "战裤", "en_name": "Hel's Frost Casket", "regionEn": "Northern Frost · Blackwood Glacier"}, {"id": "northern_frost_eq_06", "name": "始祖霜巨·战靴", "region": "northern_frost", "regionZh": "极北霜林·黑森冰原", "slot": "shoes", "slotZh": "鞋子", "dropSource": "boss", "bossId": "nor_b06", "bossZh": "始祖霜巨尤弥尔", "rarity": "mythic", "rarityZh": "神话", "elem": "freeze", "icon": "../assets/dd_atlases/atlas_eq_northern_frost.webp#dd_tile=10x5:5,0", "stats": {"dodge": 14, "spd": 4, "res_move": 43, "maxHp": -8}, "category": "shoes", "subTypeZh": "战靴", "en_name": "Ymir Glacial Stride", "regionEn": "Northern Frost · Blackwood Glacier"}, {"id": "northern_frost_eq_07", "name": "堕落众神·护腕", "region": "northern_frost", "regionZh": "极北霜林·黑森冰原", "slot": "bracer", "slotZh": "护腕", "dropSource": "boss", "bossId": "nor_b07", "bossZh": "堕落众神之父奥丁", "rarity": "mythic", "rarityZh": "神话", "elem": "freeze", "icon": "../assets/dd_atlases/atlas_eq_northern_frost.webp#dd_tile=10x5:6,0", "stats": {"riposteBonus": 34, "prot": 18, "acc": 13, "spd": -1}, "category": "bracer", "subTypeZh": "护腕", "en_name": "Odin's One-Eye Insight", "regionEn": "Northern Frost · Blackwood Glacier"}, {"id": "northern_frost_eq_08", "name": "堕落雷神·戒指", "region": "northern_frost", "regionZh": "极北霜林·黑森冰原", "slot": "acc_l", "slotZh": "左饰品", "dropSource": "boss", "bossId": "nor_b08", "bossZh": "堕落雷神托尔", "rarity": "mythic", "rarityZh": "神话", "elem": "shock", "icon": "../assets/dd_atlases/atlas_eq_northern_frost.webp#dd_tile=10x5:7,0", "stats": {"crit": 19, "critDmg": 38, "lowLightCrit": 15, "stressResist": -14}, "category": "accessory", "subTypeZh": "戒指", "en_name": "Fallen Thor Chain-Hammer", "regionEn": "Northern Frost · Blackwood Glacier"}, {"id": "northern_frost_eq_09", "name": "诡计邪神·护符", "region": "northern_frost", "regionZh": "极北霜林·黑森冰原", "slot": "acc_r", "slotZh": "右饰品", "dropSource": "boss", "bossId": "nor_b09", "bossZh": "诡计邪神洛基", "rarity": "mythic", "rarityZh": "神话", "elem": "freeze", "icon": "../assets/dd_atlases/atlas_eq_northern_frost.webp#dd_tile=10x5:8,0", "stats": {"reactDmgPct": 33, "statusPotency": 29, "procRate": 20, "prot": -6}, "category": "accessory", "subTypeZh": "护符", "en_name": "Loki's Trickster Shift", "regionEn": "Northern Frost · Blackwood Glacier"}, {"id": "northern_frost_eq_10", "name": "贪婪金龙·长剑", "region": "northern_frost", "regionZh": "极北霜林·黑森冰原", "slot": "weapon_l", "slotZh": "左手武器", "dropSource": "boss", "bossId": "nor_b10", "bossZh": "贪婪金龙法夫纳", "rarity": "mythic", "rarityZh": "神话", "elem": "bleed", "icon": "../assets/dd_atlases/atlas_eq_northern_frost.webp#dd_tile=10x5:9,0", "stats": {"deathblowResist": 24, "virtueBonus": 21, "maxHp": 19, "dmgPct": -6}, "category": "weapon", "subTypeZh": "长剑", "en_name": "Permafrost Reaper Talisman", "regionEn": "Northern Frost · Blackwood Glacier"}, {"id": "northern_frost_eq_11", "name": "失落芭芭雅嘎铁臼·副手盾", "region": "northern_frost", "regionZh": "极北霜林·黑森冰原", "slot": "weapon_r", "slotZh": "右手武器", "dropSource": "boss", "bossId": "sla_b01", "bossZh": "黑神切尔诺伯格", "rarity": "legendary", "rarityZh": "传说", "elem": "bleed", "icon": "../assets/dd_atlases/atlas_eq_northern_frost.webp#dd_tile=10x5:0,1", "stats": {"dmgPct": 24, "crit": 10, "bonusVsMarked": 16, "dodge": -6}, "category": "weapon", "subTypeZh": "副手盾", "en_name": "Baba Yaga's Iron Mortar", "regionEn": "Northern Frost · Blackwood Glacier"}, {"id": "northern_frost_eq_12", "name": "失落黑神暗球·法师帽", "region": "northern_frost", "regionZh": "极北霜林·黑森冰原", "slot": "hat", "slotZh": "帽子", "dropSource": "boss", "bossId": "sla_b02", "bossZh": "不死者科什切伊", "rarity": "legendary", "rarityZh": "传说", "elem": "bleed", "icon": "../assets/dd_atlases/atlas_eq_northern_frost.webp#dd_tile=10x5:1,1", "stats": {"statusPotency": 24, "reactDmgPct": 20, "acc": 8, "stressTakenPct": 10}, "category": "hat", "subTypeZh": "法师帽", "en_name": "Chernobog Light-Eater Orb", "regionEn": "Northern Frost · Blackwood Glacier"}, {"id": "northern_frost_eq_13", "name": "失落莫拉娜冬镰·胸甲", "region": "northern_frost", "regionZh": "极北霜林·黑森冰原", "slot": "clothes", "slotZh": "衣服", "dropSource": "boss", "bossId": "sla_b03", "bossZh": "铁齿飞臼女巫芭芭雅嘎", "rarity": "legendary", "rarityZh": "传说", "elem": "bleed", "icon": "../assets/dd_atlases/atlas_eq_northern_frost.webp#dd_tile=10x5:2,1", "stats": {"maxHp": 16, "res_bleed": 22, "res_stun": 20, "spd": -2}, "category": "clothes", "subTypeZh": "胸甲", "en_name": "Morana's Winter Scythe", "regionEn": "Northern Frost · Blackwood Glacier"}, {"id": "northern_frost_eq_14", "name": "失落佩伦雷斧·护腿", "region": "northern_frost", "regionZh": "极北霜林·黑森冰原", "slot": "pants", "slotZh": "裤子", "dropSource": "boss", "bossId": "sla_b04", "bossZh": "堕落雷神佩伦", "rarity": "legendary", "rarityZh": "传说", "elem": "shock", "icon": "../assets/dd_atlases/atlas_eq_northern_frost.webp#dd_tile=10x5:3,1", "stats": {"prot": 15, "riposteBonus": 20, "res_move": 22, "dodge": -6}, "category": "pants", "subTypeZh": "护腿", "en_name": "Perun's Thunder Cleave", "regionEn": "Northern Frost · Blackwood Glacier"}, {"id": "northern_frost_eq_15", "name": "失落斯瓦罗格锻锤·疾风靴", "region": "northern_frost", "regionZh": "极北霜林·黑森冰原", "slot": "shoes", "slotZh": "鞋子", "dropSource": "boss", "bossId": "sla_b05", "bossZh": "冥界黑蛇兽神维列斯", "rarity": "legendary", "rarityZh": "传说", "elem": "bleed", "icon": "../assets/dd_atlases/atlas_eq_northern_frost.webp#dd_tile=10x5:4,1", "stats": {"healPct": 22, "maxHp": 14, "stressResist": 14}, "category": "shoes", "subTypeZh": "疾风靴", "en_name": "Tundra Hearth Lantern", "regionEn": "Northern Frost · Blackwood Glacier"}, {"id": "northern_frost_eq_16", "name": "失落冰霜渡鸦徽·符文臂甲", "region": "northern_frost", "regionZh": "极北霜林·黑森冰原", "slot": "bracer", "slotZh": "护腕", "dropSource": "boss", "bossId": "sla_b06", "bossZh": "三首山岳火龙兹梅伊戈雷尼奇", "rarity": "legendary", "rarityZh": "传说", "elem": "bleed", "icon": "../assets/dd_atlases/atlas_eq_northern_frost.webp#dd_tile=10x5:5,1", "stats": {"spd": 4, "dodge": 11, "skillHaste": 14, "maxHp": -6}, "category": "bracer", "subTypeZh": "符文臂甲", "en_name": "Frost Raven Eye-Peck", "regionEn": "Northern Frost · Blackwood Glacier"}, {"id": "northern_frost_eq_17", "name": "失落极北狼皮披风·耳环", "region": "northern_frost", "regionZh": "极北霜林·黑森冰原", "slot": "acc_c", "slotZh": "奇物护符", "dropSource": "boss", "bossId": "sla_b07", "bossZh": "铁睑死视地底魔王维伊", "rarity": "legendary", "rarityZh": "传说", "elem": "bleed", "icon": "../assets/dd_atlases/atlas_eq_northern_frost.webp#dd_tile=10x5:6,1", "stats": {"armorPen": 20, "dmgPct": 20, "procRate": 12, "acc": -4}, "category": "accessory", "subTypeZh": "耳环", "en_name": "Arctic Wolfpelt Coat", "regionEn": "Northern Frost · Blackwood Glacier"}, {"id": "northern_frost_eq_18", "name": "失落琥珀护符·吊坠", "region": "northern_frost", "regionZh": "极北霜林·黑森冰原", "slot": "acc_r", "slotZh": "右饰品", "dropSource": "boss", "bossId": "sla_b08", "bossZh": "寒冬死神女王莫拉娜", "rarity": "legendary", "rarityZh": "传说", "elem": "bleed", "icon": "../assets/dd_atlases/atlas_eq_northern_frost.webp#dd_tile=10x5:7,1", "stats": {"critDmg": 28, "executeBonus": 20, "crit": 8, "prot": -5}, "category": "accessory", "subTypeZh": "吊坠", "en_name": "Amber Hearth Talisman", "regionEn": "Northern Frost · Blackwood Glacier"}, {"id": "northern_frost_eq_19", "name": "失落冻土骨哨·法杖", "region": "northern_frost", "regionZh": "极北霜林·黑森冰原", "slot": "weapon_l", "slotZh": "左手武器", "dropSource": "boss", "bossId": "sla_b09", "bossZh": "三首战神特里格拉夫", "rarity": "legendary", "rarityZh": "传说", "elem": "sunder", "icon": "../assets/dd_atlases/atlas_eq_northern_frost.webp#dd_tile=10x5:8,1", "stats": {"lowLightDmg": 24, "statusPotency": 20, "spd": 3, "stressResist": -12}, "category": "weapon", "subTypeZh": "法杖", "en_name": "Tundra Bone-Whistle Rally", "regionEn": "Northern Frost · Blackwood Glacier"}, {"id": "northern_frost_eq_20", "name": "失落永冬提灯·魔导书", "region": "northern_frost", "regionZh": "极北霜林·黑森冰原", "slot": "weapon_r", "slotZh": "右手武器", "dropSource": "boss", "bossId": "sla_b10", "bossZh": "天火锻造神斯瓦罗格", "rarity": "legendary", "rarityZh": "传说", "elem": "sunder", "icon": "../assets/dd_atlases/atlas_eq_northern_frost.webp#dd_tile=10x5:9,1", "stats": {"deathblowResist": 14, "prot": 12, "healPct": 16}, "category": "weapon", "subTypeZh": "魔导书", "en_name": "Permafrost Lantern", "regionEn": "Northern Frost · Blackwood Glacier"}, {"id": "northern_frost_eq_21", "name": "染血苏尔特尔炎剑·头盔", "region": "northern_frost", "regionZh": "极北霜林·黑森冰原", "slot": "hat", "slotZh": "帽子", "dropSource": "elite", "bossId": null, "bossZh": null, "rarity": "epic", "rarityZh": "史诗", "elem": "burn", "icon": "../assets/dd_atlases/atlas_eq_northern_frost.webp#dd_tile=10x5:0,2", "stats": {"acc": 13, "stressResist": 12}, "category": "hat", "subTypeZh": "头盔", "en_name": "Permafrost Helm", "regionEn": "Northern Frost · Blackwood Glacier"}, {"id": "northern_frost_eq_22", "name": "染血尼德霍格毒爪·礼服", "region": "northern_frost", "regionZh": "极北霜林·黑森冰原", "slot": "clothes", "slotZh": "衣服", "dropSource": "elite", "bossId": null, "bossZh": null, "rarity": "epic", "rarityZh": "史诗", "elem": "sunder", "icon": "../assets/dd_atlases/atlas_eq_northern_frost.webp#dd_tile=10x5:1,2", "stats": {"maxHp": 16, "prot": 8}, "category": "clothes", "subTypeZh": "礼服", "en_name": "Glacier Mail", "regionEn": "Northern Frost · Blackwood Glacier"}, {"id": "northern_frost_eq_23", "name": "禁断奥丁独眼枪·长裙裤", "region": "northern_frost", "regionZh": "极北霜林·黑森冰原", "slot": "pants", "slotZh": "裤子", "dropSource": "elite", "bossId": null, "bossZh": null, "rarity": "epic", "rarityZh": "史诗", "elem": "sunder", "icon": "../assets/dd_atlases/atlas_eq_northern_frost.webp#dd_tile=10x5:2,2", "stats": {"maxHp": 12, "dodge": 8}, "category": "pants", "subTypeZh": "长裙裤", "en_name": "Frostwolf Greaves", "regionEn": "Northern Frost · Blackwood Glacier"}, {"id": "northern_frost_eq_24", "name": "染血雷神裂锤·轻履", "region": "northern_frost", "regionZh": "极北霜林·黑森冰原", "slot": "shoes", "slotZh": "鞋子", "dropSource": "elite", "bossId": null, "bossZh": null, "rarity": "epic", "rarityZh": "史诗", "elem": "shock", "icon": "../assets/dd_atlases/atlas_eq_northern_frost.webp#dd_tile=10x5:3,2", "stats": {"spd": 3, "dodge": 9}, "category": "shoes", "subTypeZh": "轻履", "en_name": "Boreal Sabatons", "regionEn": "Northern Frost · Blackwood Glacier"}, {"id": "northern_frost_eq_25", "name": "淬炼科什切伊针卵·手环", "region": "northern_frost", "regionZh": "极北霜林·黑森冰原", "slot": "bracer", "slotZh": "护腕", "dropSource": "elite", "bossId": null, "bossZh": null, "rarity": "epic", "rarityZh": "史诗", "elem": "sunder", "icon": "../assets/dd_atlases/atlas_eq_northern_frost.webp#dd_tile=10x5:4,2", "stats": {"crit": 7, "reactDmgPct": 16}, "category": "bracer", "subTypeZh": "手环", "en_name": "Valkyrie Gauntlets", "regionEn": "Northern Frost · Blackwood Glacier"}, {"id": "northern_frost_eq_26", "name": "古神芭芭雅嘎铁臼·指环", "region": "northern_frost", "regionZh": "极北霜林·黑森冰原", "slot": "acc_l", "slotZh": "左饰品", "dropSource": "elite", "bossId": null, "bossZh": null, "rarity": "epic", "rarityZh": "史诗", "elem": "sunder", "icon": "../assets/dd_atlases/atlas_eq_northern_frost.webp#dd_tile=10x5:5,2", "stats": {"reactDmgPct": 15, "crit": 5, "goldBonus": 10}, "category": "accessory", "subTypeZh": "指环", "en_name": "Jotun Ring", "regionEn": "Northern Frost · Blackwood Glacier"}, {"id": "northern_frost_eq_27", "name": "染血黑神暗球·挂饰", "region": "northern_frost", "regionZh": "极北霜林·黑森冰原", "slot": "acc_c", "slotZh": "奇物护符", "dropSource": "elite", "bossId": null, "bossZh": null, "rarity": "epic", "rarityZh": "史诗", "elem": "sunder", "icon": "../assets/dd_atlases/atlas_eq_northern_frost.webp#dd_tile=10x5:6,2", "stats": {"stressResist": 14, "reactDmgPct": 13, "healPct": 10, "deathblowResist": 4}, "category": "accessory", "subTypeZh": "挂饰", "en_name": "Runefrost Lantern", "regionEn": "Northern Frost · Blackwood Glacier"}, {"id": "northern_frost_eq_28", "name": "禁断莫拉娜冬镰·秘典", "region": "northern_frost", "regionZh": "极北霜林·黑森冰原", "slot": "weapon_l", "slotZh": "左手武器", "dropSource": "elite", "bossId": null, "bossZh": null, "rarity": "epic", "rarityZh": "史诗", "elem": "freeze", "icon": "../assets/dd_atlases/atlas_eq_northern_frost.webp#dd_tile=10x5:7,2", "stats": {"dmgPct": 19, "acc": 6}, "category": "weapon", "subTypeZh": "秘典", "en_name": "Winterbane Cleaver", "regionEn": "Northern Frost · Blackwood Glacier"}, {"id": "northern_frost_eq_29", "name": "禁断佩伦雷斧·灵匕", "region": "northern_frost", "regionZh": "极北霜林·黑森冰原", "slot": "weapon_r", "slotZh": "右手武器", "dropSource": "elite", "bossId": null, "bossZh": null, "rarity": "epic", "rarityZh": "史诗", "elem": "shock", "icon": "../assets/dd_atlases/atlas_eq_northern_frost.webp#dd_tile=10x5:8,2", "stats": {"dmgPct": 13, "acc": 12}, "category": "weapon", "subTypeZh": "灵匕", "en_name": "Icebound Scepter", "regionEn": "Northern Frost · Blackwood Glacier"}, {"id": "northern_frost_eq_30", "name": "古神斯瓦罗格锻锤·礼帽", "region": "northern_frost", "regionZh": "极北霜林·黑森冰原", "slot": "hat", "slotZh": "帽子", "dropSource": "elite", "bossId": null, "bossZh": null, "rarity": "epic", "rarityZh": "史诗", "elem": "freeze", "icon": "../assets/dd_atlases/atlas_eq_northern_frost.webp#dd_tile=10x5:9,2", "stats": {"acc": 13, "stressResist": 12}, "category": "hat", "subTypeZh": "礼帽", "en_name": "Helheim Mask", "regionEn": "Northern Frost · Blackwood Glacier"}, {"id": "northern_frost_eq_31", "name": "秘纹冰霜渡鸦徽·风衣", "region": "northern_frost", "regionZh": "极北霜林·黑森冰原", "slot": "clothes", "slotZh": "衣服", "dropSource": "elite", "bossId": null, "bossZh": null, "rarity": "epic", "rarityZh": "史诗", "elem": "freeze", "icon": "../assets/dd_atlases/atlas_eq_northern_frost.webp#dd_tile=10x5:0,3", "stats": {"maxHp": 16, "prot": 8}, "category": "clothes", "subTypeZh": "风衣", "en_name": "Rimeforged Mantle", "regionEn": "Northern Frost · Blackwood Glacier"}, {"id": "northern_frost_eq_32", "name": "古神极北狼皮披风·胫甲", "region": "northern_frost", "regionZh": "极北霜林·黑森冰原", "slot": "pants", "slotZh": "裤子", "dropSource": "elite", "bossId": null, "bossZh": null, "rarity": "epic", "rarityZh": "史诗", "elem": "freeze", "icon": "../assets/dd_atlases/atlas_eq_northern_frost.webp#dd_tile=10x5:1,3", "stats": {"maxHp": 12, "dodge": 8}, "category": "pants", "subTypeZh": "胫甲", "en_name": "Fenrir Tassets", "regionEn": "Northern Frost · Blackwood Glacier"}, {"id": "northern_frost_eq_33", "name": "禁断琥珀护符·长靴", "region": "northern_frost", "regionZh": "极北霜林·黑森冰原", "slot": "shoes", "slotZh": "鞋子", "dropSource": "elite", "bossId": null, "bossZh": null, "rarity": "epic", "rarityZh": "史诗", "elem": "freeze", "icon": "../assets/dd_atlases/atlas_eq_northern_frost.webp#dd_tile=10x5:2,3", "stats": {"spd": 3, "dodge": 9}, "category": "shoes", "subTypeZh": "长靴", "en_name": "Skadi Striders", "regionEn": "Northern Frost · Blackwood Glacier"}, {"id": "northern_frost_eq_34", "name": "古神冻土骨哨·袖甲", "region": "northern_frost", "regionZh": "极北霜林·黑森冰原", "slot": "bracer", "slotZh": "护腕", "dropSource": "elite", "bossId": null, "bossZh": null, "rarity": "epic", "rarityZh": "史诗", "elem": "freeze", "icon": "../assets/dd_atlases/atlas_eq_northern_frost.webp#dd_tile=10x5:3,3", "stats": {"crit": 7, "reactDmgPct": 16}, "category": "bracer", "subTypeZh": "袖甲", "en_name": "Draugr Cuffs", "regionEn": "Northern Frost · Blackwood Glacier"}, {"id": "northern_frost_eq_35", "name": "秘纹永冬提灯·耳坠", "region": "northern_frost", "regionZh": "极北霜林·黑森冰原", "slot": "acc_l", "slotZh": "左饰品", "dropSource": "elite", "bossId": null, "bossZh": null, "rarity": "epic", "rarityZh": "史诗", "elem": "freeze", "icon": "../assets/dd_atlases/atlas_eq_northern_frost.webp#dd_tile=10x5:4,3", "stats": {"reactDmgPct": 15, "crit": 5, "goldBonus": 10}, "category": "accessory", "subTypeZh": "耳坠", "en_name": "Blizzard Seal", "regionEn": "Northern Frost · Blackwood Glacier"}, {"id": "northern_frost_eq_36", "name": "古旧奇物·圣徽", "region": "northern_frost", "regionZh": "极北霜林·黑森冰原", "slot": "acc_r", "slotZh": "右饰品", "dropSource": "normal", "bossId": null, "bossZh": null, "rarity": "rare", "rarityZh": "精良", "elem": "freeze", "icon": "../assets/dd_atlases/atlas_eq_northern_frost.webp#dd_tile=10x5:5,3", "stats": {"stressResist": 12, "reactDmgPct": 11, "healPct": 9}, "category": "accessory", "subTypeZh": "圣徽", "en_name": "Frost Amulet", "regionEn": "Northern Frost · Blackwood Glacier"}, {"id": "northern_frost_eq_37", "name": "行者武器·战刃", "region": "northern_frost", "regionZh": "极北霜林·黑森冰原", "slot": "weapon_l", "slotZh": "左手武器", "dropSource": "normal", "bossId": null, "bossZh": null, "rarity": "rare", "rarityZh": "精良", "elem": "bleed", "icon": "../assets/dd_atlases/atlas_eq_northern_frost.webp#dd_tile=10x5:6,3", "stats": {"dmgPct": 16, "acc": 5}, "category": "weapon", "subTypeZh": "战刃", "en_name": "Snowbound Blade", "regionEn": "Northern Frost · Blackwood Glacier"}, {"id": "northern_frost_eq_38", "name": "破损防具·短刃", "region": "northern_frost", "regionZh": "极北霜林·黑森冰原", "slot": "weapon_r", "slotZh": "右手武器", "dropSource": "normal", "bossId": null, "bossZh": null, "rarity": "rare", "rarityZh": "精良", "elem": "bleed", "icon": "../assets/dd_atlases/atlas_eq_northern_frost.webp#dd_tile=10x5:7,3", "stats": {"dmgPct": 11, "acc": 10}, "category": "weapon", "subTypeZh": "短刃", "en_name": "Tundra Dirk", "regionEn": "Northern Frost · Blackwood Glacier"}, {"id": "northern_frost_eq_39", "name": "破损护符·帽冠", "region": "northern_frost", "regionZh": "极北霜林·黑森冰原", "slot": "hat", "slotZh": "帽子", "dropSource": "normal", "bossId": null, "bossZh": null, "rarity": "rare", "rarityZh": "精良", "elem": "bleed", "icon": "../assets/dd_atlases/atlas_eq_northern_frost.webp#dd_tile=10x5:8,3", "stats": {"acc": 12, "stressResist": 10}, "category": "hat", "subTypeZh": "帽冠", "en_name": "Pinewood Hood", "regionEn": "Northern Frost · Blackwood Glacier"}, {"id": "northern_frost_eq_40", "name": "古旧圣物·战袍", "region": "northern_frost", "regionZh": "极北霜林·黑森冰原", "slot": "clothes", "slotZh": "衣服", "dropSource": "normal", "bossId": null, "bossZh": null, "rarity": "rare", "rarityZh": "精良", "elem": "bleed", "icon": "../assets/dd_atlases/atlas_eq_northern_frost.webp#dd_tile=10x5:9,3", "stats": {"maxHp": 14, "prot": 7}, "category": "clothes", "subTypeZh": "战袍", "en_name": "Ironclad Vestments", "regionEn": "Northern Frost · Blackwood Glacier"}, {"id": "northern_frost_eq_41", "name": "破损徽章·战裤", "region": "northern_frost", "regionZh": "极北霜林·黑森冰原", "slot": "pants", "slotZh": "裤子", "dropSource": "normal", "bossId": null, "bossZh": null, "rarity": "rare", "rarityZh": "精良", "elem": "bleed", "icon": "../assets/dd_atlases/atlas_eq_northern_frost.webp#dd_tile=10x5:0,4", "stats": {"maxHp": 10, "dodge": 7}, "category": "pants", "subTypeZh": "战裤", "en_name": "Coldsteel Leggings", "regionEn": "Northern Frost · Blackwood Glacier"}, {"id": "northern_frost_eq_42", "name": "古旧奇物·战靴", "region": "northern_frost", "regionZh": "极北霜林·黑森冰原", "slot": "shoes", "slotZh": "鞋子", "dropSource": "normal", "bossId": null, "bossZh": null, "rarity": "rare", "rarityZh": "精良", "elem": "bleed", "icon": "../assets/dd_atlases/atlas_eq_northern_frost.webp#dd_tile=10x5:1,4", "stats": {"spd": 3, "dodge": 8}, "category": "shoes", "subTypeZh": "战靴", "en_name": "Nordic Treads", "regionEn": "Northern Frost · Blackwood Glacier"}, {"id": "northern_frost_eq_43", "name": "青铜武器·护腕", "region": "northern_frost", "regionZh": "极北霜林·黑森冰原", "slot": "bracer", "slotZh": "护腕", "dropSource": "normal", "bossId": null, "bossZh": null, "rarity": "rare", "rarityZh": "精良", "elem": "bleed", "icon": "../assets/dd_atlases/atlas_eq_northern_frost.webp#dd_tile=10x5:2,4", "stats": {"crit": 6, "reactDmgPct": 14}, "category": "bracer", "subTypeZh": "护腕", "en_name": "Hearth Vambraces", "regionEn": "Northern Frost · Blackwood Glacier"}, {"id": "northern_frost_eq_44", "name": "古旧防具·戒指", "region": "northern_frost", "regionZh": "极北霜林·黑森冰原", "slot": "acc_c", "slotZh": "奇物护符", "dropSource": "normal", "bossId": null, "bossZh": null, "rarity": "uncommon", "rarityZh": "优秀", "elem": "bleed", "icon": "../assets/dd_atlases/atlas_eq_northern_frost.webp#dd_tile=10x5:3,4", "stats": {"reactDmgPct": 11, "crit": 4, "goldBonus": 8, "deathblowResist": 4}, "category": "accessory", "subTypeZh": "戒指", "en_name": "Wolfsbane Lantern", "regionEn": "Northern Frost · Blackwood Glacier"}, {"id": "northern_frost_eq_45", "name": "古旧护符·护符", "region": "northern_frost", "regionZh": "极北霜林·黑森冰原", "slot": "acc_r", "slotZh": "右饰品", "dropSource": "normal", "bossId": null, "bossZh": null, "rarity": "uncommon", "rarityZh": "优秀", "elem": "bleed", "icon": "../assets/dd_atlases/atlas_eq_northern_frost.webp#dd_tile=10x5:4,4", "stats": {"stressResist": 10, "reactDmgPct": 9, "healPct": 8}, "category": "accessory", "subTypeZh": "护符", "en_name": "Icicle Charm", "regionEn": "Northern Frost · Blackwood Glacier"}, {"id": "northern_frost_eq_46", "name": "破损圣物·长剑", "region": "northern_frost", "regionZh": "极北霜林·黑森冰原", "slot": "weapon_l", "slotZh": "左手武器", "dropSource": "normal", "bossId": null, "bossZh": null, "rarity": "uncommon", "rarityZh": "优秀", "elem": "sunder", "icon": "../assets/dd_atlases/atlas_eq_northern_frost.webp#dd_tile=10x5:5,4", "stats": {"dmgPct": 14, "acc": 5}, "category": "weapon", "subTypeZh": "长剑", "en_name": "Wintry Waraxe", "regionEn": "Northern Frost · Blackwood Glacier"}, {"id": "northern_frost_eq_47", "name": "荒原徽章·副手盾", "region": "northern_frost", "regionZh": "极北霜林·黑森冰原", "slot": "weapon_r", "slotZh": "右手武器", "dropSource": "normal", "bossId": null, "bossZh": null, "rarity": "uncommon", "rarityZh": "优秀", "elem": "sunder", "icon": "../assets/dd_atlases/atlas_eq_northern_frost.webp#dd_tile=10x5:6,4", "stats": {"dmgPct": 9, "acc": 10}, "category": "weapon", "subTypeZh": "副手盾", "en_name": "Glacial Dagger", "regionEn": "Northern Frost · Blackwood Glacier"}, {"id": "northern_frost_eq_48", "name": "行者奇物·法师帽", "region": "northern_frost", "regionZh": "极北霜林·黑森冰原", "slot": "hat", "slotZh": "帽子", "dropSource": "normal", "bossId": null, "bossZh": null, "rarity": "uncommon", "rarityZh": "优秀", "elem": "sunder", "icon": "../assets/dd_atlases/atlas_eq_northern_frost.webp#dd_tile=10x5:7,4", "stats": {"acc": 10, "stressResist": 9}, "category": "hat", "subTypeZh": "法师帽", "en_name": "Hoarfrost Cowl", "regionEn": "Northern Frost · Blackwood Glacier"}, {"id": "northern_frost_eq_49", "name": "破损武器·胸甲", "region": "northern_frost", "regionZh": "极北霜林·黑森冰原", "slot": "clothes", "slotZh": "衣服", "dropSource": "normal", "bossId": null, "bossZh": null, "rarity": "uncommon", "rarityZh": "优秀", "elem": "sunder", "icon": "../assets/dd_atlases/atlas_eq_northern_frost.webp#dd_tile=10x5:8,4", "stats": {"maxHp": 12, "prot": 6}, "category": "clothes", "subTypeZh": "胸甲", "en_name": "Boreal Robe", "regionEn": "Northern Frost · Blackwood Glacier"}, {"id": "northern_frost_eq_50", "name": "行者防具·护腿", "region": "northern_frost", "regionZh": "极北霜林·黑森冰原", "slot": "pants", "slotZh": "裤子", "dropSource": "normal", "bossId": null, "bossZh": null, "rarity": "uncommon", "rarityZh": "优秀", "elem": "sunder", "icon": "../assets/dd_atlases/atlas_eq_northern_frost.webp#dd_tile=10x5:9,4", "stats": {"maxHp": 9, "dodge": 6}, "category": "pants", "subTypeZh": "护腿", "en_name": "Sleet Trousers", "regionEn": "Northern Frost · Blackwood Glacier"}, {"id": "celtic_mists_eq_01", "name": "魔眼魔王·战刃", "region": "celtic_mists", "regionZh": "迷雾荒原·翡翠异界", "slot": "weapon_l", "slotZh": "左手武器", "dropSource": "boss", "bossId": "cel_b01", "bossZh": "魔眼魔王巴罗尔", "rarity": "mythic", "rarityZh": "神话", "elem": "curse", "icon": "../assets/dd_atlases/atlas_eq_celtic_mists.webp#dd_tile=10x5:0,0", "stats": {"crit": 19, "bonusVsMarked": 29, "acc": 17, "maxHp": -8}, "category": "weapon", "subTypeZh": "战刃", "en_name": "Balor's Searing Gaze", "regionEn": "Celtic Mists · Elderwood Bog"}, {"id": "celtic_mists_eq_02", "name": "黑鸦战争·短刃", "region": "celtic_mists", "regionZh": "迷雾荒原·翡翠异界", "slot": "weapon_r", "slotZh": "右手武器", "dropSource": "boss", "bossId": "cel_b02", "bossZh": "黑鸦战争女神莫瑞甘", "rarity": "mythic", "rarityZh": "神话", "elem": "curse", "icon": "../assets/dd_atlases/atlas_eq_celtic_mists.webp#dd_tile=10x5:1,0", "stats": {"statusPotency": 34, "res_blight": 33, "procRate": 21, "prot": -6}, "category": "weapon", "subTypeZh": "短刃", "en_name": "Morrigan's Raven Feast", "regionEn": "Celtic Mists · Elderwood Bog"}, {"id": "celtic_mists_eq_03", "name": "鹿角森林·帽冠", "region": "celtic_mists", "regionZh": "迷雾荒原·翡翠异界", "slot": "hat", "slotZh": "帽子", "dropSource": "boss", "bossId": "cel_b03", "bossZh": "鹿角森林古神科尔努诺斯", "rarity": "mythic", "rarityZh": "神话", "elem": "curse", "icon": "../assets/dd_atlases/atlas_eq_celtic_mists.webp#dd_tile=10x5:2,0", "stats": {"healPct": 33, "virtueBonus": 20, "stressResist": 23, "dmgPct": -8}, "category": "hat", "subTypeZh": "帽冠", "en_name": "Cernunnos' Grove Blessing", "regionEn": "Celtic Mists · Elderwood Bog"}, {"id": "celtic_mists_eq_04", "name": "血祭金蛇·战袍", "region": "celtic_mists", "regionZh": "迷雾荒原·翡翠异界", "slot": "clothes", "slotZh": "衣服", "dropSource": "boss", "bossId": "cel_b04", "bossZh": "血祭金蛇神克罗姆克鲁阿赫", "rarity": "mythic", "rarityZh": "神话", "elem": "curse", "icon": "../assets/dd_atlases/atlas_eq_celtic_mists.webp#dd_tile=10x5:3,0", "stats": {"dodge": 16, "spd": 5, "crit": 24, "maxHp": -10}, "category": "clothes", "subTypeZh": "战袍", "en_name": "Crom Blood-Serpent Pact", "regionEn": "Celtic Mists · Elderwood Bog"}, {"id": "celtic_mists_eq_05", "name": "冥界猎王·战裤", "region": "celtic_mists", "regionZh": "迷雾荒原·翡翠异界", "slot": "pants", "slotZh": "裤子", "dropSource": "boss", "bossId": "cel_b05", "bossZh": "冥界猎王阿劳恩", "rarity": "mythic", "rarityZh": "神话", "elem": "curse", "icon": "../assets/dd_atlases/atlas_eq_celtic_mists.webp#dd_tile=10x5:4,0", "stats": {"maxHp": 22, "healPct": 27, "res_blight": 29, "spd": -2}, "category": "pants", "subTypeZh": "战裤", "en_name": "Arawn's Wild Hunt", "regionEn": "Celtic Mists · Elderwood Bog"}, {"id": "celtic_mists_eq_06", "name": "狂化魔枪·战靴", "region": "celtic_mists", "regionZh": "迷雾荒原·翡翠异界", "slot": "shoes", "slotZh": "鞋子", "dropSource": "boss", "bossId": "cel_b06", "bossZh": "狂化魔枪库丘林", "rarity": "mythic", "rarityZh": "神话", "elem": "curse", "icon": "../assets/dd_atlases/atlas_eq_celtic_mists.webp#dd_tile=10x5:5,0", "stats": {"spd": 5, "dodge": 14, "skillHaste": 30, "prot": -6}, "category": "shoes", "subTypeZh": "战靴", "en_name": "Gae Bulg Thorn Thrust", "regionEn": "Celtic Mists · Elderwood Bog"}, {"id": "celtic_mists_eq_07", "name": "暴君死王·护腕", "region": "celtic_mists", "regionZh": "迷雾荒原·翡翠异界", "slot": "bracer", "slotZh": "护腕", "dropSource": "boss", "bossId": "cel_b07", "bossZh": "暴君死王布雷斯", "rarity": "mythic", "rarityZh": "神话", "elem": "curse", "icon": "../assets/dd_atlases/atlas_eq_celtic_mists.webp#dd_tile=10x5:6,0", "stats": {"dmgPct": 29, "lifesteal": 0.08, "critDmg": 27, "stressTakenPct": 16}, "category": "bracer", "subTypeZh": "护腕", "en_name": "Morrigan's Raven Bell", "regionEn": "Celtic Mists · Elderwood Bog"}, {"id": "celtic_mists_eq_08", "name": "噬盾魔猫·戒指", "region": "celtic_mists", "regionZh": "迷雾荒原·翡翠异界", "slot": "acc_l", "slotZh": "左饰品", "dropSource": "boss", "bossId": "cel_b08", "bossZh": "噬盾魔猫凯斯帕鲁格", "rarity": "mythic", "rarityZh": "神话", "elem": "curse", "icon": "../assets/dd_atlases/atlas_eq_celtic_mists.webp#dd_tile=10x5:7,0", "stats": {"reactDmgPct": 26, "lowLightCrit": 28, "spd": 3, "maxHp": -7}, "category": "accessory", "subTypeZh": "戒指", "en_name": "Cath Palug Shield-Eater", "regionEn": "Celtic Mists · Elderwood Bog"}, {"id": "celtic_mists_eq_09", "name": "暗影魔枪·护符", "region": "celtic_mists", "regionZh": "迷雾荒原·翡翠异界", "slot": "acc_c", "slotZh": "奇物护符", "dropSource": "boss", "bossId": "cel_b09", "bossZh": "暗影魔枪鲁格", "rarity": "mythic", "rarityZh": "神话", "elem": "curse", "icon": "../assets/dd_atlases/atlas_eq_celtic_mists.webp#dd_tile=10x5:8,0", "stats": {"healPct": 29, "skillHaste": 22, "res_debuff": 29, "dmgPct": -6}, "category": "accessory", "subTypeZh": "护符", "en_name": "Druid's Emerald Circlet", "regionEn": "Celtic Mists · Elderwood Bog"}, {"id": "celtic_mists_eq_10", "name": "沼泽海龙·长剑", "region": "celtic_mists", "regionZh": "迷雾荒原·翡翠异界", "slot": "weapon_l", "slotZh": "左手武器", "dropSource": "boss", "bossId": "cel_b10", "bossZh": "沼泽海龙奥利菲斯特", "rarity": "mythic", "rarityZh": "神话", "elem": "poison", "icon": "../assets/dd_atlases/atlas_eq_celtic_mists.webp#dd_tile=10x5:9,0", "stats": {"virtueBonus": 25, "deathblowResist": 21, "dodge": 14, "acc": -4}, "category": "weapon", "subTypeZh": "长剑", "en_name": "Oilliphéist Acid-Mist Maw", "regionEn": "Celtic Mists · Elderwood Bog"}, {"id": "celtic_mists_eq_11", "name": "失落班西银梳·副手盾", "region": "celtic_mists", "regionZh": "迷雾荒原·翡翠异界", "slot": "weapon_r", "slotZh": "右手武器", "dropSource": "boss", "bossId": "cel_b01", "bossZh": "魔眼魔王巴罗尔", "rarity": "legendary", "rarityZh": "传说", "elem": "poison", "icon": "../assets/dd_atlases/atlas_eq_celtic_mists.webp#dd_tile=10x5:0,1", "stats": {"dmgPct": 22, "statusPotency": 22, "acc": 9, "prot": -5}, "category": "weapon", "subTypeZh": "副手盾", "en_name": "Banshee Silver-Comb Wail", "regionEn": "Celtic Mists · Elderwood Bog"}, {"id": "celtic_mists_eq_12", "name": "失落迷雾圣杯·法师帽", "region": "celtic_mists", "regionZh": "迷雾荒原·翡翠异界", "slot": "hat", "slotZh": "帽子", "dropSource": "boss", "bossId": "cel_b02", "bossZh": "黑鸦战争女神莫瑞甘", "rarity": "legendary", "rarityZh": "传说", "elem": "poison", "icon": "../assets/dd_atlases/atlas_eq_celtic_mists.webp#dd_tile=10x5:1,1", "stats": {"dodge": 13, "riposteBonus": 22, "spd": 3, "maxHp": -6}, "category": "hat", "subTypeZh": "法师帽", "en_name": "Mist Chalice Nectar", "regionEn": "Celtic Mists · Elderwood Bog"}, {"id": "celtic_mists_eq_13", "name": "失落翡翠荆棘刃·胸甲", "region": "celtic_mists", "regionZh": "迷雾荒原·翡翠异界", "slot": "clothes", "slotZh": "衣服", "dropSource": "boss", "bossId": "cel_b03", "bossZh": "鹿角森林古神科尔努诺斯", "rarity": "legendary", "rarityZh": "传说", "elem": "poison", "icon": "../assets/dd_atlases/atlas_eq_celtic_mists.webp#dd_tile=10x5:2,1", "stats": {"healPct": 20, "res_bleed": 22, "res_blight": 22}, "category": "clothes", "subTypeZh": "胸甲", "en_name": "Blackwood Thorn Cloak", "regionEn": "Celtic Mists · Elderwood Bog"}, {"id": "celtic_mists_eq_14", "name": "失落巨石阵铭牌·护腿", "region": "celtic_mists", "regionZh": "迷雾荒原·翡翠异界", "slot": "pants", "slotZh": "裤子", "dropSource": "boss", "bossId": "cel_b04", "bossZh": "血祭金蛇神克罗姆克鲁阿赫", "rarity": "legendary", "rarityZh": "传说", "elem": "poison", "icon": "../assets/dd_atlases/atlas_eq_celtic_mists.webp#dd_tile=10x5:3,1", "stats": {"maxHp": 14, "prot": 11, "virtueBonus": 14, "spd": -1}, "category": "pants", "subTypeZh": "护腿", "en_name": "Mistwood Ancient Oak Vial", "regionEn": "Celtic Mists · Elderwood Bog"}, {"id": "celtic_mists_eq_15", "name": "失落妖精竖琴·疾风靴", "region": "celtic_mists", "regionZh": "迷雾荒原·翡翠异界", "slot": "shoes", "slotZh": "鞋子", "dropSource": "boss", "bossId": "cel_b05", "bossZh": "冥界猎王阿劳恩", "rarity": "legendary", "rarityZh": "传说", "elem": "poison", "icon": "../assets/dd_atlases/atlas_eq_celtic_mists.webp#dd_tile=10x5:4,1", "stats": {"spd": 4, "crit": 11, "executeBonus": 18, "stressResist": -12}, "category": "shoes", "subTypeZh": "疾风靴", "en_name": "Fae Harp Solace", "regionEn": "Celtic Mists · Elderwood Bog"}, {"id": "celtic_mists_eq_16", "name": "失落凯尔特结戒·符文臂甲", "region": "celtic_mists", "regionZh": "迷雾荒原·翡翠异界", "slot": "bracer", "slotZh": "护腕", "dropSource": "boss", "bossId": "cel_b06", "bossZh": "狂化魔枪库丘林", "rarity": "legendary", "rarityZh": "传说", "elem": "poison", "icon": "../assets/dd_atlases/atlas_eq_celtic_mists.webp#dd_tile=10x5:5,1", "stats": {"dodge": 15, "res_move": 24, "skillHaste": 12, "dmgPct": -6}, "category": "bracer", "subTypeZh": "符文臂甲", "en_name": "Celtic Knot Ward", "regionEn": "Celtic Mists · Elderwood Bog"}, {"id": "celtic_mists_eq_17", "name": "失落泥炭护身符·耳环", "region": "celtic_mists", "regionZh": "迷雾荒原·翡翠异界", "slot": "acc_l", "slotZh": "左饰品", "dropSource": "boss", "bossId": "cel_b07", "bossZh": "暴君死王布雷斯", "rarity": "legendary", "rarityZh": "传说", "elem": "poison", "icon": "../assets/dd_atlases/atlas_eq_celtic_mists.webp#dd_tile=10x5:6,1", "stats": {"statusPotency": 24, "procRate": 16, "reactDmgPct": 18, "stressTakenPct": 10}, "category": "accessory", "subTypeZh": "耳环", "en_name": "Unseelie Crown of Mists", "regionEn": "Celtic Mists · Elderwood Bog"}, {"id": "celtic_mists_eq_18", "name": "失落幽灵火瓶·吊坠", "region": "celtic_mists", "regionZh": "迷雾荒原·翡翠异界", "slot": "acc_r", "slotZh": "右饰品", "dropSource": "boss", "bossId": "cel_b08", "bossZh": "噬盾魔猫凯斯帕鲁格", "rarity": "legendary", "rarityZh": "传说", "elem": "poison", "icon": "../assets/dd_atlases/atlas_eq_celtic_mists.webp#dd_tile=10x5:7,1", "stats": {"critDmg": 26, "bonusVsMarked": 20, "acc": 8, "dodge": -6}, "category": "accessory", "subTypeZh": "吊坠", "en_name": "Will-o-Wisp Bottle", "regionEn": "Celtic Mists · Elderwood Bog"}, {"id": "celtic_mists_eq_19", "name": "失落荆棘长弓·法杖", "region": "celtic_mists", "regionZh": "迷雾荒原·翡翠异界", "slot": "weapon_l", "slotZh": "左手武器", "dropSource": "boss", "bossId": "cel_b09", "bossZh": "暗影魔枪鲁格", "rarity": "legendary", "rarityZh": "传说", "elem": "bleed", "icon": "../assets/dd_atlases/atlas_eq_celtic_mists.webp#dd_tile=10x5:8,1", "stats": {"lowLightDmg": 22, "crit": 10, "lifesteal": 0.06, "prot": -5}, "category": "weapon", "subTypeZh": "法杖", "en_name": "Wild Hunt Antler Shortbow", "regionEn": "Celtic Mists · Elderwood Bog"}, {"id": "celtic_mists_eq_20", "name": "失落德鲁伊鹿颅·魔导书", "region": "celtic_mists", "regionZh": "迷雾荒原·翡翠异界", "slot": "weapon_r", "slotZh": "右手武器", "dropSource": "boss", "bossId": "cel_b10", "bossZh": "沼泽海龙奥利菲斯特", "rarity": "legendary", "rarityZh": "传说", "elem": "bleed", "icon": "../assets/dd_atlases/atlas_eq_celtic_mists.webp#dd_tile=10x5:9,1", "stats": {"stressResist": 20, "healPct": 18, "dodge": 8}, "category": "weapon", "subTypeZh": "魔导书", "en_name": "Druid Stag-Skull Offering", "regionEn": "Celtic Mists · Elderwood Bog"}, {"id": "celtic_mists_eq_21", "name": "古神魔枪迦耶伯格·头盔", "region": "celtic_mists", "regionZh": "迷雾荒原·翡翠异界", "slot": "hat", "slotZh": "帽子", "dropSource": "elite", "bossId": null, "bossZh": null, "rarity": "epic", "rarityZh": "史诗", "elem": "bleed", "icon": "../assets/dd_atlases/atlas_eq_celtic_mists.webp#dd_tile=10x5:0,2", "stats": {"acc": 13, "stressResist": 12}, "category": "hat", "subTypeZh": "头盔", "en_name": "Elderwood Helm", "regionEn": "Celtic Mists · Elderwood Bog"}, {"id": "celtic_mists_eq_22", "name": "古神噬盾猫爪套·礼服", "region": "celtic_mists", "regionZh": "迷雾荒原·翡翠异界", "slot": "clothes", "slotZh": "衣服", "dropSource": "elite", "bossId": null, "bossZh": null, "rarity": "epic", "rarityZh": "史诗", "elem": "bleed", "icon": "../assets/dd_atlases/atlas_eq_celtic_mists.webp#dd_tile=10x5:1,2", "stats": {"maxHp": 16, "prot": 8}, "category": "clothes", "subTypeZh": "礼服", "en_name": "Unseelie Mail", "regionEn": "Celtic Mists · Elderwood Bog"}, {"id": "celtic_mists_eq_23", "name": "古神鲁格暗影枪·长裙裤", "region": "celtic_mists", "regionZh": "迷雾荒原·翡翠异界", "slot": "pants", "slotZh": "裤子", "dropSource": "elite", "bossId": null, "bossZh": null, "rarity": "epic", "rarityZh": "史诗", "elem": "bleed", "icon": "../assets/dd_atlases/atlas_eq_celtic_mists.webp#dd_tile=10x5:2,2", "stats": {"maxHp": 12, "dodge": 8}, "category": "pants", "subTypeZh": "长裙裤", "en_name": "Fomorian Greaves", "regionEn": "Celtic Mists · Elderwood Bog"}, {"id": "celtic_mists_eq_24", "name": "古神湖龙鳞盾·轻履", "region": "celtic_mists", "regionZh": "迷雾荒原·翡翠异界", "slot": "shoes", "slotZh": "鞋子", "dropSource": "elite", "bossId": null, "bossZh": null, "rarity": "epic", "rarityZh": "史诗", "elem": "bleed", "icon": "../assets/dd_atlases/atlas_eq_celtic_mists.webp#dd_tile=10x5:3,2", "stats": {"spd": 3, "dodge": 9}, "category": "shoes", "subTypeZh": "轻履", "en_name": "Morrigan Sabatons", "regionEn": "Celtic Mists · Elderwood Bog"}, {"id": "celtic_mists_eq_25", "name": "古神无头骑士骨鞭·手环", "region": "celtic_mists", "regionZh": "迷雾荒原·翡翠异界", "slot": "bracer", "slotZh": "护腕", "dropSource": "elite", "bossId": null, "bossZh": null, "rarity": "epic", "rarityZh": "史诗", "elem": "bleed", "icon": "../assets/dd_atlases/atlas_eq_celtic_mists.webp#dd_tile=10x5:4,2", "stats": {"crit": 7, "reactDmgPct": 16}, "category": "bracer", "subTypeZh": "手环", "en_name": "Druidic Gauntlets", "regionEn": "Celtic Mists · Elderwood Bog"}, {"id": "celtic_mists_eq_26", "name": "禁断班西银梳·指环", "region": "celtic_mists", "regionZh": "迷雾荒原·翡翠异界", "slot": "acc_c", "slotZh": "奇物护符", "dropSource": "elite", "bossId": null, "bossZh": null, "rarity": "epic", "rarityZh": "史诗", "elem": "bleed", "icon": "../assets/dd_atlases/atlas_eq_celtic_mists.webp#dd_tile=10x5:5,2", "stats": {"reactDmgPct": 15, "crit": 5, "goldBonus": 10, "deathblowResist": 4}, "category": "accessory", "subTypeZh": "指环", "en_name": "Wild Hunt Idol", "regionEn": "Celtic Mists · Elderwood Bog"}, {"id": "celtic_mists_eq_27", "name": "染血迷雾圣杯·挂饰", "region": "celtic_mists", "regionZh": "迷雾荒原·翡翠异界", "slot": "acc_r", "slotZh": "右饰品", "dropSource": "elite", "bossId": null, "bossZh": null, "rarity": "epic", "rarityZh": "史诗", "elem": "bleed", "icon": "../assets/dd_atlases/atlas_eq_celtic_mists.webp#dd_tile=10x5:6,2", "stats": {"stressResist": 14, "reactDmgPct": 13, "healPct": 10}, "category": "accessory", "subTypeZh": "挂饰", "en_name": "Sidhe Talisman", "regionEn": "Celtic Mists · Elderwood Bog"}, {"id": "celtic_mists_eq_28", "name": "染血翡翠荆棘刃·秘典", "region": "celtic_mists", "regionZh": "迷雾荒原·翡翠异界", "slot": "weapon_l", "slotZh": "左手武器", "dropSource": "elite", "bossId": null, "bossZh": null, "rarity": "epic", "rarityZh": "史诗", "elem": "curse", "icon": "../assets/dd_atlases/atlas_eq_celtic_mists.webp#dd_tile=10x5:7,2", "stats": {"dmgPct": 19, "acc": 6}, "category": "weapon", "subTypeZh": "秘典", "en_name": "Briarheart Cleaver", "regionEn": "Celtic Mists · Elderwood Bog"}, {"id": "celtic_mists_eq_29", "name": "淬炼巨石阵铭牌·灵匕", "region": "celtic_mists", "regionZh": "迷雾荒原·翡翠异界", "slot": "weapon_r", "slotZh": "右手武器", "dropSource": "elite", "bossId": null, "bossZh": null, "rarity": "epic", "rarityZh": "史诗", "elem": "curse", "icon": "../assets/dd_atlases/atlas_eq_celtic_mists.webp#dd_tile=10x5:8,2", "stats": {"dmgPct": 13, "acc": 12}, "category": "weapon", "subTypeZh": "灵匕", "en_name": "Mistborn Scepter", "regionEn": "Celtic Mists · Elderwood Bog"}, {"id": "celtic_mists_eq_30", "name": "淬炼妖精竖琴·礼帽", "region": "celtic_mists", "regionZh": "迷雾荒原·翡翠异界", "slot": "hat", "slotZh": "帽子", "dropSource": "elite", "bossId": null, "bossZh": null, "rarity": "epic", "rarityZh": "史诗", "elem": "curse", "icon": "../assets/dd_atlases/atlas_eq_celtic_mists.webp#dd_tile=10x5:9,2", "stats": {"acc": 13, "stressResist": 12}, "category": "hat", "subTypeZh": "礼帽", "en_name": "Banshee Mask", "regionEn": "Celtic Mists · Elderwood Bog"}, {"id": "celtic_mists_eq_31", "name": "秘纹凯尔特结戒·风衣", "region": "celtic_mists", "regionZh": "迷雾荒原·翡翠异界", "slot": "clothes", "slotZh": "衣服", "dropSource": "elite", "bossId": null, "bossZh": null, "rarity": "epic", "rarityZh": "史诗", "elem": "curse", "icon": "../assets/dd_atlases/atlas_eq_celtic_mists.webp#dd_tile=10x5:0,3", "stats": {"maxHp": 16, "prot": 8}, "category": "clothes", "subTypeZh": "风衣", "en_name": "Cernunnos Mantle", "regionEn": "Celtic Mists · Elderwood Bog"}, {"id": "celtic_mists_eq_32", "name": "古神泥炭护身符·胫甲", "region": "celtic_mists", "regionZh": "迷雾荒原·翡翠异界", "slot": "pants", "slotZh": "裤子", "dropSource": "elite", "bossId": null, "bossZh": null, "rarity": "epic", "rarityZh": "史诗", "elem": "curse", "icon": "../assets/dd_atlases/atlas_eq_celtic_mists.webp#dd_tile=10x5:1,3", "stats": {"maxHp": 12, "dodge": 8}, "category": "pants", "subTypeZh": "胫甲", "en_name": "Oaken Tassets", "regionEn": "Celtic Mists · Elderwood Bog"}, {"id": "celtic_mists_eq_33", "name": "秘纹幽灵火瓶·长靴", "region": "celtic_mists", "regionZh": "迷雾荒原·翡翠异界", "slot": "shoes", "slotZh": "鞋子", "dropSource": "elite", "bossId": null, "bossZh": null, "rarity": "epic", "rarityZh": "史诗", "elem": "curse", "icon": "../assets/dd_atlases/atlas_eq_celtic_mists.webp#dd_tile=10x5:2,3", "stats": {"spd": 3, "dodge": 9}, "category": "shoes", "subTypeZh": "长靴", "en_name": "Mire Striders", "regionEn": "Celtic Mists · Elderwood Bog"}, {"id": "celtic_mists_eq_34", "name": "秘纹荆棘长弓·袖甲", "region": "celtic_mists", "regionZh": "迷雾荒原·翡翠异界", "slot": "bracer", "slotZh": "护腕", "dropSource": "elite", "bossId": null, "bossZh": null, "rarity": "epic", "rarityZh": "史诗", "elem": "curse", "icon": "../assets/dd_atlases/atlas_eq_celtic_mists.webp#dd_tile=10x5:3,3", "stats": {"crit": 7, "reactDmgPct": 16}, "category": "bracer", "subTypeZh": "袖甲", "en_name": "Moonlit Cuffs", "regionEn": "Celtic Mists · Elderwood Bog"}, {"id": "celtic_mists_eq_35", "name": "秘纹德鲁伊鹿颅·耳坠", "region": "celtic_mists", "regionZh": "迷雾荒原·翡翠异界", "slot": "acc_l", "slotZh": "左饰品", "dropSource": "elite", "bossId": null, "bossZh": null, "rarity": "epic", "rarityZh": "史诗", "elem": "curse", "icon": "../assets/dd_atlases/atlas_eq_celtic_mists.webp#dd_tile=10x5:4,3", "stats": {"reactDmgPct": 15, "crit": 5, "goldBonus": 10}, "category": "accessory", "subTypeZh": "耳坠", "en_name": "Balor Seal", "regionEn": "Celtic Mists · Elderwood Bog"}, {"id": "celtic_mists_eq_36", "name": "荒原奇物·圣徽", "region": "celtic_mists", "regionZh": "迷雾荒原·翡翠异界", "slot": "acc_c", "slotZh": "奇物护符", "dropSource": "normal", "bossId": null, "bossZh": null, "rarity": "rare", "rarityZh": "精良", "elem": "curse", "icon": "../assets/dd_atlases/atlas_eq_celtic_mists.webp#dd_tile=10x5:5,3", "stats": {"stressResist": 12, "reactDmgPct": 11, "healPct": 9, "deathblowResist": 4}, "category": "accessory", "subTypeZh": "圣徽", "en_name": "Mistwood Relic", "regionEn": "Celtic Mists · Elderwood Bog"}, {"id": "celtic_mists_eq_37", "name": "荒原武器·战刃", "region": "celtic_mists", "regionZh": "迷雾荒原·翡翠异界", "slot": "weapon_l", "slotZh": "左手武器", "dropSource": "normal", "bossId": null, "bossZh": null, "rarity": "rare", "rarityZh": "精良", "elem": "poison", "icon": "../assets/dd_atlases/atlas_eq_celtic_mists.webp#dd_tile=10x5:6,3", "stats": {"dmgPct": 16, "acc": 5}, "category": "weapon", "subTypeZh": "战刃", "en_name": "Mossy Blade", "regionEn": "Celtic Mists · Elderwood Bog"}, {"id": "celtic_mists_eq_38", "name": "行者防具·短刃", "region": "celtic_mists", "regionZh": "迷雾荒原·翡翠异界", "slot": "weapon_r", "slotZh": "右手武器", "dropSource": "normal", "bossId": null, "bossZh": null, "rarity": "rare", "rarityZh": "精良", "elem": "poison", "icon": "../assets/dd_atlases/atlas_eq_celtic_mists.webp#dd_tile=10x5:7,3", "stats": {"dmgPct": 11, "acc": 10}, "category": "weapon", "subTypeZh": "短刃", "en_name": "Grove Dirk", "regionEn": "Celtic Mists · Elderwood Bog"}, {"id": "celtic_mists_eq_39", "name": "破损护符·帽冠", "region": "celtic_mists", "regionZh": "迷雾荒原·翡翠异界", "slot": "hat", "slotZh": "帽子", "dropSource": "normal", "bossId": null, "bossZh": null, "rarity": "rare", "rarityZh": "精良", "elem": "poison", "icon": "../assets/dd_atlases/atlas_eq_celtic_mists.webp#dd_tile=10x5:8,3", "stats": {"acc": 12, "stressResist": 10}, "category": "hat", "subTypeZh": "帽冠", "en_name": "Fern Hood", "regionEn": "Celtic Mists · Elderwood Bog"}, {"id": "celtic_mists_eq_40", "name": "古旧圣物·战袍", "region": "celtic_mists", "regionZh": "迷雾荒原·翡翠异界", "slot": "clothes", "slotZh": "衣服", "dropSource": "normal", "bossId": null, "bossZh": null, "rarity": "rare", "rarityZh": "精良", "elem": "poison", "icon": "../assets/dd_atlases/atlas_eq_celtic_mists.webp#dd_tile=10x5:9,3", "stats": {"maxHp": 14, "prot": 7}, "category": "clothes", "subTypeZh": "战袍", "en_name": "Thorn Vestments", "regionEn": "Celtic Mists · Elderwood Bog"}, {"id": "celtic_mists_eq_41", "name": "行者徽章·战裤", "region": "celtic_mists", "regionZh": "迷雾荒原·翡翠异界", "slot": "pants", "slotZh": "裤子", "dropSource": "normal", "bossId": null, "bossZh": null, "rarity": "rare", "rarityZh": "精良", "elem": "poison", "icon": "../assets/dd_atlases/atlas_eq_celtic_mists.webp#dd_tile=10x5:0,4", "stats": {"maxHp": 10, "dodge": 7}, "category": "pants", "subTypeZh": "战裤", "en_name": "Wisp Leggings", "regionEn": "Celtic Mists · Elderwood Bog"}, {"id": "celtic_mists_eq_42", "name": "荒原奇物·战靴", "region": "celtic_mists", "regionZh": "迷雾荒原·翡翠异界", "slot": "shoes", "slotZh": "鞋子", "dropSource": "normal", "bossId": null, "bossZh": null, "rarity": "rare", "rarityZh": "精良", "elem": "poison", "icon": "../assets/dd_atlases/atlas_eq_celtic_mists.webp#dd_tile=10x5:1,4", "stats": {"spd": 3, "dodge": 8}, "category": "shoes", "subTypeZh": "战靴", "en_name": "Celtic Treads", "regionEn": "Celtic Mists · Elderwood Bog"}, {"id": "celtic_mists_eq_43", "name": "青铜武器·护腕", "region": "celtic_mists", "regionZh": "迷雾荒原·翡翠异界", "slot": "bracer", "slotZh": "护腕", "dropSource": "normal", "bossId": null, "bossZh": null, "rarity": "rare", "rarityZh": "精良", "elem": "poison", "icon": "../assets/dd_atlases/atlas_eq_celtic_mists.webp#dd_tile=10x5:2,4", "stats": {"crit": 6, "reactDmgPct": 14}, "category": "bracer", "subTypeZh": "护腕", "en_name": "Meadow Vambraces", "regionEn": "Celtic Mists · Elderwood Bog"}, {"id": "celtic_mists_eq_44", "name": "荒原防具·戒指", "region": "celtic_mists", "regionZh": "迷雾荒原·翡翠异界", "slot": "acc_l", "slotZh": "左饰品", "dropSource": "normal", "bossId": null, "bossZh": null, "rarity": "uncommon", "rarityZh": "优秀", "elem": "poison", "icon": "../assets/dd_atlases/atlas_eq_celtic_mists.webp#dd_tile=10x5:3,4", "stats": {"reactDmgPct": 11, "crit": 4, "goldBonus": 8}, "category": "accessory", "subTypeZh": "戒指", "en_name": "Bramble Band", "regionEn": "Celtic Mists · Elderwood Bog"}, {"id": "celtic_mists_eq_45", "name": "行者护符·护符", "region": "celtic_mists", "regionZh": "迷雾荒原·翡翠异界", "slot": "acc_r", "slotZh": "右饰品", "dropSource": "normal", "bossId": null, "bossZh": null, "rarity": "uncommon", "rarityZh": "优秀", "elem": "poison", "icon": "../assets/dd_atlases/atlas_eq_celtic_mists.webp#dd_tile=10x5:4,4", "stats": {"stressResist": 10, "reactDmgPct": 9, "healPct": 8}, "category": "accessory", "subTypeZh": "护符", "en_name": "Fogbound Charm", "regionEn": "Celtic Mists · Elderwood Bog"}, {"id": "celtic_mists_eq_46", "name": "破损圣物·长剑", "region": "celtic_mists", "regionZh": "迷雾荒原·翡翠异界", "slot": "weapon_l", "slotZh": "左手武器", "dropSource": "normal", "bossId": null, "bossZh": null, "rarity": "uncommon", "rarityZh": "优秀", "elem": "bleed", "icon": "../assets/dd_atlases/atlas_eq_celtic_mists.webp#dd_tile=10x5:5,4", "stats": {"dmgPct": 14, "acc": 5}, "category": "weapon", "subTypeZh": "长剑", "en_name": "Sylvan Waraxe", "regionEn": "Celtic Mists · Elderwood Bog"}, {"id": "celtic_mists_eq_47", "name": "古旧徽章·副手盾", "region": "celtic_mists", "regionZh": "迷雾荒原·翡翠异界", "slot": "weapon_r", "slotZh": "右手武器", "dropSource": "normal", "bossId": null, "bossZh": null, "rarity": "uncommon", "rarityZh": "优秀", "elem": "bleed", "icon": "../assets/dd_atlases/atlas_eq_celtic_mists.webp#dd_tile=10x5:6,4", "stats": {"dmgPct": 9, "acc": 10}, "category": "weapon", "subTypeZh": "副手盾", "en_name": "Rowan Dagger", "regionEn": "Celtic Mists · Elderwood Bog"}, {"id": "celtic_mists_eq_48", "name": "古旧奇物·法师帽", "region": "celtic_mists", "regionZh": "迷雾荒原·翡翠异界", "slot": "hat", "slotZh": "帽子", "dropSource": "normal", "bossId": null, "bossZh": null, "rarity": "uncommon", "rarityZh": "优秀", "elem": "bleed", "icon": "../assets/dd_atlases/atlas_eq_celtic_mists.webp#dd_tile=10x5:7,4", "stats": {"acc": 10, "stressResist": 9}, "category": "hat", "subTypeZh": "法师帽", "en_name": "Bog Cowl", "regionEn": "Celtic Mists · Elderwood Bog"}, {"id": "celtic_mists_eq_49", "name": "古旧武器·胸甲", "region": "celtic_mists", "regionZh": "迷雾荒原·翡翠异界", "slot": "clothes", "slotZh": "衣服", "dropSource": "normal", "bossId": null, "bossZh": null, "rarity": "uncommon", "rarityZh": "优秀", "elem": "bleed", "icon": "../assets/dd_atlases/atlas_eq_celtic_mists.webp#dd_tile=10x5:8,4", "stats": {"maxHp": 12, "prot": 6}, "category": "clothes", "subTypeZh": "胸甲", "en_name": "Dewdrop Robe", "regionEn": "Celtic Mists · Elderwood Bog"}, {"id": "celtic_mists_eq_50", "name": "行者防具·护腿", "region": "celtic_mists", "regionZh": "迷雾荒原·翡翠异界", "slot": "pants", "slotZh": "裤子", "dropSource": "normal", "bossId": null, "bossZh": null, "rarity": "uncommon", "rarityZh": "优秀", "elem": "bleed", "icon": "../assets/dd_atlases/atlas_eq_celtic_mists.webp#dd_tile=10x5:9,4", "stats": {"maxHp": 9, "dodge": 6}, "category": "pants", "subTypeZh": "护腿", "en_name": "Glade Trousers", "regionEn": "Celtic Mists · Elderwood Bog"}, {"id": "mediterranean_hades_eq_01", "name": "冥王哈迪·战刃", "region": "mediterranean_hades", "regionZh": "冥河神殿·地中海废土", "slot": "weapon_l", "slotZh": "左手武器", "dropSource": "boss", "bossId": "grk_b01", "bossZh": "冥王哈迪斯", "rarity": "mythic", "rarityZh": "神话", "elem": "shock", "icon": "../assets/dd_atlases/atlas_eq_mediterranean_hades.webp#dd_tile=10x5:0,0", "stats": {"dmgPct": 35, "executeBonus": 28, "armorPen": 24, "stressTakenPct": 14}, "category": "weapon", "subTypeZh": "战刃", "en_name": "Ancestral Tartarus Cleaver", "regionEn": "Mediterranean Hades · River Styx"}, {"id": "mediterranean_hades_eq_02", "name": "堕落雷霆·短刃", "region": "mediterranean_hades", "regionZh": "冥河神殿·地中海废土", "slot": "weapon_r", "slotZh": "右手武器", "dropSource": "boss", "bossId": "grk_b02", "bossZh": "堕落雷霆神王宙斯", "rarity": "mythic", "rarityZh": "神话", "elem": "shock", "icon": "../assets/dd_atlases/atlas_eq_mediterranean_hades.webp#dd_tile=10x5:1,0", "stats": {"riposteBonus": 36, "acc": 16, "crit": 14, "dodge": -8}, "category": "weapon", "subTypeZh": "短刃", "en_name": "Ancestral Thanatos Dagger", "regionEn": "Mediterranean Hades · River Styx"}, {"id": "mediterranean_hades_eq_03", "name": "堕落海皇·帽冠", "region": "mediterranean_hades", "regionZh": "冥河神殿·地中海废土", "slot": "hat", "slotZh": "帽子", "dropSource": "boss", "bossId": "grk_b03", "bossZh": "堕落海皇波塞冬", "rarity": "mythic", "rarityZh": "神话", "elem": "shock", "icon": "../assets/dd_atlases/atlas_eq_mediterranean_hades.webp#dd_tile=10x5:2,0", "stats": {"deathblowResist": 26, "prot": 20, "maxHp": 20, "spd": -2}, "category": "hat", "subTypeZh": "帽冠", "en_name": "Ancestral Elysian Cowl", "regionEn": "Mediterranean Hades · River Styx"}, {"id": "mediterranean_hades_eq_04", "name": "万妖之父·战袍", "region": "mediterranean_hades", "regionZh": "冥河神殿·地中海废土", "slot": "clothes", "slotZh": "衣服", "dropSource": "boss", "bossId": "grk_b04", "bossZh": "万妖之父提丰", "rarity": "mythic", "rarityZh": "神话", "elem": "shock", "icon": "../assets/dd_atlases/atlas_eq_mediterranean_hades.webp#dd_tile=10x5:3,0", "stats": {"lifesteal": 0.1, "dmgPct": 24, "critDmg": 36, "stressResist": -16}, "category": "clothes", "subTypeZh": "战袍", "en_name": "Ancestral Charon Mail", "regionEn": "Mediterranean Hades · River Styx"}, {"id": "mediterranean_hades_eq_05", "name": "时间泰坦·战裤", "region": "mediterranean_hades", "regionZh": "冥河神殿·地中海废土", "slot": "pants", "slotZh": "裤子", "dropSource": "boss", "bossId": "grk_b05", "bossZh": "时间泰坦王克洛诺斯", "rarity": "mythic", "rarityZh": "神话", "elem": "shock", "icon": "../assets/dd_atlases/atlas_eq_mediterranean_hades.webp#dd_tile=10x5:4,0", "stats": {"prot": 22, "riposteBonus": 28, "res_bleed": 30, "spd": -2}, "category": "pants", "subTypeZh": "战裤", "en_name": "Ancestral Hydra Leggings", "regionEn": "Mediterranean Hades · River Styx"}, {"id": "mediterranean_hades_eq_06", "name": "蛇发女妖·战靴", "region": "mediterranean_hades", "regionZh": "冥河神殿·地中海废土", "slot": "shoes", "slotZh": "鞋子", "dropSource": "boss", "bossId": "grk_b06", "bossZh": "蛇发女妖女王美杜莎", "rarity": "mythic", "rarityZh": "神话", "elem": "shock", "icon": "../assets/dd_atlases/atlas_eq_mediterranean_hades.webp#dd_tile=10x5:5,0", "stats": {"spd": 4, "armorPen": 22, "bonusVsMarked": 33, "maxHp": -8}, "category": "shoes", "subTypeZh": "战靴", "en_name": "Cerberus Iron Collar", "regionEn": "Mediterranean Hades · River Styx"}, {"id": "mediterranean_hades_eq_07", "name": "地狱三头·护腕", "region": "mediterranean_hades", "regionZh": "冥河神殿·地中海废土", "slot": "bracer", "slotZh": "护腕", "dropSource": "boss", "bossId": "grk_b07", "bossZh": "地狱三头犬刻耳柏洛斯", "rarity": "mythic", "rarityZh": "神话", "elem": "shock", "icon": "../assets/dd_atlases/atlas_eq_mediterranean_hades.webp#dd_tile=10x5:6,0", "stats": {"crit": 18, "executeBonus": 30, "procRate": 17, "prot": -7}, "category": "bracer", "subTypeZh": "护腕", "en_name": "Thanatos Reaping Signet", "regionEn": "Mediterranean Hades · River Styx"}, {"id": "mediterranean_hades_eq_08", "name": "勒拿七头·戒指", "region": "mediterranean_hades", "regionZh": "冥河神殿·地中海废土", "slot": "acc_c", "slotZh": "奇物护符", "dropSource": "boss", "bossId": "grk_b08", "bossZh": "勒拿七头九头蛇王", "rarity": "mythic", "rarityZh": "神话", "elem": "shock", "icon": "../assets/dd_atlases/atlas_eq_mediterranean_hades.webp#dd_tile=10x5:7,0", "stats": {"reactDmgPct": 30, "statusPotency": 27, "lowLightDmg": 18, "stressTakenPct": 18}, "category": "accessory", "subTypeZh": "戒指", "en_name": "Ancestral Tartarus Lantern", "regionEn": "Mediterranean Hades · River Styx"}, {"id": "mediterranean_hades_eq_09", "name": "血战之神·护符", "region": "mediterranean_hades", "regionZh": "冥河神殿·地中海废土", "slot": "acc_r", "slotZh": "右饰品", "dropSource": "boss", "bossId": "grk_b09", "bossZh": "血战之神阿瑞斯", "rarity": "mythic", "rarityZh": "神话", "elem": "shock", "icon": "../assets/dd_atlases/atlas_eq_mediterranean_hades.webp#dd_tile=10x5:8,0", "stats": {"healPct": 28, "deathblowResist": 21, "res_debuff": 28, "dmgPct": -7}, "category": "accessory", "subTypeZh": "护符", "en_name": "Ancestral Thanatos Charm", "regionEn": "Mediterranean Hades · River Styx"}, {"id": "mediterranean_hades_eq_10", "name": "死神塔纳·长剑", "region": "mediterranean_hades", "regionZh": "冥河神殿·地中海废土", "slot": "weapon_l", "slotZh": "左手武器", "dropSource": "boss", "bossId": "grk_b10", "bossZh": "死神塔纳托斯", "rarity": "mythic", "rarityZh": "神话", "elem": "burn", "icon": "../assets/dd_atlases/atlas_eq_mediterranean_hades.webp#dd_tile=10x5:9,0", "stats": {"dmgPct": 26, "critDmg": 41, "lifesteal": 0.07, "maxHp": -10}, "category": "weapon", "subTypeZh": "长剑", "en_name": "Charon's Obol", "regionEn": "Mediterranean Hades · River Styx"}, {"id": "mediterranean_hades_eq_11", "name": "失落拉黑日圆盘·副手盾", "region": "mediterranean_hades", "regionZh": "冥河神殿·地中海废土", "slot": "weapon_r", "slotZh": "右手武器", "dropSource": "boss", "bossId": "egy_b01", "bossZh": "混沌吞日蛇阿波菲斯", "rarity": "legendary", "rarityZh": "传说", "elem": "burn", "icon": "../assets/dd_atlases/atlas_eq_mediterranean_hades.webp#dd_tile=10x5:0,1", "stats": {"dmgPct": 24, "bonusVsMarked": 22, "acc": 9, "dodge": -6}, "category": "weapon", "subTypeZh": "副手盾", "en_name": "Hecate's Underworld Lantern", "regionEn": "Mediterranean Hades · River Styx"}, {"id": "mediterranean_hades_eq_12", "name": "失落塞赫麦特狮血·法师帽", "region": "mediterranean_hades", "regionZh": "冥河神殿·地中海废土", "slot": "hat", "slotZh": "帽子", "dropSource": "boss", "bossId": "egy_b02", "bossZh": "沙漠风暴之神赛特", "rarity": "legendary", "rarityZh": "传说", "elem": "burn", "icon": "../assets/dd_atlases/atlas_eq_mediterranean_hades.webp#dd_tile=10x5:1,1", "stats": {"statusPotency": 24, "armorPen": 18, "crit": 8, "stressResist": -12}, "category": "hat", "subTypeZh": "法师帽", "en_name": "Sovereign Elysian Cowl", "regionEn": "Mediterranean Hades · River Styx"}, {"id": "mediterranean_hades_eq_13", "name": "失落托特禁忌卷轴·胸甲", "region": "mediterranean_hades", "regionZh": "冥河神殿·地中海废土", "slot": "clothes", "slotZh": "衣服", "dropSource": "boss", "bossId": "egy_b03", "bossZh": "亡灵审判官阿努比斯", "rarity": "legendary", "rarityZh": "传说", "elem": "burn", "icon": "../assets/dd_atlases/atlas_eq_mediterranean_hades.webp#dd_tile=10x5:2,1", "stats": {"prot": 14, "maxHp": 14, "deathblowResist": 14}, "category": "clothes", "subTypeZh": "胸甲", "en_name": "Sovereign Charon Mail", "regionEn": "Mediterranean Hades · River Styx"}, {"id": "mediterranean_hades_eq_14", "name": "失落青铜斯巴达矛·护腿", "region": "mediterranean_hades", "regionZh": "冥河神殿·地中海废土", "slot": "pants", "slotZh": "裤子", "dropSource": "boss", "bossId": "egy_b04", "bossZh": "冥界不死法老奥西里斯", "rarity": "legendary", "rarityZh": "传说", "elem": "burn", "icon": "../assets/dd_atlases/atlas_eq_mediterranean_hades.webp#dd_tile=10x5:3,1", "stats": {"riposteBonus": 26, "prot": 12, "res_stun": 20, "spd": -2}, "category": "pants", "subTypeZh": "护腿", "en_name": "Sovereign Hydra Leggings", "regionEn": "Mediterranean Hades · River Styx"}, {"id": "mediterranean_hades_eq_15", "name": "失落黄金弯刀科佩·疾风靴", "region": "mediterranean_hades", "regionZh": "冥河神殿·地中海废土", "slot": "shoes", "slotZh": "鞋子", "dropSource": "boss", "bossId": "egy_b05", "bossZh": "黑日蚀太阳神拉", "rarity": "legendary", "rarityZh": "传说", "elem": "burn", "icon": "../assets/dd_atlases/atlas_eq_mediterranean_hades.webp#dd_tile=10x5:4,1", "stats": {"dodge": 12, "spd": 4, "executeBonus": 20, "maxHp": -6}, "category": "shoes", "subTypeZh": "疾风靴", "en_name": "Sovereign Tartarus Treads", "regionEn": "Mediterranean Hades · River Styx"}, {"id": "mediterranean_hades_eq_16", "name": "失落安卡生命十字·符文臂甲", "region": "mediterranean_hades", "regionZh": "冥河神殿·地中海废土", "slot": "bracer", "slotZh": "护腕", "dropSource": "boss", "bossId": "egy_b06", "bossZh": "屠戮炎狮女神塞赫麦特", "rarity": "legendary", "rarityZh": "传说", "elem": "burn", "icon": "../assets/dd_atlases/atlas_eq_mediterranean_hades.webp#dd_tile=10x5:5,1", "stats": {"lifesteal": 0.08, "dmgPct": 20, "skillHaste": 12, "stressTakenPct": 10}, "category": "bracer", "subTypeZh": "符文臂甲", "en_name": "Sovereign Thanatos Wraps", "regionEn": "Mediterranean Hades · River Styx"}, {"id": "mediterranean_hades_eq_17", "name": "失落卡诺匹斯圣罐·耳环", "region": "mediterranean_hades", "regionZh": "冥河神殿·地中海废土", "slot": "acc_l", "slotZh": "左饰品", "dropSource": "boss", "bossId": "egy_b07", "bossZh": "尼罗吞噬鳄神索贝克", "rarity": "legendary", "rarityZh": "传说", "elem": "burn", "icon": "../assets/dd_atlases/atlas_eq_mediterranean_hades.webp#dd_tile=10x5:6,1", "stats": {"crit": 12, "critDmg": 24, "acc": 8, "prot": -6}, "category": "accessory", "subTypeZh": "耳环", "en_name": "Sovereign Elysian Seal", "regionEn": "Mediterranean Hades · River Styx"}, {"id": "mediterranean_hades_eq_18", "name": "失落圣甲虫护符·吊坠", "region": "mediterranean_hades", "regionZh": "冥河神殿·地中海废土", "slot": "acc_c", "slotZh": "奇物护符", "dropSource": "boss", "bossId": "egy_b08", "bossZh": "堕落天空战神荷鲁斯", "rarity": "legendary", "rarityZh": "传说", "elem": "burn", "icon": "../assets/dd_atlases/atlas_eq_mediterranean_hades.webp#dd_tile=10x5:7,1", "stats": {"reactDmgPct": 24, "procRate": 15, "statusPotency": 18, "dodge": -6}, "category": "accessory", "subTypeZh": "吊坠", "en_name": "Sovereign Charon Relic", "regionEn": "Mediterranean Hades · River Styx"}, {"id": "mediterranean_hades_eq_19", "name": "失落冥河渡魂灯·法杖", "region": "mediterranean_hades", "regionZh": "冥河神殿·地中海废土", "slot": "weapon_l", "slotZh": "左手武器", "dropSource": "boss", "bossId": "egy_b09", "bossZh": "冥渊噬心女王阿米特", "rarity": "legendary", "rarityZh": "传说", "elem": "sunder", "icon": "../assets/dd_atlases/atlas_eq_mediterranean_hades.webp#dd_tile=10x5:8,1", "stats": {"lowLightCrit": 14, "lowLightDmg": 22, "spd": 3, "stressResist": -14}, "category": "weapon", "subTypeZh": "法杖", "en_name": "Sovereign Hydra Greatsword", "regionEn": "Mediterranean Hades · River Styx"}, {"id": "mediterranean_hades_eq_20", "name": "失落荷鲁斯之眼·魔导书", "region": "mediterranean_hades", "regionZh": "冥河神殿·地中海废土", "slot": "weapon_r", "slotZh": "右手武器", "dropSource": "boss", "bossId": "egy_b10", "bossZh": "禁典月神托特", "rarity": "legendary", "rarityZh": "传说", "elem": "sunder", "icon": "../assets/dd_atlases/atlas_eq_mediterranean_hades.webp#dd_tile=10x5:9,1", "stats": {"virtueBonus": 16, "stressResist": 18, "maxHp": 12}, "category": "weapon", "subTypeZh": "魔导书", "en_name": "Sovereign Tartarus Scepter", "regionEn": "Mediterranean Hades · River Styx"}, {"id": "mediterranean_hades_eq_21", "name": "淬炼地狱犬三首项·头盔", "region": "mediterranean_hades", "regionZh": "冥河神殿·地中海废土", "slot": "hat", "slotZh": "帽子", "dropSource": "elite", "bossId": null, "bossZh": null, "rarity": "epic", "rarityZh": "史诗", "elem": "sunder", "icon": "../assets/dd_atlases/atlas_eq_mediterranean_hades.webp#dd_tile=10x5:0,2", "stats": {"acc": 13, "stressResist": 12}, "category": "hat", "subTypeZh": "头盔", "en_name": "Stygian Helm", "regionEn": "Mediterranean Hades · River Styx"}, {"id": "mediterranean_hades_eq_22", "name": "禁断阿瑞斯血战盔·礼服", "region": "mediterranean_hades", "regionZh": "冥河神殿·地中海废土", "slot": "clothes", "slotZh": "衣服", "dropSource": "elite", "bossId": null, "bossZh": null, "rarity": "epic", "rarityZh": "史诗", "elem": "sunder", "icon": "../assets/dd_atlases/atlas_eq_mediterranean_hades.webp#dd_tile=10x5:1,2", "stats": {"maxHp": 16, "prot": 8}, "category": "clothes", "subTypeZh": "礼服", "en_name": "Tartarus Mail", "regionEn": "Mediterranean Hades · River Styx"}, {"id": "mediterranean_hades_eq_23", "name": "秘纹阿波菲斯蚀日·长裙裤", "region": "mediterranean_hades", "regionZh": "冥河神殿·地中海废土", "slot": "pants", "slotZh": "裤子", "dropSource": "elite", "bossId": null, "bossZh": null, "rarity": "epic", "rarityZh": "史诗", "elem": "sunder", "icon": "../assets/dd_atlases/atlas_eq_mediterranean_hades.webp#dd_tile=10x5:2,2", "stats": {"maxHp": 12, "dodge": 8}, "category": "pants", "subTypeZh": "长裙裤", "en_name": "Cerberus Greaves", "regionEn": "Mediterranean Hades · River Styx"}, {"id": "mediterranean_hades_eq_24", "name": "古神阿努比斯冥秤·轻履", "region": "mediterranean_hades", "regionZh": "冥河神殿·地中海废土", "slot": "shoes", "slotZh": "鞋子", "dropSource": "elite", "bossId": null, "bossZh": null, "rarity": "epic", "rarityZh": "史诗", "elem": "sunder", "icon": "../assets/dd_atlases/atlas_eq_mediterranean_hades.webp#dd_tile=10x5:3,2", "stats": {"spd": 3, "dodge": 9}, "category": "shoes", "subTypeZh": "轻履", "en_name": "Asphodel Sabatons", "regionEn": "Mediterranean Hades · River Styx"}, {"id": "mediterranean_hades_eq_25", "name": "禁断奥西里斯翡翠·手环", "region": "mediterranean_hades", "regionZh": "冥河神殿·地中海废土", "slot": "bracer", "slotZh": "护腕", "dropSource": "elite", "bossId": null, "bossZh": null, "rarity": "epic", "rarityZh": "史诗", "elem": "sunder", "icon": "../assets/dd_atlases/atlas_eq_mediterranean_hades.webp#dd_tile=10x5:4,2", "stats": {"crit": 7, "reactDmgPct": 16}, "category": "bracer", "subTypeZh": "手环", "en_name": "Thanatos Gauntlets", "regionEn": "Mediterranean Hades · River Styx"}, {"id": "mediterranean_hades_eq_26", "name": "染血拉黑日圆盘·指环", "region": "mediterranean_hades", "regionZh": "冥河神殿·地中海废土", "slot": "acc_l", "slotZh": "左饰品", "dropSource": "elite", "bossId": null, "bossZh": null, "rarity": "epic", "rarityZh": "史诗", "elem": "sunder", "icon": "../assets/dd_atlases/atlas_eq_mediterranean_hades.webp#dd_tile=10x5:5,2", "stats": {"reactDmgPct": 15, "crit": 5, "goldBonus": 10}, "category": "accessory", "subTypeZh": "指环", "en_name": "Gorgon Ring", "regionEn": "Mediterranean Hades · River Styx"}, {"id": "mediterranean_hades_eq_27", "name": "古神塞赫麦特狮血·挂饰", "region": "mediterranean_hades", "regionZh": "冥河神殿·地中海废土", "slot": "acc_r", "slotZh": "右饰品", "dropSource": "elite", "bossId": null, "bossZh": null, "rarity": "epic", "rarityZh": "史诗", "elem": "sunder", "icon": "../assets/dd_atlases/atlas_eq_mediterranean_hades.webp#dd_tile=10x5:6,2", "stats": {"stressResist": 14, "reactDmgPct": 13, "healPct": 10}, "category": "accessory", "subTypeZh": "挂饰", "en_name": "Hecate Talisman", "regionEn": "Mediterranean Hades · River Styx"}, {"id": "mediterranean_hades_eq_28", "name": "秘纹托特禁忌卷轴·秘典", "region": "mediterranean_hades", "regionZh": "冥河神殿·地中海废土", "slot": "weapon_l", "slotZh": "左手武器", "dropSource": "elite", "bossId": null, "bossZh": null, "rarity": "epic", "rarityZh": "史诗", "elem": "shock", "icon": "../assets/dd_atlases/atlas_eq_mediterranean_hades.webp#dd_tile=10x5:7,2", "stats": {"dmgPct": 19, "acc": 6}, "category": "weapon", "subTypeZh": "秘典", "en_name": "Elysian Cleaver", "regionEn": "Mediterranean Hades · River Styx"}, {"id": "mediterranean_hades_eq_29", "name": "秘纹青铜斯巴达矛·灵匕", "region": "mediterranean_hades", "regionZh": "冥河神殿·地中海废土", "slot": "weapon_r", "slotZh": "右手武器", "dropSource": "elite", "bossId": null, "bossZh": null, "rarity": "epic", "rarityZh": "史诗", "elem": "shock", "icon": "../assets/dd_atlases/atlas_eq_mediterranean_hades.webp#dd_tile=10x5:8,2", "stats": {"dmgPct": 13, "acc": 12}, "category": "weapon", "subTypeZh": "灵匕", "en_name": "Underworld Scepter", "regionEn": "Mediterranean Hades · River Styx"}, {"id": "mediterranean_hades_eq_30", "name": "禁断黄金弯刀科佩·礼帽", "region": "mediterranean_hades", "regionZh": "冥河神殿·地中海废土", "slot": "hat", "slotZh": "帽子", "dropSource": "elite", "bossId": null, "bossZh": null, "rarity": "epic", "rarityZh": "史诗", "elem": "shock", "icon": "../assets/dd_atlases/atlas_eq_mediterranean_hades.webp#dd_tile=10x5:9,2", "stats": {"acc": 13, "stressResist": 12}, "category": "hat", "subTypeZh": "礼帽", "en_name": "Acheron Mask", "regionEn": "Mediterranean Hades · River Styx"}, {"id": "mediterranean_hades_eq_31", "name": "染血安卡生命十字·风衣", "region": "mediterranean_hades", "regionZh": "冥河神殿·地中海废土", "slot": "clothes", "slotZh": "衣服", "dropSource": "elite", "bossId": null, "bossZh": null, "rarity": "epic", "rarityZh": "史诗", "elem": "shock", "icon": "../assets/dd_atlases/atlas_eq_mediterranean_hades.webp#dd_tile=10x5:0,3", "stats": {"maxHp": 16, "prot": 8}, "category": "clothes", "subTypeZh": "风衣", "en_name": "Charon Mantle", "regionEn": "Mediterranean Hades · River Styx"}, {"id": "mediterranean_hades_eq_32", "name": "古神卡诺匹斯圣罐·胫甲", "region": "mediterranean_hades", "regionZh": "冥河神殿·地中海废土", "slot": "pants", "slotZh": "裤子", "dropSource": "elite", "bossId": null, "bossZh": null, "rarity": "epic", "rarityZh": "史诗", "elem": "shock", "icon": "../assets/dd_atlases/atlas_eq_mediterranean_hades.webp#dd_tile=10x5:1,3", "stats": {"maxHp": 12, "dodge": 8}, "category": "pants", "subTypeZh": "胫甲", "en_name": "Chthonic Tassets", "regionEn": "Mediterranean Hades · River Styx"}, {"id": "mediterranean_hades_eq_33", "name": "淬炼圣甲虫护符·长靴", "region": "mediterranean_hades", "regionZh": "冥河神殿·地中海废土", "slot": "shoes", "slotZh": "鞋子", "dropSource": "elite", "bossId": null, "bossZh": null, "rarity": "epic", "rarityZh": "史诗", "elem": "shock", "icon": "../assets/dd_atlases/atlas_eq_mediterranean_hades.webp#dd_tile=10x5:2,3", "stats": {"spd": 3, "dodge": 9}, "category": "shoes", "subTypeZh": "长靴", "en_name": "Olympian Striders", "regionEn": "Mediterranean Hades · River Styx"}, {"id": "mediterranean_hades_eq_34", "name": "秘纹冥河渡魂灯·袖甲", "region": "mediterranean_hades", "regionZh": "冥河神殿·地中海废土", "slot": "bracer", "slotZh": "护腕", "dropSource": "elite", "bossId": null, "bossZh": null, "rarity": "epic", "rarityZh": "史诗", "elem": "shock", "icon": "../assets/dd_atlases/atlas_eq_mediterranean_hades.webp#dd_tile=10x5:3,3", "stats": {"crit": 7, "reactDmgPct": 16}, "category": "bracer", "subTypeZh": "袖甲", "en_name": "Hydra Cuffs", "regionEn": "Mediterranean Hades · River Styx"}, {"id": "mediterranean_hades_eq_35", "name": "禁断荷鲁斯之眼·耳坠", "region": "mediterranean_hades", "regionZh": "冥河神殿·地中海废土", "slot": "acc_c", "slotZh": "奇物护符", "dropSource": "elite", "bossId": null, "bossZh": null, "rarity": "epic", "rarityZh": "史诗", "elem": "shock", "icon": "../assets/dd_atlases/atlas_eq_mediterranean_hades.webp#dd_tile=10x5:4,3", "stats": {"reactDmgPct": 15, "crit": 5, "goldBonus": 10, "deathblowResist": 4}, "category": "accessory", "subTypeZh": "耳坠", "en_name": "Obsidian Crest", "regionEn": "Mediterranean Hades · River Styx"}, {"id": "mediterranean_hades_eq_36", "name": "荒原奇物·圣徽", "region": "mediterranean_hades", "regionZh": "冥河神殿·地中海废土", "slot": "acc_r", "slotZh": "右饰品", "dropSource": "normal", "bossId": null, "bossZh": null, "rarity": "rare", "rarityZh": "精良", "elem": "shock", "icon": "../assets/dd_atlases/atlas_eq_mediterranean_hades.webp#dd_tile=10x5:5,3", "stats": {"stressResist": 12, "reactDmgPct": 11, "healPct": 9}, "category": "accessory", "subTypeZh": "圣徽", "en_name": "Bronze Amulet", "regionEn": "Mediterranean Hades · River Styx"}, {"id": "mediterranean_hades_eq_37", "name": "荒原武器·战刃", "region": "mediterranean_hades", "regionZh": "冥河神殿·地中海废土", "slot": "weapon_l", "slotZh": "左手武器", "dropSource": "normal", "bossId": null, "bossZh": null, "rarity": "rare", "rarityZh": "精良", "elem": "burn", "icon": "../assets/dd_atlases/atlas_eq_mediterranean_hades.webp#dd_tile=10x5:6,3", "stats": {"dmgPct": 16, "acc": 5}, "category": "weapon", "subTypeZh": "战刃", "en_name": "Hoplite Blade", "regionEn": "Mediterranean Hades · River Styx"}, {"id": "mediterranean_hades_eq_38", "name": "行者防具·短刃", "region": "mediterranean_hades", "regionZh": "冥河神殿·地中海废土", "slot": "weapon_r", "slotZh": "右手武器", "dropSource": "normal", "bossId": null, "bossZh": null, "rarity": "rare", "rarityZh": "精良", "elem": "burn", "icon": "../assets/dd_atlases/atlas_eq_mediterranean_hades.webp#dd_tile=10x5:7,3", "stats": {"dmgPct": 11, "acc": 10}, "category": "weapon", "subTypeZh": "短刃", "en_name": "Ashen Dirk", "regionEn": "Mediterranean Hades · River Styx"}, {"id": "mediterranean_hades_eq_39", "name": "破损护符·帽冠", "region": "mediterranean_hades", "regionZh": "冥河神殿·地中海废土", "slot": "hat", "slotZh": "帽子", "dropSource": "normal", "bossId": null, "bossZh": null, "rarity": "rare", "rarityZh": "精良", "elem": "burn", "icon": "../assets/dd_atlases/atlas_eq_mediterranean_hades.webp#dd_tile=10x5:8,3", "stats": {"acc": 12, "stressResist": 10}, "category": "hat", "subTypeZh": "帽冠", "en_name": "Marble Hood", "regionEn": "Mediterranean Hades · River Styx"}, {"id": "mediterranean_hades_eq_40", "name": "荒原圣物·战袍", "region": "mediterranean_hades", "regionZh": "冥河神殿·地中海废土", "slot": "clothes", "slotZh": "衣服", "dropSource": "normal", "bossId": null, "bossZh": null, "rarity": "rare", "rarityZh": "精良", "elem": "burn", "icon": "../assets/dd_atlases/atlas_eq_mediterranean_hades.webp#dd_tile=10x5:9,3", "stats": {"maxHp": 14, "prot": 7}, "category": "clothes", "subTypeZh": "战袍", "en_name": "Olive Vestments", "regionEn": "Mediterranean Hades · River Styx"}, {"id": "mediterranean_hades_eq_41", "name": "青铜徽章·战裤", "region": "mediterranean_hades", "regionZh": "冥河神殿·地中海废土", "slot": "pants", "slotZh": "裤子", "dropSource": "normal", "bossId": null, "bossZh": null, "rarity": "rare", "rarityZh": "精良", "elem": "burn", "icon": "../assets/dd_atlases/atlas_eq_mediterranean_hades.webp#dd_tile=10x5:0,4", "stats": {"maxHp": 10, "dodge": 7}, "category": "pants", "subTypeZh": "战裤", "en_name": "Aegean Leggings", "regionEn": "Mediterranean Hades · River Styx"}, {"id": "mediterranean_hades_eq_42", "name": "行者奇物·战靴", "region": "mediterranean_hades", "regionZh": "冥河神殿·地中海废土", "slot": "shoes", "slotZh": "鞋子", "dropSource": "normal", "bossId": null, "bossZh": null, "rarity": "rare", "rarityZh": "精良", "elem": "burn", "icon": "../assets/dd_atlases/atlas_eq_mediterranean_hades.webp#dd_tile=10x5:1,4", "stats": {"spd": 3, "dodge": 8}, "category": "shoes", "subTypeZh": "战靴", "en_name": "Shade Treads", "regionEn": "Mediterranean Hades · River Styx"}, {"id": "mediterranean_hades_eq_43", "name": "青铜武器·护腕", "region": "mediterranean_hades", "regionZh": "冥河神殿·地中海废土", "slot": "bracer", "slotZh": "护腕", "dropSource": "normal", "bossId": null, "bossZh": null, "rarity": "rare", "rarityZh": "精良", "elem": "burn", "icon": "../assets/dd_atlases/atlas_eq_mediterranean_hades.webp#dd_tile=10x5:2,4", "stats": {"crit": 6, "reactDmgPct": 14}, "category": "bracer", "subTypeZh": "护腕", "en_name": "Ferryman Vambraces", "regionEn": "Mediterranean Hades · River Styx"}, {"id": "mediterranean_hades_eq_44", "name": "荒原防具·戒指", "region": "mediterranean_hades", "regionZh": "冥河神殿·地中海废土", "slot": "acc_l", "slotZh": "左饰品", "dropSource": "normal", "bossId": null, "bossZh": null, "rarity": "uncommon", "rarityZh": "优秀", "elem": "burn", "icon": "../assets/dd_atlases/atlas_eq_mediterranean_hades.webp#dd_tile=10x5:3,4", "stats": {"reactDmgPct": 11, "crit": 4, "goldBonus": 8}, "category": "accessory", "subTypeZh": "戒指", "en_name": "Laurel Band", "regionEn": "Mediterranean Hades · River Styx"}, {"id": "mediterranean_hades_eq_45", "name": "青铜护符·护符", "region": "mediterranean_hades", "regionZh": "冥河神殿·地中海废土", "slot": "acc_c", "slotZh": "奇物护符", "dropSource": "normal", "bossId": null, "bossZh": null, "rarity": "uncommon", "rarityZh": "优秀", "elem": "burn", "icon": "../assets/dd_atlases/atlas_eq_mediterranean_hades.webp#dd_tile=10x5:4,4", "stats": {"stressResist": 10, "reactDmgPct": 9, "healPct": 8, "deathblowResist": 4}, "category": "accessory", "subTypeZh": "护符", "en_name": "Hades Censer", "regionEn": "Mediterranean Hades · River Styx"}, {"id": "mediterranean_hades_eq_46", "name": "青铜圣物·长剑", "region": "mediterranean_hades", "regionZh": "冥河神殿·地中海废土", "slot": "weapon_l", "slotZh": "左手武器", "dropSource": "normal", "bossId": null, "bossZh": null, "rarity": "uncommon", "rarityZh": "优秀", "elem": "sunder", "icon": "../assets/dd_atlases/atlas_eq_mediterranean_hades.webp#dd_tile=10x5:5,4", "stats": {"dmgPct": 14, "acc": 5}, "category": "weapon", "subTypeZh": "长剑", "en_name": "Dusk Waraxe", "regionEn": "Mediterranean Hades · River Styx"}, {"id": "mediterranean_hades_eq_47", "name": "破损徽章·副手盾", "region": "mediterranean_hades", "regionZh": "冥河神殿·地中海废土", "slot": "weapon_r", "slotZh": "右手武器", "dropSource": "normal", "bossId": null, "bossZh": null, "rarity": "uncommon", "rarityZh": "优秀", "elem": "sunder", "icon": "../assets/dd_atlases/atlas_eq_mediterranean_hades.webp#dd_tile=10x5:6,4", "stats": {"dmgPct": 9, "acc": 10}, "category": "weapon", "subTypeZh": "副手盾", "en_name": "Crypt Dagger", "regionEn": "Mediterranean Hades · River Styx"}, {"id": "mediterranean_hades_eq_48", "name": "行者奇物·法师帽", "region": "mediterranean_hades", "regionZh": "冥河神殿·地中海废土", "slot": "hat", "slotZh": "帽子", "dropSource": "normal", "bossId": null, "bossZh": null, "rarity": "uncommon", "rarityZh": "优秀", "elem": "sunder", "icon": "../assets/dd_atlases/atlas_eq_mediterranean_hades.webp#dd_tile=10x5:7,4", "stats": {"acc": 10, "stressResist": 9}, "category": "hat", "subTypeZh": "法师帽", "en_name": "Sunken Cowl", "regionEn": "Mediterranean Hades · River Styx"}, {"id": "mediterranean_hades_eq_49", "name": "行者武器·胸甲", "region": "mediterranean_hades", "regionZh": "冥河神殿·地中海废土", "slot": "clothes", "slotZh": "衣服", "dropSource": "normal", "bossId": null, "bossZh": null, "rarity": "uncommon", "rarityZh": "优秀", "elem": "sunder", "icon": "../assets/dd_atlases/atlas_eq_mediterranean_hades.webp#dd_tile=10x5:8,4", "stats": {"maxHp": 12, "prot": 6}, "category": "clothes", "subTypeZh": "胸甲", "en_name": "Spearman Robe", "regionEn": "Mediterranean Hades · River Styx"}, {"id": "mediterranean_hades_eq_50", "name": "荒原防具·护腿", "region": "mediterranean_hades", "regionZh": "冥河神殿·地中海废土", "slot": "pants", "slotZh": "裤子", "dropSource": "normal", "bossId": null, "bossZh": null, "rarity": "uncommon", "rarityZh": "优秀", "elem": "sunder", "icon": "../assets/dd_atlases/atlas_eq_mediterranean_hades.webp#dd_tile=10x5:9,4", "stats": {"maxHp": 9, "dodge": 6}, "category": "pants", "subTypeZh": "护腿", "en_name": "Obol Trousers", "regionEn": "Mediterranean Hades · River Styx"}, {"id": "ancient_cradle_eq_01", "name": "十首魔王·战刃", "region": "ancient_cradle", "regionZh": "两河圣域·须弥魔狱", "slot": "weapon_l", "slotZh": "左手武器", "dropSource": "boss", "bossId": "ind_b01", "bossZh": "十首魔王罗波那", "rarity": "mythic", "rarityZh": "神话", "elem": "void", "icon": "../assets/dd_atlases/atlas_eq_ancient_cradle.webp#dd_tile=10x5:0,0", "stats": {"dmgPct": 32, "armorPen": 31, "acc": 17, "dodge": -8}, "category": "weapon", "subTypeZh": "战刃", "en_name": "Ancestral Pharaoh Cleaver", "regionEn": "Ancient Cradle · Solar Ziggurat"}, {"id": "ancient_cradle_eq_02", "name": "水牛魔皇·短刃", "region": "ancient_cradle", "regionZh": "两河圣域·须弥魔狱", "slot": "weapon_r", "slotZh": "右手武器", "dropSource": "boss", "bossId": "ind_b02", "bossZh": "水牛魔皇摩希沙修罗", "rarity": "mythic", "rarityZh": "神话", "elem": "void", "icon": "../assets/dd_atlases/atlas_eq_ancient_cradle.webp#dd_tile=10x5:1,0", "stats": {"healPct": 37, "virtueBonus": 23, "skillHaste": 21, "dmgPct": -8}, "category": "weapon", "subTypeZh": "短刃", "en_name": "Ancestral Asura Dagger", "regionEn": "Ancient Cradle · Solar Ziggurat"}, {"id": "ancient_cradle_eq_03", "name": "旱灾雷龙·帽冠", "region": "ancient_cradle", "regionZh": "两河圣域·须弥魔狱", "slot": "hat", "slotZh": "帽子", "dropSource": "boss", "bossId": "ind_b03", "bossZh": "旱灾雷龙王弗栗多", "rarity": "mythic", "rarityZh": "神话", "elem": "void", "icon": "../assets/dd_atlases/atlas_eq_ancient_cradle.webp#dd_tile=10x5:2,0", "stats": {"prot": 25, "maxHp": 24, "res_burn": 33, "spd": -3}, "category": "hat", "subTypeZh": "帽冠", "en_name": "Ancestral Ishtar Cowl", "regionEn": "Ancient Cradle · Solar Ziggurat"}, {"id": "ancient_cradle_eq_04", "name": "毁灭黑母·战袍", "region": "ancient_cradle", "regionZh": "两河圣域·须弥魔狱", "slot": "clothes", "slotZh": "衣服", "dropSource": "boss", "bossId": "ind_b04", "bossZh": "毁灭黑母迦梨", "rarity": "mythic", "rarityZh": "神话", "elem": "void", "icon": "../assets/dd_atlases/atlas_eq_ancient_cradle.webp#dd_tile=10x5:3,0", "stats": {"dmgPct": 26, "critDmg": 35, "statusPotency": 20, "stressTakenPct": 19}, "category": "clothes", "subTypeZh": "战袍", "en_name": "Ancestral Sunborn Mail", "regionEn": "Ancient Cradle · Solar Ziggurat"}, {"id": "ancient_cradle_eq_05", "name": "阎摩冥界·战裤", "region": "ancient_cradle", "regionZh": "两河圣域·须弥魔狱", "slot": "pants", "slotZh": "裤子", "dropSource": "boss", "bossId": "ind_b05", "bossZh": "阎摩冥界死神", "rarity": "mythic", "rarityZh": "神话", "elem": "void", "icon": "../assets/dd_atlases/atlas_eq_ancient_cradle.webp#dd_tile=10x5:4,0", "stats": {"prot": 20, "healPct": 27, "res_debuff": 31, "spd": -2}, "category": "pants", "subTypeZh": "战裤", "en_name": "Ancestral Anubis Leggings", "regionEn": "Ancient Cradle · Solar Ziggurat"}, {"id": "ancient_cradle_eq_06", "name": "蚀日魔首·战靴", "region": "ancient_cradle", "regionZh": "两河圣域·须弥魔狱", "slot": "shoes", "slotZh": "鞋子", "dropSource": "boss", "bossId": "ind_b06", "bossZh": "蚀日魔首罗睺", "rarity": "mythic", "rarityZh": "神话", "elem": "void", "icon": "../assets/dd_atlases/atlas_eq_ancient_cradle.webp#dd_tile=10x5:5,0", "stats": {"spd": 4, "acc": 12, "skillHaste": 32, "maxHp": -8}, "category": "shoes", "subTypeZh": "战靴", "en_name": "Ziggurat Golden Chalice", "regionEn": "Ancient Cradle · Solar Ziggurat"}, {"id": "ancient_cradle_eq_07", "name": "彗尾暗蛇·护腕", "region": "ancient_cradle", "regionZh": "两河圣域·须弥魔狱", "slot": "bracer", "slotZh": "护腕", "dropSource": "boss", "bossId": "ind_b07", "bossZh": "彗尾暗蛇计都", "rarity": "mythic", "rarityZh": "神话", "elem": "void", "icon": "../assets/dd_atlases/atlas_eq_ancient_cradle.webp#dd_tile=10x5:6,0", "stats": {"riposteBonus": 31, "armorPen": 25, "prot": 16, "dodge": -7}, "category": "bracer", "subTypeZh": "护腕", "en_name": "Solar Pharaoh's Scepter", "regionEn": "Ancient Cradle · Solar Ziggurat"}, {"id": "ancient_cradle_eq_08", "name": "黄金阿修·戒指", "region": "ancient_cradle", "regionZh": "两河圣域·须弥魔狱", "slot": "acc_l", "slotZh": "左饰品", "dropSource": "boss", "bossId": "ind_b08", "bossZh": "黄金阿修罗王金床", "rarity": "mythic", "rarityZh": "神话", "elem": "void", "icon": "../assets/dd_atlases/atlas_eq_ancient_cradle.webp#dd_tile=10x5:7,0", "stats": {"virtueBonus": 26, "stressResist": 29, "healPct": 23, "crit": -4}, "category": "accessory", "subTypeZh": "戒指", "en_name": "Ancestral Pharaoh Band", "regionEn": "Ancient Cradle · Solar Ziggurat"}, {"id": "ancient_cradle_eq_09", "name": "沉睡巨魔·护符", "region": "ancient_cradle", "regionZh": "两河圣域·须弥魔狱", "slot": "acc_r", "slotZh": "右饰品", "dropSource": "boss", "bossId": "ind_b09", "bossZh": "沉睡巨魔昆巴卡纳", "rarity": "mythic", "rarityZh": "神话", "elem": "void", "icon": "../assets/dd_atlases/atlas_eq_ancient_cradle.webp#dd_tile=10x5:8,0", "stats": {"reactDmgPct": 33, "procRate": 22, "bonusVsMarked": 25, "prot": -6}, "category": "accessory", "subTypeZh": "护符", "en_name": "Ancestral Asura Charm", "regionEn": "Ancient Cradle · Solar Ziggurat"}, {"id": "ancient_cradle_eq_10", "name": "七首蛇神·长剑", "region": "ancient_cradle", "regionZh": "两河圣域·须弥魔狱", "slot": "weapon_l", "slotZh": "左手武器", "dropSource": "boss", "bossId": "ind_b10", "bossZh": "七首蛇神王婆苏吉", "rarity": "mythic", "rarityZh": "神话", "elem": "burn", "icon": "../assets/dd_atlases/atlas_eq_ancient_cradle.webp#dd_tile=10x5:9,0", "stats": {"deathblowResist": 25, "maxHp": 23, "virtueBonus": 20, "spd": -2}, "category": "weapon", "subTypeZh": "长剑", "en_name": "Ancestral Ishtar Halberd", "regionEn": "Ancient Cradle · Solar Ziggurat"}, {"id": "ancient_cradle_eq_11", "name": "失落罗睺蚀日颚·副手盾", "region": "ancient_cradle", "regionZh": "两河圣域·须弥魔狱", "slot": "weapon_r", "slotZh": "右手武器", "dropSource": "boss", "bossId": "sum_b01", "bossZh": "太古混沌母神提亚马特", "rarity": "legendary", "rarityZh": "传说", "elem": "burn", "icon": "../assets/dd_atlases/atlas_eq_ancient_cradle.webp#dd_tile=10x5:0,1", "stats": {"dmgPct": 22, "armorPen": 20, "res_burn": 22, "dodge": -6}, "category": "weapon", "subTypeZh": "副手盾", "en_name": "Sovereign Sunborn Dirk", "regionEn": "Ancient Cradle · Solar Ziggurat"}, {"id": "ancient_cradle_eq_12", "name": "失落婆苏吉七首玉·法师帽", "region": "ancient_cradle", "regionZh": "两河圣域·须弥魔狱", "slot": "hat", "slotZh": "帽子", "dropSource": "boss", "bossId": "sum_b02", "bossZh": "天命篡夺者金固", "rarity": "legendary", "rarityZh": "传说", "elem": "burn", "icon": "../assets/dd_atlases/atlas_eq_ancient_cradle.webp#dd_tile=10x5:1,1", "stats": {"statusPotency": 26, "reactDmgPct": 22, "acc": 8, "maxHp": -6}, "category": "hat", "subTypeZh": "法师帽", "en_name": "Sovereign Anubis Hood", "regionEn": "Ancient Cradle · Solar Ziggurat"}, {"id": "ancient_cradle_eq_13", "name": "失落昆巴卡纳巨钟·胸甲", "region": "ancient_cradle", "regionZh": "两河圣域·须弥魔狱", "slot": "clothes", "slotZh": "衣服", "dropSource": "boss", "bossId": "sum_b03", "bossZh": "库尔冥界女王埃列什基伽勒", "rarity": "legendary", "rarityZh": "传说", "elem": "burn", "icon": "../assets/dd_atlases/atlas_eq_ancient_cradle.webp#dd_tile=10x5:2,1", "stats": {"prot": 16, "maxHp": 16, "res_stun": 24}, "category": "clothes", "subTypeZh": "胸甲", "en_name": "Stele Bronze Pauldrons", "regionEn": "Ancient Cradle · Solar Ziggurat"}, {"id": "ancient_cradle_eq_14", "name": "失落金刚杵雷霆杖·护腿", "region": "ancient_cradle", "regionZh": "两河圣域·须弥魔狱", "slot": "pants", "slotZh": "裤子", "dropSource": "boss", "bossId": "sum_b04", "bossZh": "瘟疫与冥战神内尔伽勒", "rarity": "legendary", "rarityZh": "传说", "elem": "burn", "icon": "../assets/dd_atlases/atlas_eq_ancient_cradle.webp#dd_tile=10x5:3,1", "stats": {"healPct": 24, "stressResist": 18, "res_blight": 22, "dmgPct": -6}, "category": "pants", "subTypeZh": "护腿", "en_name": "Sovereign Pharaoh Cuisses", "regionEn": "Ancient Cradle · Solar Ziggurat"}, {"id": "ancient_cradle_eq_15", "name": "失落青金石楔形板·疾风靴", "region": "ancient_cradle", "regionZh": "两河圣域·须弥魔狱", "slot": "shoes", "slotZh": "鞋子", "dropSource": "boss", "bossId": "sum_b05", "bossZh": "堕落巴比伦主神马尔杜克", "rarity": "legendary", "rarityZh": "传说", "elem": "burn", "icon": "../assets/dd_atlases/atlas_eq_ancient_cradle.webp#dd_tile=10x5:4,1", "stats": {"spd": 3, "skillHaste": 16, "dodge": 10, "prot": -5}, "category": "shoes", "subTypeZh": "疾风靴", "en_name": "Babylonian Astrolabe", "regionEn": "Ancient Cradle · Solar Ziggurat"}, {"id": "ancient_cradle_eq_16", "name": "失落黄金战轮查克·符文臂甲", "region": "ancient_cradle", "regionZh": "两河圣域·须弥魔狱", "slot": "bracer", "slotZh": "护腕", "dropSource": "boss", "bossId": "sum_b06", "bossZh": "堕落战争女神伊什塔尔", "rarity": "legendary", "rarityZh": "传说", "elem": "burn", "icon": "../assets/dd_atlases/atlas_eq_ancient_cradle.webp#dd_tile=10x5:5,1", "stats": {"crit": 12, "bonusVsMarked": 22, "executeBonus": 18, "stressTakenPct": 10}, "category": "bracer", "subTypeZh": "符文臂甲", "en_name": "Asura's Karmic Chakram", "regionEn": "Ancient Cradle · Solar Ziggurat"}, {"id": "ancient_cradle_eq_17", "name": "失落翼牛拉玛苏盔·耳环", "region": "ancient_cradle", "regionZh": "两河圣域·须弥魔狱", "slot": "acc_c", "slotZh": "奇物护符", "dropSource": "boss", "bossId": "sum_b07", "bossZh": "风暴暴君恩利尔", "rarity": "legendary", "rarityZh": "传说", "elem": "burn", "icon": "../assets/dd_atlases/atlas_eq_ancient_cradle.webp#dd_tile=10x5:6,1", "stats": {"riposteBonus": 22, "maxHp": 14, "acc": 9, "spd": -2}, "category": "accessory", "subTypeZh": "耳环", "en_name": "Golden Scarab Signet", "regionEn": "Ancient Cradle · Solar Ziggurat"}, {"id": "ancient_cradle_eq_18", "name": "失落那伽毒蛇匕·吊坠", "region": "ancient_cradle", "regionZh": "两河圣域·须弥魔狱", "slot": "acc_r", "slotZh": "右饰品", "dropSource": "boss", "bossId": "sum_b08", "bossZh": "星角天之公牛古伽兰那", "rarity": "legendary", "rarityZh": "传说", "elem": "burn", "icon": "../assets/dd_atlases/atlas_eq_ancient_cradle.webp#dd_tile=10x5:7,1", "stats": {"critDmg": 28, "dmgPct": 20, "procRate": 12, "dodge": -7}, "category": "accessory", "subTypeZh": "吊坠", "en_name": "Sovereign Asura Charm", "regionEn": "Ancient Cradle · Solar Ziggurat"}, {"id": "ancient_cradle_eq_19", "name": "失落黑曜莲花圣物·法杖", "region": "ancient_cradle", "regionZh": "两河圣域·须弥魔狱", "slot": "weapon_l", "slotZh": "左手武器", "dropSource": "boss", "bossId": "sum_b09", "bossZh": "深渊始祖神阿普苏", "rarity": "legendary", "rarityZh": "传说", "elem": "poison", "icon": "../assets/dd_atlases/atlas_eq_ancient_cradle.webp#dd_tile=10x5:8,1", "stats": {"virtueBonus": 18, "healPct": 20, "deathblowResist": 12}, "category": "weapon", "subTypeZh": "法杖", "en_name": "Sovereign Ishtar Halberd", "regionEn": "Ancient Cradle · Solar Ziggurat"}, {"id": "ancient_cradle_eq_20", "name": "失落业火青铜鼎·魔导书", "region": "ancient_cradle", "regionZh": "两河圣域·须弥魔狱", "slot": "weapon_r", "slotZh": "右手武器", "dropSource": "boss", "bossId": "sum_b10", "bossZh": "杉木林古神胡姆巴巴", "rarity": "legendary", "rarityZh": "传说", "elem": "poison", "icon": "../assets/dd_atlases/atlas_eq_ancient_cradle.webp#dd_tile=10x5:9,1", "stats": {"lowLightDmg": 20, "armorPen": 18, "crit": 10, "stressResist": -12}, "category": "weapon", "subTypeZh": "魔导书", "en_name": "Sovereign Sunborn Dirk 2", "regionEn": "Ancient Cradle · Solar Ziggurat"}, {"id": "ancient_cradle_eq_21", "name": "古神伊什塔尔红星·头盔", "region": "ancient_cradle", "regionZh": "两河圣域·须弥魔狱", "slot": "hat", "slotZh": "帽子", "dropSource": "elite", "bossId": null, "bossZh": null, "rarity": "epic", "rarityZh": "史诗", "elem": "poison", "icon": "../assets/dd_atlases/atlas_eq_ancient_cradle.webp#dd_tile=10x5:0,2", "stats": {"acc": 13, "stressResist": 12}, "category": "hat", "subTypeZh": "头盔", "en_name": "Ziggurat Helm", "regionEn": "Ancient Cradle · Solar Ziggurat"}, {"id": "ancient_cradle_eq_22", "name": "秘纹罗波那十首面·礼服", "region": "ancient_cradle", "regionZh": "两河圣域·须弥魔狱", "slot": "clothes", "slotZh": "衣服", "dropSource": "elite", "bossId": null, "bossZh": null, "rarity": "epic", "rarityZh": "史诗", "elem": "poison", "icon": "../assets/dd_atlases/atlas_eq_ancient_cradle.webp#dd_tile=10x5:1,2", "stats": {"maxHp": 16, "prot": 8}, "category": "clothes", "subTypeZh": "礼服", "en_name": "Pharaoh Mail", "regionEn": "Ancient Cradle · Solar Ziggurat"}, {"id": "ancient_cradle_eq_23", "name": "秘纹摩希沙铁牛角·长裙裤", "region": "ancient_cradle", "regionZh": "两河圣域·须弥魔狱", "slot": "pants", "slotZh": "裤子", "dropSource": "elite", "bossId": null, "bossZh": null, "rarity": "epic", "rarityZh": "史诗", "elem": "poison", "icon": "../assets/dd_atlases/atlas_eq_ancient_cradle.webp#dd_tile=10x5:2,2", "stats": {"maxHp": 12, "dodge": 8}, "category": "pants", "subTypeZh": "长裙裤", "en_name": "Solaris Greaves", "regionEn": "Ancient Cradle · Solar Ziggurat"}, {"id": "ancient_cradle_eq_24", "name": "禁断迦梨骷髅花环·轻履", "region": "ancient_cradle", "regionZh": "两河圣域·须弥魔狱", "slot": "shoes", "slotZh": "鞋子", "dropSource": "elite", "bossId": null, "bossZh": null, "rarity": "epic", "rarityZh": "史诗", "elem": "poison", "icon": "../assets/dd_atlases/atlas_eq_ancient_cradle.webp#dd_tile=10x5:3,2", "stats": {"spd": 3, "dodge": 9}, "category": "shoes", "subTypeZh": "轻履", "en_name": "Marduk Sabatons", "regionEn": "Ancient Cradle · Solar Ziggurat"}, {"id": "ancient_cradle_eq_25", "name": "禁断阎摩索命绳·手环", "region": "ancient_cradle", "regionZh": "两河圣域·须弥魔狱", "slot": "bracer", "slotZh": "护腕", "dropSource": "elite", "bossId": null, "bossZh": null, "rarity": "epic", "rarityZh": "史诗", "elem": "poison", "icon": "../assets/dd_atlases/atlas_eq_ancient_cradle.webp#dd_tile=10x5:4,2", "stats": {"crit": 7, "reactDmgPct": 16}, "category": "bracer", "subTypeZh": "手环", "en_name": "Asura Gauntlets", "regionEn": "Ancient Cradle · Solar Ziggurat"}, {"id": "ancient_cradle_eq_26", "name": "秘纹罗睺蚀日颚·指环", "region": "ancient_cradle", "regionZh": "两河圣域·须弥魔狱", "slot": "acc_l", "slotZh": "左饰品", "dropSource": "elite", "bossId": null, "bossZh": null, "rarity": "epic", "rarityZh": "史诗", "elem": "poison", "icon": "../assets/dd_atlases/atlas_eq_ancient_cradle.webp#dd_tile=10x5:5,2", "stats": {"reactDmgPct": 15, "crit": 5, "goldBonus": 10}, "category": "accessory", "subTypeZh": "指环", "en_name": "Babylonian Ring", "regionEn": "Ancient Cradle · Solar Ziggurat"}, {"id": "ancient_cradle_eq_27", "name": "染血婆苏吉七首玉·挂饰", "region": "ancient_cradle", "regionZh": "两河圣域·须弥魔狱", "slot": "acc_c", "slotZh": "奇物护符", "dropSource": "elite", "bossId": null, "bossZh": null, "rarity": "epic", "rarityZh": "史诗", "elem": "poison", "icon": "../assets/dd_atlases/atlas_eq_ancient_cradle.webp#dd_tile=10x5:6,2", "stats": {"stressResist": 14, "reactDmgPct": 13, "healPct": 10, "deathblowResist": 4}, "category": "accessory", "subTypeZh": "挂饰", "en_name": "Gilgamesh Lantern", "regionEn": "Ancient Cradle · Solar Ziggurat"}, {"id": "ancient_cradle_eq_28", "name": "禁断昆巴卡纳巨钟·秘典", "region": "ancient_cradle", "regionZh": "两河圣域·须弥魔狱", "slot": "weapon_l", "slotZh": "左手武器", "dropSource": "elite", "bossId": null, "bossZh": null, "rarity": "epic", "rarityZh": "史诗", "elem": "void", "icon": "../assets/dd_atlases/atlas_eq_ancient_cradle.webp#dd_tile=10x5:7,2", "stats": {"dmgPct": 19, "acc": 6}, "category": "weapon", "subTypeZh": "秘典", "en_name": "Ishtar Cleaver", "regionEn": "Ancient Cradle · Solar Ziggurat"}, {"id": "ancient_cradle_eq_29", "name": "淬炼金刚杵雷霆杖·灵匕", "region": "ancient_cradle", "regionZh": "两河圣域·须弥魔狱", "slot": "weapon_r", "slotZh": "右手武器", "dropSource": "elite", "bossId": null, "bossZh": null, "rarity": "epic", "rarityZh": "史诗", "elem": "void", "icon": "../assets/dd_atlases/atlas_eq_ancient_cradle.webp#dd_tile=10x5:8,2", "stats": {"dmgPct": 13, "acc": 12}, "category": "weapon", "subTypeZh": "灵匕", "en_name": "Sovereign Scepter", "regionEn": "Ancient Cradle · Solar Ziggurat"}, {"id": "ancient_cradle_eq_30", "name": "淬炼青金石楔形板·礼帽", "region": "ancient_cradle", "regionZh": "两河圣域·须弥魔狱", "slot": "hat", "slotZh": "帽子", "dropSource": "elite", "bossId": null, "bossZh": null, "rarity": "epic", "rarityZh": "史诗", "elem": "void", "icon": "../assets/dd_atlases/atlas_eq_ancient_cradle.webp#dd_tile=10x5:9,2", "stats": {"acc": 13, "stressResist": 12}, "category": "hat", "subTypeZh": "礼帽", "en_name": "Sandstorm Mask", "regionEn": "Ancient Cradle · Solar Ziggurat"}, {"id": "ancient_cradle_eq_31", "name": "秘纹黄金战轮查克·风衣", "region": "ancient_cradle", "regionZh": "两河圣域·须弥魔狱", "slot": "clothes", "slotZh": "衣服", "dropSource": "elite", "bossId": null, "bossZh": null, "rarity": "epic", "rarityZh": "史诗", "elem": "void", "icon": "../assets/dd_atlases/atlas_eq_ancient_cradle.webp#dd_tile=10x5:0,3", "stats": {"maxHp": 16, "prot": 8}, "category": "clothes", "subTypeZh": "风衣", "en_name": "Sunborn Mantle", "regionEn": "Ancient Cradle · Solar Ziggurat"}, {"id": "ancient_cradle_eq_32", "name": "古神翼牛拉玛苏盔·胫甲", "region": "ancient_cradle", "regionZh": "两河圣域·须弥魔狱", "slot": "pants", "slotZh": "裤子", "dropSource": "elite", "bossId": null, "bossZh": null, "rarity": "epic", "rarityZh": "史诗", "elem": "void", "icon": "../assets/dd_atlases/atlas_eq_ancient_cradle.webp#dd_tile=10x5:1,3", "stats": {"maxHp": 12, "dodge": 8}, "category": "pants", "subTypeZh": "胫甲", "en_name": "Obelisk Tassets", "regionEn": "Ancient Cradle · Solar Ziggurat"}, {"id": "ancient_cradle_eq_33", "name": "染血那伽毒蛇匕·长靴", "region": "ancient_cradle", "regionZh": "两河圣域·须弥魔狱", "slot": "shoes", "slotZh": "鞋子", "dropSource": "elite", "bossId": null, "bossZh": null, "rarity": "epic", "rarityZh": "史诗", "elem": "void", "icon": "../assets/dd_atlases/atlas_eq_ancient_cradle.webp#dd_tile=10x5:2,3", "stats": {"spd": 3, "dodge": 9}, "category": "shoes", "subTypeZh": "长靴", "en_name": "Scarab Striders", "regionEn": "Ancient Cradle · Solar Ziggurat"}, {"id": "ancient_cradle_eq_34", "name": "古神黑曜莲花圣物·袖甲", "region": "ancient_cradle", "regionZh": "两河圣域·须弥魔狱", "slot": "bracer", "slotZh": "护腕", "dropSource": "elite", "bossId": null, "bossZh": null, "rarity": "epic", "rarityZh": "史诗", "elem": "void", "icon": "../assets/dd_atlases/atlas_eq_ancient_cradle.webp#dd_tile=10x5:3,3", "stats": {"crit": 7, "reactDmgPct": 16}, "category": "bracer", "subTypeZh": "袖甲", "en_name": "Anubis Cuffs", "regionEn": "Ancient Cradle · Solar Ziggurat"}, {"id": "ancient_cradle_eq_35", "name": "古神业火青铜鼎·耳坠", "region": "ancient_cradle", "regionZh": "两河圣域·须弥魔狱", "slot": "acc_l", "slotZh": "左饰品", "dropSource": "elite", "bossId": null, "bossZh": null, "rarity": "epic", "rarityZh": "史诗", "elem": "void", "icon": "../assets/dd_atlases/atlas_eq_ancient_cradle.webp#dd_tile=10x5:4,3", "stats": {"reactDmgPct": 15, "crit": 5, "goldBonus": 10}, "category": "accessory", "subTypeZh": "耳坠", "en_name": "Karmic Seal", "regionEn": "Ancient Cradle · Solar Ziggurat"}, {"id": "ancient_cradle_eq_36", "name": "古旧奇物·圣徽", "region": "ancient_cradle", "regionZh": "两河圣域·须弥魔狱", "slot": "acc_r", "slotZh": "右饰品", "dropSource": "normal", "bossId": null, "bossZh": null, "rarity": "rare", "rarityZh": "精良", "elem": "void", "icon": "../assets/dd_atlases/atlas_eq_ancient_cradle.webp#dd_tile=10x5:5,3", "stats": {"stressResist": 12, "reactDmgPct": 11, "healPct": 9}, "category": "accessory", "subTypeZh": "圣徽", "en_name": "Sandstone Amulet", "regionEn": "Ancient Cradle · Solar Ziggurat"}, {"id": "ancient_cradle_eq_37", "name": "青铜武器·战刃", "region": "ancient_cradle", "regionZh": "两河圣域·须弥魔狱", "slot": "weapon_l", "slotZh": "左手武器", "dropSource": "normal", "bossId": null, "bossZh": null, "rarity": "rare", "rarityZh": "精良", "elem": "burn", "icon": "../assets/dd_atlases/atlas_eq_ancient_cradle.webp#dd_tile=10x5:6,3", "stats": {"dmgPct": 16, "acc": 5}, "category": "weapon", "subTypeZh": "战刃", "en_name": "Gilded Blade", "regionEn": "Ancient Cradle · Solar Ziggurat"}, {"id": "ancient_cradle_eq_38", "name": "行者防具·短刃", "region": "ancient_cradle", "regionZh": "两河圣域·须弥魔狱", "slot": "weapon_r", "slotZh": "右手武器", "dropSource": "normal", "bossId": null, "bossZh": null, "rarity": "rare", "rarityZh": "精良", "elem": "burn", "icon": "../assets/dd_atlases/atlas_eq_ancient_cradle.webp#dd_tile=10x5:7,3", "stats": {"dmgPct": 11, "acc": 10}, "category": "weapon", "subTypeZh": "短刃", "en_name": "Temple Dirk", "regionEn": "Ancient Cradle · Solar Ziggurat"}, {"id": "ancient_cradle_eq_39", "name": "破损护符·帽冠", "region": "ancient_cradle", "regionZh": "两河圣域·须弥魔狱", "slot": "hat", "slotZh": "帽子", "dropSource": "normal", "bossId": null, "bossZh": null, "rarity": "rare", "rarityZh": "精良", "elem": "burn", "icon": "../assets/dd_atlases/atlas_eq_ancient_cradle.webp#dd_tile=10x5:8,3", "stats": {"acc": 12, "stressResist": 10}, "category": "hat", "subTypeZh": "帽冠", "en_name": "Scribe Hood", "regionEn": "Ancient Cradle · Solar Ziggurat"}, {"id": "ancient_cradle_eq_40", "name": "破损圣物·战袍", "region": "ancient_cradle", "regionZh": "两河圣域·须弥魔狱", "slot": "clothes", "slotZh": "衣服", "dropSource": "normal", "bossId": null, "bossZh": null, "rarity": "rare", "rarityZh": "精良", "elem": "burn", "icon": "../assets/dd_atlases/atlas_eq_ancient_cradle.webp#dd_tile=10x5:9,3", "stats": {"maxHp": 14, "prot": 7}, "category": "clothes", "subTypeZh": "战袍", "en_name": "Desert Vestments", "regionEn": "Ancient Cradle · Solar Ziggurat"}, {"id": "ancient_cradle_eq_41", "name": "古旧徽章·战裤", "region": "ancient_cradle", "regionZh": "两河圣域·须弥魔狱", "slot": "pants", "slotZh": "裤子", "dropSource": "normal", "bossId": null, "bossZh": null, "rarity": "rare", "rarityZh": "精良", "elem": "burn", "icon": "../assets/dd_atlases/atlas_eq_ancient_cradle.webp#dd_tile=10x5:0,4", "stats": {"maxHp": 10, "dodge": 7}, "category": "pants", "subTypeZh": "战裤", "en_name": "Copper Leggings", "regionEn": "Ancient Cradle · Solar Ziggurat"}, {"id": "ancient_cradle_eq_42", "name": "青铜奇物·战靴", "region": "ancient_cradle", "regionZh": "两河圣域·须弥魔狱", "slot": "shoes", "slotZh": "鞋子", "dropSource": "normal", "bossId": null, "bossZh": null, "rarity": "rare", "rarityZh": "精良", "elem": "burn", "icon": "../assets/dd_atlases/atlas_eq_ancient_cradle.webp#dd_tile=10x5:1,4", "stats": {"spd": 3, "dodge": 8}, "category": "shoes", "subTypeZh": "战靴", "en_name": "Stele Treads", "regionEn": "Ancient Cradle · Solar Ziggurat"}, {"id": "ancient_cradle_eq_43", "name": "破损武器·护腕", "region": "ancient_cradle", "regionZh": "两河圣域·须弥魔狱", "slot": "bracer", "slotZh": "护腕", "dropSource": "normal", "bossId": null, "bossZh": null, "rarity": "rare", "rarityZh": "精良", "elem": "burn", "icon": "../assets/dd_atlases/atlas_eq_ancient_cradle.webp#dd_tile=10x5:2,4", "stats": {"crit": 6, "reactDmgPct": 14}, "category": "bracer", "subTypeZh": "护腕", "en_name": "Oasis Vambraces", "regionEn": "Ancient Cradle · Solar Ziggurat"}, {"id": "ancient_cradle_eq_44", "name": "古旧防具·戒指", "region": "ancient_cradle", "regionZh": "两河圣域·须弥魔狱", "slot": "acc_c", "slotZh": "奇物护符", "dropSource": "normal", "bossId": null, "bossZh": null, "rarity": "uncommon", "rarityZh": "优秀", "elem": "burn", "icon": "../assets/dd_atlases/atlas_eq_ancient_cradle.webp#dd_tile=10x5:3,4", "stats": {"reactDmgPct": 11, "crit": 4, "goldBonus": 8, "deathblowResist": 4}, "category": "accessory", "subTypeZh": "戒指", "en_name": "Sunlit Lantern", "regionEn": "Ancient Cradle · Solar Ziggurat"}, {"id": "ancient_cradle_eq_45", "name": "古旧护符·护符", "region": "ancient_cradle", "regionZh": "两河圣域·须弥魔狱", "slot": "acc_r", "slotZh": "右饰品", "dropSource": "normal", "bossId": null, "bossZh": null, "rarity": "uncommon", "rarityZh": "优秀", "elem": "burn", "icon": "../assets/dd_atlases/atlas_eq_ancient_cradle.webp#dd_tile=10x5:4,4", "stats": {"stressResist": 10, "reactDmgPct": 9, "healPct": 8}, "category": "accessory", "subTypeZh": "护符", "en_name": "Nomad Charm", "regionEn": "Ancient Cradle · Solar Ziggurat"}, {"id": "ancient_cradle_eq_46", "name": "破损圣物·长剑", "region": "ancient_cradle", "regionZh": "两河圣域·须弥魔狱", "slot": "weapon_l", "slotZh": "左手武器", "dropSource": "normal", "bossId": null, "bossZh": null, "rarity": "uncommon", "rarityZh": "优秀", "elem": "poison", "icon": "../assets/dd_atlases/atlas_eq_ancient_cradle.webp#dd_tile=10x5:5,4", "stats": {"dmgPct": 14, "acc": 5}, "category": "weapon", "subTypeZh": "长剑", "en_name": "Lapis Waraxe", "regionEn": "Ancient Cradle · Solar Ziggurat"}, {"id": "ancient_cradle_eq_47", "name": "青铜徽章·副手盾", "region": "ancient_cradle", "regionZh": "两河圣域·须弥魔狱", "slot": "weapon_r", "slotZh": "右手武器", "dropSource": "normal", "bossId": null, "bossZh": null, "rarity": "uncommon", "rarityZh": "优秀", "elem": "poison", "icon": "../assets/dd_atlases/atlas_eq_ancient_cradle.webp#dd_tile=10x5:6,4", "stats": {"dmgPct": 9, "acc": 10}, "category": "weapon", "subTypeZh": "副手盾", "en_name": "Clay Dagger", "regionEn": "Ancient Cradle · Solar Ziggurat"}, {"id": "ancient_cradle_eq_48", "name": "破损奇物·法师帽", "region": "ancient_cradle", "regionZh": "两河圣域·须弥魔狱", "slot": "hat", "slotZh": "帽子", "dropSource": "normal", "bossId": null, "bossZh": null, "rarity": "uncommon", "rarityZh": "优秀", "elem": "poison", "icon": "../assets/dd_atlases/atlas_eq_ancient_cradle.webp#dd_tile=10x5:7,4", "stats": {"acc": 10, "stressResist": 9}, "category": "hat", "subTypeZh": "法师帽", "en_name": "Jackal Cowl", "regionEn": "Ancient Cradle · Solar Ziggurat"}, {"id": "ancient_cradle_eq_49", "name": "行者武器·胸甲", "region": "ancient_cradle", "regionZh": "两河圣域·须弥魔狱", "slot": "clothes", "slotZh": "衣服", "dropSource": "normal", "bossId": null, "bossZh": null, "rarity": "uncommon", "rarityZh": "优秀", "elem": "poison", "icon": "../assets/dd_atlases/atlas_eq_ancient_cradle.webp#dd_tile=10x5:8,4", "stats": {"maxHp": 12, "prot": 6}, "category": "clothes", "subTypeZh": "胸甲", "en_name": "Cradle Robe", "regionEn": "Ancient Cradle · Solar Ziggurat"}, {"id": "ancient_cradle_eq_50", "name": "荒原防具·护腿", "region": "ancient_cradle", "regionZh": "两河圣域·须弥魔狱", "slot": "pants", "slotZh": "裤子", "dropSource": "normal", "bossId": null, "bossZh": null, "rarity": "uncommon", "rarityZh": "优秀", "elem": "poison", "icon": "../assets/dd_atlases/atlas_eq_ancient_cradle.webp#dd_tile=10x5:9,4", "stats": {"maxHp": 9, "dodge": 6}, "category": "pants", "subTypeZh": "护腿", "en_name": "Dune Trousers", "regionEn": "Ancient Cradle · Solar Ziggurat"}, {"id": "yomi_hyakki_eq_01", "name": "八岐大蛇·战刃", "region": "yomi_hyakki", "regionZh": "逢魔东瀛·黄泉百鬼", "slot": "weapon_l", "slotZh": "左手武器", "dropSource": "boss", "bossId": "jpn_b01", "bossZh": "八岐大蛇", "rarity": "mythic", "rarityZh": "神话", "elem": "bleed", "icon": "../assets/dd_atlases/atlas_eq_yomi_hyakki.webp#dd_tile=10x5:0,0", "stats": {"crit": 29, "critDmg": 36, "spd": 4, "maxHp": -10}, "category": "weapon", "subTypeZh": "战刃", "en_name": "Ancestral Kitsune Cleaver", "regionEn": "Yomi Hyakki · Night Parade Shrine"}, {"id": "yomi_hyakki_eq_02", "name": "鬼王酒吞·短刃", "region": "yomi_hyakki", "regionZh": "逢魔东瀛·黄泉百鬼", "slot": "weapon_r", "slotZh": "右手武器", "dropSource": "boss", "bossId": "jpn_b02", "bossZh": "鬼王酒吞童子", "rarity": "mythic", "rarityZh": "神话", "elem": "bleed", "icon": "../assets/dd_atlases/atlas_eq_yomi_hyakki.webp#dd_tile=10x5:1,0", "stats": {"spd": 6, "skillHaste": 20, "procRate": 30, "prot": -8}, "category": "weapon", "subTypeZh": "短刃", "en_name": "Ame-no-Murakumo Thunderblade", "regionEn": "Yomi Hyakki · Night Parade Shrine"}, {"id": "yomi_hyakki_eq_03", "name": "金毛九尾·帽冠", "region": "yomi_hyakki", "regionZh": "逢魔东瀛·黄泉百鬼", "slot": "hat", "slotZh": "帽子", "dropSource": "boss", "bossId": "jpn_b03", "bossZh": "金毛九尾玉藻前", "rarity": "mythic", "rarityZh": "神话", "elem": "bleed", "icon": "../assets/dd_atlases/atlas_eq_yomi_hyakki.webp#dd_tile=10x5:2,0", "stats": {"dodge": 23, "crit": 16, "res_move": 31, "maxHp": -9}, "category": "hat", "subTypeZh": "帽冠", "en_name": "Ancestral Oni Mask", "regionEn": "Yomi Hyakki · Night Parade Shrine"}, {"id": "yomi_hyakki_eq_04", "name": "大怨灵崇·战袍", "region": "yomi_hyakki", "regionZh": "逢魔东瀛·黄泉百鬼", "slot": "clothes", "slotZh": "衣服", "dropSource": "boss", "bossId": "jpn_b04", "bossZh": "大怨灵崇德天皇大天狗", "rarity": "mythic", "rarityZh": "神话", "elem": "bleed", "icon": "../assets/dd_atlases/atlas_eq_yomi_hyakki.webp#dd_tile=10x5:3,0", "stats": {"dmgPct": 30, "reactDmgPct": 34, "acc": 10, "stressTakenPct": 21}, "category": "clothes", "subTypeZh": "战袍", "en_name": "Ancestral Yomi Robe", "regionEn": "Yomi Hyakki · Night Parade Shrine"}, {"id": "yomi_hyakki_eq_05", "name": "黄泉污秽·战裤", "region": "yomi_hyakki", "regionZh": "逢魔东瀛·黄泉百鬼", "slot": "pants", "slotZh": "裤子", "dropSource": "boss", "bossId": "jpn_b05", "bossZh": "黄泉污秽女王伊邪那美", "rarity": "mythic", "rarityZh": "神话", "elem": "bleed", "icon": "../assets/dd_atlases/atlas_eq_yomi_hyakki.webp#dd_tile=10x5:4,0", "stats": {"dodge": 28, "riposteBonus": 28, "spd": 4, "prot": -7}, "category": "pants", "subTypeZh": "战裤", "en_name": "Ancestral Foxfire Greaves", "regionEn": "Yomi Hyakki · Night Parade Shrine"}, {"id": "yomi_hyakki_eq_06", "name": "堕落风暴·战靴", "region": "yomi_hyakki", "regionZh": "逢魔东瀛·黄泉百鬼", "slot": "shoes", "slotZh": "鞋子", "dropSource": "boss", "bossId": "jpn_b06", "bossZh": "堕落风暴神须佐之男", "rarity": "mythic", "rarityZh": "神话", "elem": "bleed", "icon": "../assets/dd_atlases/atlas_eq_yomi_hyakki.webp#dd_tile=10x5:5,0", "stats": {"spd": 6, "dodge": 16, "acc": 23, "maxHp": -10}, "category": "shoes", "subTypeZh": "战靴", "en_name": "Ancestral Samurai Sabatons", "regionEn": "Yomi Hyakki · Night Parade Shrine"}, {"id": "yomi_hyakki_eq_07", "name": "黑日蚀天·护腕", "region": "yomi_hyakki", "regionZh": "逢魔东瀛·黄泉百鬼", "slot": "bracer", "slotZh": "护腕", "dropSource": "boss", "bossId": "jpn_b07", "bossZh": "黑日蚀天照大神", "rarity": "mythic", "rarityZh": "神话", "elem": "bleed", "icon": "../assets/dd_atlases/atlas_eq_yomi_hyakki.webp#dd_tile=10x5:6,0", "stats": {"executeBonus": 35, "crit": 18, "armorPen": 22, "stressResist": -16}, "category": "bracer", "subTypeZh": "护腕", "en_name": "Ancestral Kitsune Vambraces", "regionEn": "Yomi Hyakki · Night Parade Shrine"}, {"id": "yomi_hyakki_eq_08", "name": "天鼓雷神·戒指", "region": "yomi_hyakki", "regionZh": "逢魔东瀛·黄泉百鬼", "slot": "acc_l", "slotZh": "左饰品", "dropSource": "boss", "bossId": "jpn_b08", "bossZh": "天鼓雷神", "rarity": "mythic", "rarityZh": "神话", "elem": "bleed", "icon": "../assets/dd_atlases/atlas_eq_yomi_hyakki.webp#dd_tile=10x5:7,0", "stats": {"reactDmgPct": 36, "statusPotency": 29, "skillHaste": 18, "prot": -7}, "category": "accessory", "subTypeZh": "戒指", "en_name": "Ancestral Oni Loop", "regionEn": "Yomi Hyakki · Night Parade Shrine"}, {"id": "yomi_hyakki_eq_09", "name": "黑风袋风·护符", "region": "yomi_hyakki", "regionZh": "逢魔东瀛·黄泉百鬼", "slot": "acc_c", "slotZh": "奇物护符", "dropSource": "boss", "bossId": "jpn_b09", "bossZh": "黑风袋风神", "rarity": "mythic", "rarityZh": "神话", "elem": "bleed", "icon": "../assets/dd_atlases/atlas_eq_yomi_hyakki.webp#dd_tile=10x5:8,0", "stats": {"lifesteal": 0.09, "critDmg": 43, "spd": 3, "stressTakenPct": 12}, "category": "accessory", "subTypeZh": "护符", "en_name": "Daitengu Feather Fan", "regionEn": "Yomi Hyakki · Night Parade Shrine"}, {"id": "yomi_hyakki_eq_10", "name": "三剑大鬼·长剑", "region": "yomi_hyakki", "regionZh": "逢魔东瀛·黄泉百鬼", "slot": "weapon_l", "slotZh": "左手武器", "dropSource": "boss", "bossId": "jpn_b10", "bossZh": "三剑大鬼神大岳丸", "rarity": "mythic", "rarityZh": "神话", "elem": "curse", "icon": "../assets/dd_atlases/atlas_eq_yomi_hyakki.webp#dd_tile=10x5:9,0", "stats": {"virtueBonus": 23, "dodge": 18, "deathblowResist": 20, "dmgPct": -6}, "category": "weapon", "subTypeZh": "长剑", "en_name": "Ancestral Yomi Halberd", "regionEn": "Yomi Hyakki · Night Parade Shrine"}, {"id": "yomi_hyakki_eq_11", "name": "失落饿者髑髅巨戒·副手盾", "region": "yomi_hyakki", "regionZh": "逢魔东瀛·黄泉百鬼", "slot": "weapon_r", "slotZh": "右手武器", "dropSource": "boss", "bossId": "jpn_b01", "bossZh": "八岐大蛇", "rarity": "legendary", "rarityZh": "传说", "elem": "curse", "icon": "../assets/dd_atlases/atlas_eq_yomi_hyakki.webp#dd_tile=10x5:0,1", "stats": {"crit": 13, "spd": 4, "acc": 10, "maxHp": -7}, "category": "weapon", "subTypeZh": "副手盾", "en_name": "Sovereign Foxfire Dirk", "regionEn": "Yomi Hyakki · Night Parade Shrine"}, {"id": "yomi_hyakki_eq_12", "name": "失落赤鬼狼牙铁棒·法师帽", "region": "yomi_hyakki", "regionZh": "逢魔东瀛·黄泉百鬼", "slot": "hat", "slotZh": "帽子", "dropSource": "boss", "bossId": "jpn_b02", "bossZh": "鬼王酒吞童子", "rarity": "legendary", "rarityZh": "传说", "elem": "curse", "icon": "../assets/dd_atlases/atlas_eq_yomi_hyakki.webp#dd_tile=10x5:1,1", "stats": {"reactDmgPct": 26, "procRate": 16, "spd": 3, "prot": -6}, "category": "hat", "subTypeZh": "法师帽", "en_name": "Kitsune Foxfire Mask", "regionEn": "Yomi Hyakki · Night Parade Shrine"}, {"id": "yomi_hyakki_eq_13", "name": "失落妖狐白面具·胸甲", "region": "yomi_hyakki", "regionZh": "逢魔东瀛·黄泉百鬼", "slot": "clothes", "slotZh": "衣服", "dropSource": "boss", "bossId": "jpn_b03", "bossZh": "金毛九尾玉藻前", "rarity": "legendary", "rarityZh": "传说", "elem": "curse", "icon": "../assets/dd_atlases/atlas_eq_yomi_hyakki.webp#dd_tile=10x5:2,1", "stats": {"dodge": 14, "res_stun": 22, "spd": 3}, "category": "clothes", "subTypeZh": "胸甲", "en_name": "Yomi Magatama Pendant", "regionEn": "Yomi Hyakki · Night Parade Shrine"}, {"id": "yomi_hyakki_eq_14", "name": "失落朱红鸟居护符·护腿", "region": "yomi_hyakki", "regionZh": "逢魔东瀛·黄泉百鬼", "slot": "pants", "slotZh": "裤子", "dropSource": "boss", "bossId": "jpn_b04", "bossZh": "大怨灵崇德天皇大天狗", "rarity": "legendary", "rarityZh": "传说", "elem": "curse", "icon": "../assets/dd_atlases/atlas_eq_yomi_hyakki.webp#dd_tile=10x5:3,1", "stats": {"riposteBonus": 24, "dodge": 12, "crit": 8, "maxHp": -6}, "category": "pants", "subTypeZh": "护腿", "en_name": "Sovereign Samurai Leggings", "regionEn": "Yomi Hyakki · Night Parade Shrine"}, {"id": "yomi_hyakki_eq_15", "name": "失落八尺琼怨勾玉·疾风靴", "region": "yomi_hyakki", "regionZh": "逢魔东瀛·黄泉百鬼", "slot": "shoes", "slotZh": "鞋子", "dropSource": "boss", "bossId": "jpn_b05", "bossZh": "黄泉污秽女王伊邪那美", "rarity": "legendary", "rarityZh": "传说", "elem": "curse", "icon": "../assets/dd_atlases/atlas_eq_yomi_hyakki.webp#dd_tile=10x5:4,1", "stats": {"spd": 5, "skillHaste": 16, "dodge": 11, "prot": -6}, "category": "shoes", "subTypeZh": "疾风靴", "en_name": "Sovereign Kitsune Treads", "regionEn": "Yomi Hyakki · Night Parade Shrine"}, {"id": "yomi_hyakki_eq_16", "name": "失落黑甲武士兜·符文臂甲", "region": "yomi_hyakki", "regionZh": "逢魔东瀛·黄泉百鬼", "slot": "bracer", "slotZh": "护腕", "dropSource": "boss", "bossId": "jpn_b06", "bossZh": "堕落风暴神须佐之男", "rarity": "legendary", "rarityZh": "传说", "elem": "curse", "icon": "../assets/dd_atlases/atlas_eq_yomi_hyakki.webp#dd_tile=10x5:5,1", "stats": {"dmgPct": 24, "executeBonus": 22, "critDmg": 22, "stressResist": -14}, "category": "bracer", "subTypeZh": "符文臂甲", "en_name": "Sovereign Oni Wraps", "regionEn": "Yomi Hyakki · Night Parade Shrine"}, {"id": "yomi_hyakki_eq_17", "name": "失落络新妇蛛丝扇·耳环", "region": "yomi_hyakki", "regionZh": "逢魔东瀛·黄泉百鬼", "slot": "acc_l", "slotZh": "左饰品", "dropSource": "boss", "bossId": "jpn_b07", "bossZh": "黑日蚀天照大神", "rarity": "legendary", "rarityZh": "传说", "elem": "curse", "icon": "../assets/dd_atlases/atlas_eq_yomi_hyakki.webp#dd_tile=10x5:6,1", "stats": {"statusPotency": 24, "bonusVsMarked": 22, "procRate": 14, "maxHp": -7}, "category": "accessory", "subTypeZh": "耳环", "en_name": "Raijin Taiko Bracers", "regionEn": "Yomi Hyakki · Night Parade Shrine"}, {"id": "yomi_hyakki_eq_18", "name": "失落封魔咒符札·吊坠", "region": "yomi_hyakki", "regionZh": "逢魔东瀛·黄泉百鬼", "slot": "acc_r", "slotZh": "右饰品", "dropSource": "boss", "bossId": "jpn_b08", "bossZh": "天鼓雷神", "rarity": "legendary", "rarityZh": "传说", "elem": "curse", "icon": "../assets/dd_atlases/atlas_eq_yomi_hyakki.webp#dd_tile=10x5:7,1", "stats": {"critDmg": 32, "lowLightCrit": 12, "spd": 3, "stressTakenPct": 12}, "category": "accessory", "subTypeZh": "吊坠", "en_name": "Sovereign Yomi Medallion", "regionEn": "Yomi Hyakki · Night Parade Shrine"}, {"id": "yomi_hyakki_eq_19", "name": "失落青火骸骨灯·法杖", "region": "yomi_hyakki", "regionZh": "逢魔东瀛·黄泉百鬼", "slot": "weapon_l", "slotZh": "左手武器", "dropSource": "boss", "bossId": "jpn_b09", "bossZh": "黑风袋风神", "rarity": "legendary", "rarityZh": "传说", "elem": "shock", "icon": "../assets/dd_atlases/atlas_eq_yomi_hyakki.webp#dd_tile=10x5:8,1", "stats": {"healPct": 22, "spd": 3, "dodge": 10}, "category": "weapon", "subTypeZh": "法杖", "en_name": "Sovereign Foxfire Blade", "regionEn": "Yomi Hyakki · Night Parade Shrine"}, {"id": "yomi_hyakki_eq_20", "name": "失落神乐金铃·魔导书", "region": "yomi_hyakki", "regionZh": "逢魔东瀛·黄泉百鬼", "slot": "weapon_r", "slotZh": "右手武器", "dropSource": "boss", "bossId": "jpn_b10", "bossZh": "三剑大鬼神大岳丸", "rarity": "legendary", "rarityZh": "传说", "elem": "shock", "icon": "../assets/dd_atlases/atlas_eq_yomi_hyakki.webp#dd_tile=10x5:9,1", "stats": {"armorPen": 22, "crit": 11, "reactDmgPct": 20, "dodge": -6}, "category": "weapon", "subTypeZh": "魔导书", "en_name": "Sovereign Samurai Focus", "regionEn": "Yomi Hyakki · Night Parade Shrine"}, {"id": "yomi_hyakki_eq_21", "name": "禁断须佐风暴太刀·头盔", "region": "yomi_hyakki", "regionZh": "逢魔东瀛·黄泉百鬼", "slot": "hat", "slotZh": "帽子", "dropSource": "elite", "bossId": null, "bossZh": null, "rarity": "epic", "rarityZh": "史诗", "elem": "shock", "icon": "../assets/dd_atlases/atlas_eq_yomi_hyakki.webp#dd_tile=10x5:0,2", "stats": {"acc": 13, "stressResist": 12}, "category": "hat", "subTypeZh": "头盔", "en_name": "Orochi Helm", "regionEn": "Yomi Hyakki · Night Parade Shrine"}, {"id": "yomi_hyakki_eq_22", "name": "古神黑日蚀八咫镜·礼服", "region": "yomi_hyakki", "regionZh": "逢魔东瀛·黄泉百鬼", "slot": "clothes", "slotZh": "衣服", "dropSource": "elite", "bossId": null, "bossZh": null, "rarity": "epic", "rarityZh": "史诗", "elem": "shock", "icon": "../assets/dd_atlases/atlas_eq_yomi_hyakki.webp#dd_tile=10x5:1,2", "stats": {"maxHp": 16, "prot": 8}, "category": "clothes", "subTypeZh": "礼服", "en_name": "Kitsune Mail", "regionEn": "Yomi Hyakki · Night Parade Shrine"}, {"id": "yomi_hyakki_eq_23", "name": "秘纹雷神连鼓指环·长裙裤", "region": "yomi_hyakki", "regionZh": "逢魔东瀛·黄泉百鬼", "slot": "pants", "slotZh": "裤子", "dropSource": "elite", "bossId": null, "bossZh": null, "rarity": "epic", "rarityZh": "史诗", "elem": "shock", "icon": "../assets/dd_atlases/atlas_eq_yomi_hyakki.webp#dd_tile=10x5:2,2", "stats": {"maxHp": 12, "dodge": 8}, "category": "pants", "subTypeZh": "长裙裤", "en_name": "Raijin Greaves", "regionEn": "Yomi Hyakki · Night Parade Shrine"}, {"id": "yomi_hyakki_eq_24", "name": "禁断风神黑风袋·轻履", "region": "yomi_hyakki", "regionZh": "逢魔东瀛·黄泉百鬼", "slot": "shoes", "slotZh": "鞋子", "dropSource": "elite", "bossId": null, "bossZh": null, "rarity": "epic", "rarityZh": "史诗", "elem": "shock", "icon": "../assets/dd_atlases/atlas_eq_yomi_hyakki.webp#dd_tile=10x5:3,2", "stats": {"spd": 3, "dodge": 9}, "category": "shoes", "subTypeZh": "轻履", "en_name": "Tengu Sabatons", "regionEn": "Yomi Hyakki · Night Parade Shrine"}, {"id": "yomi_hyakki_eq_25", "name": "淬炼大岳丸三明剑·手环", "region": "yomi_hyakki", "regionZh": "逢魔东瀛·黄泉百鬼", "slot": "bracer", "slotZh": "护腕", "dropSource": "elite", "bossId": null, "bossZh": null, "rarity": "epic", "rarityZh": "史诗", "elem": "shock", "icon": "../assets/dd_atlases/atlas_eq_yomi_hyakki.webp#dd_tile=10x5:4,2", "stats": {"crit": 7, "reactDmgPct": 16}, "category": "bracer", "subTypeZh": "手环", "en_name": "Oni Gauntlets", "regionEn": "Yomi Hyakki · Night Parade Shrine"}, {"id": "yomi_hyakki_eq_26", "name": "染血饿者髑髅巨戒·指环", "region": "yomi_hyakki", "regionZh": "逢魔东瀛·黄泉百鬼", "slot": "acc_c", "slotZh": "奇物护符", "dropSource": "elite", "bossId": null, "bossZh": null, "rarity": "epic", "rarityZh": "史诗", "elem": "shock", "icon": "../assets/dd_atlases/atlas_eq_yomi_hyakki.webp#dd_tile=10x5:5,2", "stats": {"reactDmgPct": 15, "crit": 5, "goldBonus": 10, "deathblowResist": 4}, "category": "accessory", "subTypeZh": "指环", "en_name": "Shuten Idol", "regionEn": "Yomi Hyakki · Night Parade Shrine"}, {"id": "yomi_hyakki_eq_27", "name": "淬炼赤鬼狼牙铁棒·挂饰", "region": "yomi_hyakki", "regionZh": "逢魔东瀛·黄泉百鬼", "slot": "acc_r", "slotZh": "右饰品", "dropSource": "elite", "bossId": null, "bossZh": null, "rarity": "epic", "rarityZh": "史诗", "elem": "shock", "icon": "../assets/dd_atlases/atlas_eq_yomi_hyakki.webp#dd_tile=10x5:6,2", "stats": {"stressResist": 14, "reactDmgPct": 13, "healPct": 10}, "category": "accessory", "subTypeZh": "挂饰", "en_name": "Izanami Talisman", "regionEn": "Yomi Hyakki · Night Parade Shrine"}, {"id": "yomi_hyakki_eq_28", "name": "秘纹妖狐白面具·秘典", "region": "yomi_hyakki", "regionZh": "逢魔东瀛·黄泉百鬼", "slot": "weapon_l", "slotZh": "左手武器", "dropSource": "elite", "bossId": null, "bossZh": null, "rarity": "epic", "rarityZh": "史诗", "elem": "bleed", "icon": "../assets/dd_atlases/atlas_eq_yomi_hyakki.webp#dd_tile=10x5:7,2", "stats": {"dmgPct": 19, "acc": 6}, "category": "weapon", "subTypeZh": "秘典", "en_name": "Yomi Cleaver", "regionEn": "Yomi Hyakki · Night Parade Shrine"}, {"id": "yomi_hyakki_eq_29", "name": "染血朱红鸟居护符·灵匕", "region": "yomi_hyakki", "regionZh": "逢魔东瀛·黄泉百鬼", "slot": "weapon_r", "slotZh": "右手武器", "dropSource": "elite", "bossId": null, "bossZh": null, "rarity": "epic", "rarityZh": "史诗", "elem": "bleed", "icon": "../assets/dd_atlases/atlas_eq_yomi_hyakki.webp#dd_tile=10x5:8,2", "stats": {"dmgPct": 13, "acc": 12}, "category": "weapon", "subTypeZh": "灵匕", "en_name": "Kagura Scepter", "regionEn": "Yomi Hyakki · Night Parade Shrine"}, {"id": "yomi_hyakki_eq_30", "name": "禁断八尺琼怨勾玉·礼帽", "region": "yomi_hyakki", "regionZh": "逢魔东瀛·黄泉百鬼", "slot": "hat", "slotZh": "帽子", "dropSource": "elite", "bossId": null, "bossZh": null, "rarity": "epic", "rarityZh": "史诗", "elem": "bleed", "icon": "../assets/dd_atlases/atlas_eq_yomi_hyakki.webp#dd_tile=10x5:9,2", "stats": {"acc": 13, "stressResist": 12}, "category": "hat", "subTypeZh": "礼帽", "en_name": "Nightparade Mask", "regionEn": "Yomi Hyakki · Night Parade Shrine"}, {"id": "yomi_hyakki_eq_31", "name": "淬炼黑甲武士兜·风衣", "region": "yomi_hyakki", "regionZh": "逢魔东瀛·黄泉百鬼", "slot": "clothes", "slotZh": "衣服", "dropSource": "elite", "bossId": null, "bossZh": null, "rarity": "epic", "rarityZh": "史诗", "elem": "bleed", "icon": "../assets/dd_atlases/atlas_eq_yomi_hyakki.webp#dd_tile=10x5:0,3", "stats": {"maxHp": 16, "prot": 8}, "category": "clothes", "subTypeZh": "风衣", "en_name": "Foxfire Mantle", "regionEn": "Yomi Hyakki · Night Parade Shrine"}, {"id": "yomi_hyakki_eq_32", "name": "淬炼络新妇蛛丝扇·胫甲", "region": "yomi_hyakki", "regionZh": "逢魔东瀛·黄泉百鬼", "slot": "pants", "slotZh": "裤子", "dropSource": "elite", "bossId": null, "bossZh": null, "rarity": "epic", "rarityZh": "史诗", "elem": "bleed", "icon": "../assets/dd_atlases/atlas_eq_yomi_hyakki.webp#dd_tile=10x5:1,3", "stats": {"maxHp": 12, "dodge": 8}, "category": "pants", "subTypeZh": "胫甲", "en_name": "Amaterasu Tassets", "regionEn": "Yomi Hyakki · Night Parade Shrine"}, {"id": "yomi_hyakki_eq_33", "name": "淬炼封魔咒符札·长靴", "region": "yomi_hyakki", "regionZh": "逢魔东瀛·黄泉百鬼", "slot": "shoes", "slotZh": "鞋子", "dropSource": "elite", "bossId": null, "bossZh": null, "rarity": "epic", "rarityZh": "史诗", "elem": "bleed", "icon": "../assets/dd_atlases/atlas_eq_yomi_hyakki.webp#dd_tile=10x5:2,3", "stats": {"spd": 3, "dodge": 9}, "category": "shoes", "subTypeZh": "长靴", "en_name": "Tsukuyomi Striders", "regionEn": "Yomi Hyakki · Night Parade Shrine"}, {"id": "yomi_hyakki_eq_34", "name": "染血青火骸骨灯·袖甲", "region": "yomi_hyakki", "regionZh": "逢魔东瀛·黄泉百鬼", "slot": "bracer", "slotZh": "护腕", "dropSource": "elite", "bossId": null, "bossZh": null, "rarity": "epic", "rarityZh": "史诗", "elem": "bleed", "icon": "../assets/dd_atlases/atlas_eq_yomi_hyakki.webp#dd_tile=10x5:3,3", "stats": {"crit": 7, "reactDmgPct": 16}, "category": "bracer", "subTypeZh": "袖甲", "en_name": "Samurai Cuffs", "regionEn": "Yomi Hyakki · Night Parade Shrine"}, {"id": "yomi_hyakki_eq_35", "name": "染血神乐金铃·耳坠", "region": "yomi_hyakki", "regionZh": "逢魔东瀛·黄泉百鬼", "slot": "acc_l", "slotZh": "左饰品", "dropSource": "elite", "bossId": null, "bossZh": null, "rarity": "epic", "rarityZh": "史诗", "elem": "bleed", "icon": "../assets/dd_atlases/atlas_eq_yomi_hyakki.webp#dd_tile=10x5:4,3", "stats": {"reactDmgPct": 15, "crit": 5, "goldBonus": 10}, "category": "accessory", "subTypeZh": "耳坠", "en_name": "Spiritforged Seal", "regionEn": "Yomi Hyakki · Night Parade Shrine"}, {"id": "yomi_hyakki_eq_36", "name": "青铜奇物·圣徽", "region": "yomi_hyakki", "regionZh": "逢魔东瀛·黄泉百鬼", "slot": "acc_c", "slotZh": "奇物护符", "dropSource": "normal", "bossId": null, "bossZh": null, "rarity": "rare", "rarityZh": "精良", "elem": "bleed", "icon": "../assets/dd_atlases/atlas_eq_yomi_hyakki.webp#dd_tile=10x5:5,3", "stats": {"stressResist": 12, "reactDmgPct": 11, "healPct": 9, "deathblowResist": 4}, "category": "accessory", "subTypeZh": "圣徽", "en_name": "Shrine Relic", "regionEn": "Yomi Hyakki · Night Parade Shrine"}, {"id": "yomi_hyakki_eq_37", "name": "青铜武器·战刃", "region": "yomi_hyakki", "regionZh": "逢魔东瀛·黄泉百鬼", "slot": "weapon_l", "slotZh": "左手武器", "dropSource": "normal", "bossId": null, "bossZh": null, "rarity": "rare", "rarityZh": "精良", "elem": "curse", "icon": "../assets/dd_atlases/atlas_eq_yomi_hyakki.webp#dd_tile=10x5:6,3", "stats": {"dmgPct": 16, "acc": 5}, "category": "weapon", "subTypeZh": "战刃", "en_name": "Bamboo Blade", "regionEn": "Yomi Hyakki · Night Parade Shrine"}, {"id": "yomi_hyakki_eq_38", "name": "破损防具·短刃", "region": "yomi_hyakki", "regionZh": "逢魔东瀛·黄泉百鬼", "slot": "weapon_r", "slotZh": "右手武器", "dropSource": "normal", "bossId": null, "bossZh": null, "rarity": "rare", "rarityZh": "精良", "elem": "curse", "icon": "../assets/dd_atlases/atlas_eq_yomi_hyakki.webp#dd_tile=10x5:7,3", "stats": {"dmgPct": 11, "acc": 10}, "category": "weapon", "subTypeZh": "短刃", "en_name": "Lacquer Dirk", "regionEn": "Yomi Hyakki · Night Parade Shrine"}, {"id": "yomi_hyakki_eq_39", "name": "青铜护符·帽冠", "region": "yomi_hyakki", "regionZh": "逢魔东瀛·黄泉百鬼", "slot": "hat", "slotZh": "帽子", "dropSource": "normal", "bossId": null, "bossZh": null, "rarity": "rare", "rarityZh": "精良", "elem": "curse", "icon": "../assets/dd_atlases/atlas_eq_yomi_hyakki.webp#dd_tile=10x5:8,3", "stats": {"acc": 12, "stressResist": 10}, "category": "hat", "subTypeZh": "帽冠", "en_name": "Paper Hood", "regionEn": "Yomi Hyakki · Night Parade Shrine"}, {"id": "yomi_hyakki_eq_40", "name": "古旧圣物·战袍", "region": "yomi_hyakki", "regionZh": "逢魔东瀛·黄泉百鬼", "slot": "clothes", "slotZh": "衣服", "dropSource": "normal", "bossId": null, "bossZh": null, "rarity": "rare", "rarityZh": "精良", "elem": "curse", "icon": "../assets/dd_atlases/atlas_eq_yomi_hyakki.webp#dd_tile=10x5:9,3", "stats": {"maxHp": 14, "prot": 7}, "category": "clothes", "subTypeZh": "战袍", "en_name": "Ashigaru Vestments", "regionEn": "Yomi Hyakki · Night Parade Shrine"}, {"id": "yomi_hyakki_eq_41", "name": "古旧徽章·战裤", "region": "yomi_hyakki", "regionZh": "逢魔东瀛·黄泉百鬼", "slot": "pants", "slotZh": "裤子", "dropSource": "normal", "bossId": null, "bossZh": null, "rarity": "rare", "rarityZh": "精良", "elem": "curse", "icon": "../assets/dd_atlases/atlas_eq_yomi_hyakki.webp#dd_tile=10x5:0,4", "stats": {"maxHp": 10, "dodge": 7}, "category": "pants", "subTypeZh": "战裤", "en_name": "Ronin Leggings", "regionEn": "Yomi Hyakki · Night Parade Shrine"}, {"id": "yomi_hyakki_eq_42", "name": "破损奇物·战靴", "region": "yomi_hyakki", "regionZh": "逢魔东瀛·黄泉百鬼", "slot": "shoes", "slotZh": "鞋子", "dropSource": "normal", "bossId": null, "bossZh": null, "rarity": "rare", "rarityZh": "精良", "elem": "curse", "icon": "../assets/dd_atlases/atlas_eq_yomi_hyakki.webp#dd_tile=10x5:1,4", "stats": {"spd": 3, "dodge": 8}, "category": "shoes", "subTypeZh": "战靴", "en_name": "Lantern Treads", "regionEn": "Yomi Hyakki · Night Parade Shrine"}, {"id": "yomi_hyakki_eq_43", "name": "古旧武器·护腕", "region": "yomi_hyakki", "regionZh": "逢魔东瀛·黄泉百鬼", "slot": "bracer", "slotZh": "护腕", "dropSource": "normal", "bossId": null, "bossZh": null, "rarity": "rare", "rarityZh": "精良", "elem": "curse", "icon": "../assets/dd_atlases/atlas_eq_yomi_hyakki.webp#dd_tile=10x5:2,4", "stats": {"crit": 6, "reactDmgPct": 14}, "category": "bracer", "subTypeZh": "护腕", "en_name": "Maple Vambraces", "regionEn": "Yomi Hyakki · Night Parade Shrine"}, {"id": "yomi_hyakki_eq_44", "name": "破损防具·戒指", "region": "yomi_hyakki", "regionZh": "逢魔东瀛·黄泉百鬼", "slot": "acc_l", "slotZh": "左饰品", "dropSource": "normal", "bossId": null, "bossZh": null, "rarity": "uncommon", "rarityZh": "优秀", "elem": "curse", "icon": "../assets/dd_atlases/atlas_eq_yomi_hyakki.webp#dd_tile=10x5:3,4", "stats": {"reactDmgPct": 11, "crit": 4, "goldBonus": 8}, "category": "accessory", "subTypeZh": "戒指", "en_name": "Mist Band", "regionEn": "Yomi Hyakki · Night Parade Shrine"}, {"id": "yomi_hyakki_eq_45", "name": "行者护符·护符", "region": "yomi_hyakki", "regionZh": "逢魔东瀛·黄泉百鬼", "slot": "acc_r", "slotZh": "右饰品", "dropSource": "normal", "bossId": null, "bossZh": null, "rarity": "uncommon", "rarityZh": "优秀", "elem": "curse", "icon": "../assets/dd_atlases/atlas_eq_yomi_hyakki.webp#dd_tile=10x5:4,4", "stats": {"stressResist": 10, "reactDmgPct": 9, "healPct": 8}, "category": "accessory", "subTypeZh": "护符", "en_name": "Koto Charm", "regionEn": "Yomi Hyakki · Night Parade Shrine"}, {"id": "yomi_hyakki_eq_46", "name": "荒原圣物·长剑", "region": "yomi_hyakki", "regionZh": "逢魔东瀛·黄泉百鬼", "slot": "weapon_l", "slotZh": "左手武器", "dropSource": "normal", "bossId": null, "bossZh": null, "rarity": "uncommon", "rarityZh": "优秀", "elem": "shock", "icon": "../assets/dd_atlases/atlas_eq_yomi_hyakki.webp#dd_tile=10x5:5,4", "stats": {"dmgPct": 14, "acc": 5}, "category": "weapon", "subTypeZh": "长剑", "en_name": "Cedar Waraxe", "regionEn": "Yomi Hyakki · Night Parade Shrine"}, {"id": "yomi_hyakki_eq_47", "name": "荒原徽章·副手盾", "region": "yomi_hyakki", "regionZh": "逢魔东瀛·黄泉百鬼", "slot": "weapon_r", "slotZh": "右手武器", "dropSource": "normal", "bossId": null, "bossZh": null, "rarity": "uncommon", "rarityZh": "优秀", "elem": "shock", "icon": "../assets/dd_atlases/atlas_eq_yomi_hyakki.webp#dd_tile=10x5:6,4", "stats": {"dmgPct": 9, "acc": 10}, "category": "weapon", "subTypeZh": "副手盾", "en_name": "Talisman Dagger", "regionEn": "Yomi Hyakki · Night Parade Shrine"}, {"id": "yomi_hyakki_eq_48", "name": "破损奇物·法师帽", "region": "yomi_hyakki", "regionZh": "逢魔东瀛·黄泉百鬼", "slot": "hat", "slotZh": "帽子", "dropSource": "normal", "bossId": null, "bossZh": null, "rarity": "uncommon", "rarityZh": "优秀", "elem": "shock", "icon": "../assets/dd_atlases/atlas_eq_yomi_hyakki.webp#dd_tile=10x5:7,4", "stats": {"acc": 10, "stressResist": 9}, "category": "hat", "subTypeZh": "法师帽", "en_name": "Sakura Cowl", "regionEn": "Yomi Hyakki · Night Parade Shrine"}, {"id": "yomi_hyakki_eq_49", "name": "荒原武器·胸甲", "region": "yomi_hyakki", "regionZh": "逢魔东瀛·黄泉百鬼", "slot": "clothes", "slotZh": "衣服", "dropSource": "normal", "bossId": null, "bossZh": null, "rarity": "uncommon", "rarityZh": "优秀", "elem": "shock", "icon": "../assets/dd_atlases/atlas_eq_yomi_hyakki.webp#dd_tile=10x5:8,4", "stats": {"maxHp": 12, "prot": 6}, "category": "clothes", "subTypeZh": "胸甲", "en_name": "Torii Robe", "regionEn": "Yomi Hyakki · Night Parade Shrine"}, {"id": "yomi_hyakki_eq_50", "name": "荒原防具·护腿", "region": "yomi_hyakki", "regionZh": "逢魔东瀛·黄泉百鬼", "slot": "pants", "slotZh": "裤子", "dropSource": "normal", "bossId": null, "bossZh": null, "rarity": "uncommon", "rarityZh": "优秀", "elem": "shock", "icon": "../assets/dd_atlases/atlas_eq_yomi_hyakki.webp#dd_tile=10x5:9,4", "stats": {"maxHp": 9, "dodge": 6}, "category": "pants", "subTypeZh": "护腿", "en_name": "Bell Trousers", "regionEn": "Yomi Hyakki · Night Parade Shrine"}, {"id": "mesoamerica_eclipse_eq_01", "name": "堕落羽蛇·战刃", "region": "mesoamerica_eclipse", "regionZh": "日蚀神庙·米克特兰死界", "slot": "weapon_l", "slotZh": "左手武器", "dropSource": "boss", "bossId": "azt_b01", "bossZh": "堕落羽蛇神魁札尔科亚特尔", "rarity": "mythic", "rarityZh": "神话", "elem": "bleed", "icon": "../assets/dd_atlases/atlas_eq_mesoamerica_eclipse.webp#dd_tile=10x5:0,0", "stats": {"lowLightDmg": 44, "dmgPct": 24, "crit": 22, "stressTakenPct": 14}, "category": "weapon", "subTypeZh": "战刃", "en_name": "Ancestral Obsidian Cleaver", "regionEn": "Mesoamerica Eclipse · Obsidian Altar"}, {"id": "mesoamerica_eclipse_eq_02", "name": "烟雾镜夜·短刃", "region": "mesoamerica_eclipse", "regionZh": "日蚀神庙·米克特兰死界", "slot": "weapon_r", "slotZh": "右手武器", "dropSource": "boss", "bossId": "azt_b02", "bossZh": "烟雾镜夜豹神特斯卡特利波卡", "rarity": "mythic", "rarityZh": "神话", "elem": "bleed", "icon": "../assets/dd_atlases/atlas_eq_mesoamerica_eclipse.webp#dd_tile=10x5:1,0", "stats": {"lifesteal": 0.11, "statusPotency": 28, "dmgPct": 42, "prot": -8}, "category": "weapon", "subTypeZh": "短刃", "en_name": "Ancestral Tezcatlipoca Dagger", "regionEn": "Mesoamerica Eclipse · Obsidian Altar"}, {"id": "mesoamerica_eclipse_eq_03", "name": "冥界骷髅·帽冠", "region": "mesoamerica_eclipse", "regionZh": "日蚀神庙·米克特兰死界", "slot": "hat", "slotZh": "帽子", "dropSource": "boss", "bossId": "azt_b03", "bossZh": "冥界骷髅帝王米克特兰特库特利", "rarity": "mythic", "rarityZh": "神话", "elem": "bleed", "icon": "../assets/dd_atlases/atlas_eq_mesoamerica_eclipse.webp#dd_tile=10x5:2,0", "stats": {"maxHp": 40, "lifesteal": 0.08, "res_bleed": 28, "dodge": -8}, "category": "hat", "subTypeZh": "帽冠", "en_name": "Ancestral Mictlan Cowl", "regionEn": "Mesoamerica Eclipse · Obsidian Altar"}, {"id": "mesoamerica_eclipse_eq_04", "name": "血阳战神·战袍", "region": "mesoamerica_eclipse", "regionZh": "日蚀神庙·米克特兰死界", "slot": "clothes", "slotZh": "衣服", "dropSource": "boss", "bossId": "azt_b04", "bossZh": "血阳战神维齐洛波奇特利", "rarity": "mythic", "rarityZh": "神话", "elem": "bleed", "icon": "../assets/dd_atlases/atlas_eq_mesoamerica_eclipse.webp#dd_tile=10x5:3,0", "stats": {"lowLightCrit": 25, "critDmg": 41, "executeBonus": 30, "maxHp": -10}, "category": "clothes", "subTypeZh": "战袍", "en_name": "Ancestral Pyre Mail", "regionEn": "Mesoamerica Eclipse · Obsidian Altar"}, {"id": "mesoamerica_eclipse_eq_05", "name": "蛇裙大地·战裤", "region": "mesoamerica_eclipse", "regionZh": "日蚀神庙·米克特兰死界", "slot": "pants", "slotZh": "裤子", "dropSource": "boss", "bossId": "azt_b05", "bossZh": "蛇裙大地母神科亚特利库埃", "rarity": "mythic", "rarityZh": "神话", "elem": "bleed", "icon": "../assets/dd_atlases/atlas_eq_mesoamerica_eclipse.webp#dd_tile=10x5:4,0", "stats": {"prot": 22, "deathblowResist": 27, "res_burn": 33, "spd": -2}, "category": "pants", "subTypeZh": "战裤", "en_name": "Ancestral Aztec Leggings", "regionEn": "Mesoamerica Eclipse · Obsidian Altar"}, {"id": "mesoamerica_eclipse_eq_06", "name": "西巴尔巴·战靴", "region": "mesoamerica_eclipse", "regionZh": "日蚀神庙·米克特兰死界", "slot": "shoes", "slotZh": "鞋子", "dropSource": "boss", "bossId": "azt_b06", "bossZh": "西巴尔巴血蝠之王卡马佐茨", "rarity": "mythic", "rarityZh": "神话", "elem": "bleed", "icon": "../assets/dd_atlases/atlas_eq_mesoamerica_eclipse.webp#dd_tile=10x5:5,0", "stats": {"spd": 5, "lowLightDmg": 28, "dodge": 32, "stressResist": -16}, "category": "shoes", "subTypeZh": "战靴", "en_name": "Ancestral Obsidian Treads", "regionEn": "Mesoamerica Eclipse · Obsidian Altar"}, {"id": "mesoamerica_eclipse_eq_07", "name": "玛雅风暴·护腕", "region": "mesoamerica_eclipse", "regionZh": "日蚀神庙·米克特兰死界", "slot": "bracer", "slotZh": "护腕", "dropSource": "boss", "bossId": "azt_b07", "bossZh": "玛雅风暴羽蛇库库尔坎", "rarity": "mythic", "rarityZh": "神话", "elem": "bleed", "icon": "../assets/dd_atlases/atlas_eq_mesoamerica_eclipse.webp#dd_tile=10x5:6,0", "stats": {"dmgPct": 35, "armorPen": 31, "lifesteal": 0.08, "stressTakenPct": 20}, "category": "bracer", "subTypeZh": "护腕", "en_name": "Ancestral Tezcatlipoca Wraps", "regionEn": "Mesoamerica Eclipse · Obsidian Altar"}, {"id": "mesoamerica_eclipse_eq_08", "name": "腐朽铃冠·戒指", "region": "mesoamerica_eclipse", "regionZh": "日蚀神庙·米克特兰死界", "slot": "acc_c", "slotZh": "奇物护符", "dropSource": "boss", "bossId": "azt_b08", "bossZh": "腐朽铃冠死神阿普奇", "rarity": "mythic", "rarityZh": "神话", "elem": "bleed", "icon": "../assets/dd_atlases/atlas_eq_mesoamerica_eclipse.webp#dd_tile=10x5:7,0", "stats": {"reactDmgPct": 36, "lowLightCrit": 23, "procRate": 23, "prot": -7}, "category": "accessory", "subTypeZh": "戒指", "en_name": "Ancestral Mictlan Crest", "regionEn": "Mesoamerica Eclipse · Obsidian Altar"}, {"id": "mesoamerica_eclipse_eq_09", "name": "雷暴玉面·护符", "region": "mesoamerica_eclipse", "regionZh": "日蚀神庙·米克特兰死界", "slot": "acc_r", "slotZh": "右饰品", "dropSource": "boss", "bossId": "azt_b09", "bossZh": "雷暴玉面雨神特拉洛克", "rarity": "mythic", "rarityZh": "神话", "elem": "bleed", "icon": "../assets/dd_atlases/atlas_eq_mesoamerica_eclipse.webp#dd_tile=10x5:8,0", "stats": {"healPct": 46, "lifesteal": 0.07, "maxHp": 14, "spd": -2}, "category": "accessory", "subTypeZh": "护符", "en_name": "Ancestral Pyre Amulet", "regionEn": "Mesoamerica Eclipse · Obsidian Altar"}, {"id": "mesoamerica_eclipse_eq_10", "name": "剥皮之主·长剑", "region": "mesoamerica_eclipse", "regionZh": "日蚀神庙·米克特兰死界", "slot": "weapon_l", "slotZh": "左手武器", "dropSource": "boss", "bossId": "azt_b10", "bossZh": "剥皮之主西佩托特克", "rarity": "mythic", "rarityZh": "神话", "elem": "void", "icon": "../assets/dd_atlases/atlas_eq_mesoamerica_eclipse.webp#dd_tile=10x5:9,0", "stats": {"executeBonus": 39, "lowLightDmg": 33, "acc": 16, "maxHp": -9}, "category": "weapon", "subTypeZh": "长剑", "en_name": "Ancestral Aztec Greatsword", "regionEn": "Mesoamerica Eclipse · Obsidian Altar"}, {"id": "mesoamerica_eclipse_eq_11", "name": "失落黑曜石锯剑·副手盾", "region": "mesoamerica_eclipse", "regionZh": "日蚀神庙·米克特兰死界", "slot": "weapon_r", "slotZh": "右手武器", "dropSource": "boss", "bossId": "azt_b01", "bossZh": "堕落羽蛇神魁札尔科亚特尔", "rarity": "legendary", "rarityZh": "传说", "elem": "void", "icon": "../assets/dd_atlases/atlas_eq_mesoamerica_eclipse.webp#dd_tile=10x5:0,1", "stats": {"lowLightDmg": 28, "dmgPct": 20, "acc": 8, "stressResist": -14}, "category": "weapon", "subTypeZh": "副手盾", "en_name": "Sovereign Obsidian Scepter", "regionEn": "Mesoamerica Eclipse · Obsidian Altar"}, {"id": "mesoamerica_eclipse_eq_12", "name": "失落美洲豹战盔·法师帽", "region": "mesoamerica_eclipse", "regionZh": "日蚀神庙·米克特兰死界", "slot": "hat", "slotZh": "帽子", "dropSource": "boss", "bossId": "azt_b02", "bossZh": "烟雾镜夜豹神特斯卡特利波卡", "rarity": "legendary", "rarityZh": "传说", "elem": "void", "icon": "../assets/dd_atlases/atlas_eq_mesoamerica_eclipse.webp#dd_tile=10x5:1,1", "stats": {"statusPotency": 26, "lifesteal": 0.08, "procRate": 14, "prot": -6}, "category": "hat", "subTypeZh": "法师帽", "en_name": "Obsidian Eclipse Ritual Blade", "regionEn": "Mesoamerica Eclipse · Obsidian Altar"}, {"id": "mesoamerica_eclipse_eq_13", "name": "失落太阳历黄金盘·胸甲", "region": "mesoamerica_eclipse", "regionZh": "日蚀神庙·米克特兰死界", "slot": "clothes", "slotZh": "衣服", "dropSource": "boss", "bossId": "azt_b03", "bossZh": "冥界骷髅帝王米克特兰特库特利", "rarity": "legendary", "rarityZh": "传说", "elem": "void", "icon": "../assets/dd_atlases/atlas_eq_mesoamerica_eclipse.webp#dd_tile=10x5:2,1", "stats": {"maxHp": 16, "prot": 12, "res_bleed": 24}, "category": "clothes", "subTypeZh": "胸甲", "en_name": "Quetzalcoatl Jade Mask", "regionEn": "Mesoamerica Eclipse · Obsidian Altar"}, {"id": "mesoamerica_eclipse_eq_14", "name": "失落翡翠葬玉面具·护腿", "region": "mesoamerica_eclipse", "regionZh": "日蚀神庙·米克特兰死界", "slot": "pants", "slotZh": "裤子", "dropSource": "boss", "bossId": "azt_b04", "bossZh": "血阳战神维齐洛波奇特利", "rarity": "legendary", "rarityZh": "传说", "elem": "void", "icon": "../assets/dd_atlases/atlas_eq_mesoamerica_eclipse.webp#dd_tile=10x5:3,1", "stats": {"riposteBonus": 24, "lifesteal": 0.07, "dmgPct": 18, "dodge": -6}, "category": "pants", "subTypeZh": "护腿", "en_name": "Sovereign Tezcatlipoca Tassets", "regionEn": "Mesoamerica Eclipse · Obsidian Altar"}, {"id": "mesoamerica_eclipse_eq_15", "name": "失落挖心黑曜祭匕·疾风靴", "region": "mesoamerica_eclipse", "regionZh": "日蚀神庙·米克特兰死界", "slot": "shoes", "slotZh": "鞋子", "dropSource": "boss", "bossId": "azt_b05", "bossZh": "蛇裙大地母神科亚特利库埃", "rarity": "legendary", "rarityZh": "传说", "elem": "void", "icon": "../assets/dd_atlases/atlas_eq_mesoamerica_eclipse.webp#dd_tile=10x5:4,1", "stats": {"spd": 4, "lowLightCrit": 14, "dodge": 10, "maxHp": -7}, "category": "shoes", "subTypeZh": "疾风靴", "en_name": "Sovereign Mictlan Striders", "regionEn": "Mesoamerica Eclipse · Obsidian Altar"}, {"id": "mesoamerica_eclipse_eq_16", "name": "失落骷髅血祭圣杯·符文臂甲", "region": "mesoamerica_eclipse", "regionZh": "日蚀神庙·米克特兰死界", "slot": "bracer", "slotZh": "护腕", "dropSource": "boss", "bossId": "azt_b06", "bossZh": "西巴尔巴血蝠之王卡马佐茨", "rarity": "legendary", "rarityZh": "传说", "elem": "void", "icon": "../assets/dd_atlases/atlas_eq_mesoamerica_eclipse.webp#dd_tile=10x5:5,1", "stats": {"critDmg": 30, "bonusVsMarked": 22, "lowLightDmg": 20, "stressTakenPct": 12}, "category": "bracer", "subTypeZh": "符文臂甲", "en_name": "Camazotz Blood-Wing Cloak", "regionEn": "Mesoamerica Eclipse · Obsidian Altar"}, {"id": "mesoamerica_eclipse_eq_17", "name": "失落雄鹰金羽盾·耳环", "region": "mesoamerica_eclipse", "regionZh": "日蚀神庙·米克特兰死界", "slot": "acc_l", "slotZh": "左饰品", "dropSource": "boss", "bossId": "azt_b07", "bossZh": "玛雅风暴羽蛇库库尔坎", "rarity": "legendary", "rarityZh": "传说", "elem": "void", "icon": "../assets/dd_atlases/atlas_eq_mesoamerica_eclipse.webp#dd_tile=10x5:6,1", "stats": {"armorPen": 22, "executeBonus": 22, "crit": 9, "prot": -6}, "category": "accessory", "subTypeZh": "耳环", "en_name": "Sovereign Pyre Signet", "regionEn": "Mesoamerica Eclipse · Obsidian Altar"}, {"id": "mesoamerica_eclipse_eq_18", "name": "失落冥界骨笛·吊坠", "region": "mesoamerica_eclipse", "regionZh": "日蚀神庙·米克特兰死界", "slot": "acc_c", "slotZh": "奇物护符", "dropSource": "boss", "bossId": "azt_b08", "bossZh": "腐朽铃冠死神阿普奇", "rarity": "legendary", "rarityZh": "传说", "elem": "void", "icon": "../assets/dd_atlases/atlas_eq_mesoamerica_eclipse.webp#dd_tile=10x5:7,1", "stats": {"reactDmgPct": 26, "statusPotency": 22, "skillHaste": 12, "stressResist": -12}, "category": "accessory", "subTypeZh": "吊坠", "en_name": "Sovereign Aztec Idol", "regionEn": "Mesoamerica Eclipse · Obsidian Altar"}, {"id": "mesoamerica_eclipse_eq_19", "name": "失落绿松石火蛇戒·法杖", "region": "mesoamerica_eclipse", "regionZh": "日蚀神庙·米克特兰死界", "slot": "weapon_l", "slotZh": "左手武器", "dropSource": "boss", "bossId": "azt_b09", "bossZh": "雷暴玉面雨神特拉洛克", "rarity": "legendary", "rarityZh": "传说", "elem": "poison", "icon": "../assets/dd_atlases/atlas_eq_mesoamerica_eclipse.webp#dd_tile=10x5:8,1", "stats": {"healPct": 22, "stressResist": 18, "res_burn": 20}, "category": "weapon", "subTypeZh": "法杖", "en_name": "Sovereign Obsidian Cleaver", "regionEn": "Mesoamerica Eclipse · Obsidian Altar"}, {"id": "mesoamerica_eclipse_eq_20", "name": "失落日蚀石盘护符·魔导书", "region": "mesoamerica_eclipse", "regionZh": "日蚀神庙·米克特兰死界", "slot": "weapon_r", "slotZh": "右手武器", "dropSource": "boss", "bossId": "azt_b10", "bossZh": "剥皮之主西佩托特克", "rarity": "legendary", "rarityZh": "传说", "elem": "poison", "icon": "../assets/dd_atlases/atlas_eq_mesoamerica_eclipse.webp#dd_tile=10x5:9,1", "stats": {"dmgPct": 26, "crit": 12, "lowLightDmg": 24, "maxHp": -8}, "category": "weapon", "subTypeZh": "魔导书", "en_name": "Tezcatlipoca Smoking Mirror", "regionEn": "Mesoamerica Eclipse · Obsidian Altar"}, {"id": "mesoamerica_eclipse_eq_21", "name": "染血卡马佐茨蝠翼·头盔", "region": "mesoamerica_eclipse", "regionZh": "日蚀神庙·米克特兰死界", "slot": "hat", "slotZh": "帽子", "dropSource": "elite", "bossId": null, "bossZh": null, "rarity": "epic", "rarityZh": "史诗", "elem": "poison", "icon": "../assets/dd_atlases/atlas_eq_mesoamerica_eclipse.webp#dd_tile=10x5:0,2", "stats": {"acc": 13, "stressResist": 12}, "category": "hat", "subTypeZh": "头盔", "en_name": "Eclipse Helm", "regionEn": "Mesoamerica Eclipse · Obsidian Altar"}, {"id": "mesoamerica_eclipse_eq_22", "name": "禁断库库尔坎风暴·礼服", "region": "mesoamerica_eclipse", "regionZh": "日蚀神庙·米克特兰死界", "slot": "clothes", "slotZh": "衣服", "dropSource": "elite", "bossId": null, "bossZh": null, "rarity": "epic", "rarityZh": "史诗", "elem": "poison", "icon": "../assets/dd_atlases/atlas_eq_mesoamerica_eclipse.webp#dd_tile=10x5:1,2", "stats": {"maxHp": 16, "prot": 8}, "category": "clothes", "subTypeZh": "礼服", "en_name": "Obsidian Mail", "regionEn": "Mesoamerica Eclipse · Obsidian Altar"}, {"id": "mesoamerica_eclipse_eq_23", "name": "禁断阿普奇腐朽骨·长裙裤", "region": "mesoamerica_eclipse", "regionZh": "日蚀神庙·米克特兰死界", "slot": "pants", "slotZh": "裤子", "dropSource": "elite", "bossId": null, "bossZh": null, "rarity": "epic", "rarityZh": "史诗", "elem": "poison", "icon": "../assets/dd_atlases/atlas_eq_mesoamerica_eclipse.webp#dd_tile=10x5:2,2", "stats": {"maxHp": 12, "dodge": 8}, "category": "pants", "subTypeZh": "长裙裤", "en_name": "Bloodsun Greaves", "regionEn": "Mesoamerica Eclipse · Obsidian Altar"}, {"id": "mesoamerica_eclipse_eq_24", "name": "秘纹特拉洛克雨神·轻履", "region": "mesoamerica_eclipse", "regionZh": "日蚀神庙·米克特兰死界", "slot": "shoes", "slotZh": "鞋子", "dropSource": "elite", "bossId": null, "bossZh": null, "rarity": "epic", "rarityZh": "史诗", "elem": "poison", "icon": "../assets/dd_atlases/atlas_eq_mesoamerica_eclipse.webp#dd_tile=10x5:3,2", "stats": {"spd": 3, "dodge": 9}, "category": "shoes", "subTypeZh": "轻履", "en_name": "Quetzal Sabatons", "regionEn": "Mesoamerica Eclipse · Obsidian Altar"}, {"id": "mesoamerica_eclipse_eq_25", "name": "秘纹剥皮金饰坠·手环", "region": "mesoamerica_eclipse", "regionZh": "日蚀神庙·米克特兰死界", "slot": "bracer", "slotZh": "护腕", "dropSource": "elite", "bossId": null, "bossZh": null, "rarity": "epic", "rarityZh": "史诗", "elem": "poison", "icon": "../assets/dd_atlases/atlas_eq_mesoamerica_eclipse.webp#dd_tile=10x5:4,2", "stats": {"crit": 7, "reactDmgPct": 16}, "category": "bracer", "subTypeZh": "手环", "en_name": "Tezcatlipoca Gauntlets", "regionEn": "Mesoamerica Eclipse · Obsidian Altar"}, {"id": "mesoamerica_eclipse_eq_26", "name": "染血黑曜石锯剑·指环", "region": "mesoamerica_eclipse", "regionZh": "日蚀神庙·米克特兰死界", "slot": "acc_l", "slotZh": "左饰品", "dropSource": "elite", "bossId": null, "bossZh": null, "rarity": "epic", "rarityZh": "史诗", "elem": "poison", "icon": "../assets/dd_atlases/atlas_eq_mesoamerica_eclipse.webp#dd_tile=10x5:5,2", "stats": {"reactDmgPct": 15, "crit": 5, "goldBonus": 10}, "category": "accessory", "subTypeZh": "指环", "en_name": "Jaguar Ring", "regionEn": "Mesoamerica Eclipse · Obsidian Altar"}, {"id": "mesoamerica_eclipse_eq_27", "name": "染血美洲豹战盔·挂饰", "region": "mesoamerica_eclipse", "regionZh": "日蚀神庙·米克特兰死界", "slot": "acc_r", "slotZh": "右饰品", "dropSource": "elite", "bossId": null, "bossZh": null, "rarity": "epic", "rarityZh": "史诗", "elem": "poison", "icon": "../assets/dd_atlases/atlas_eq_mesoamerica_eclipse.webp#dd_tile=10x5:6,2", "stats": {"stressResist": 14, "reactDmgPct": 13, "healPct": 10}, "category": "accessory", "subTypeZh": "挂饰", "en_name": "Camazotz Talisman", "regionEn": "Mesoamerica Eclipse · Obsidian Altar"}, {"id": "mesoamerica_eclipse_eq_28", "name": "秘纹太阳历黄金盘·秘典", "region": "mesoamerica_eclipse", "regionZh": "日蚀神庙·米克特兰死界", "slot": "weapon_l", "slotZh": "左手武器", "dropSource": "elite", "bossId": null, "bossZh": null, "rarity": "epic", "rarityZh": "史诗", "elem": "bleed", "icon": "../assets/dd_atlases/atlas_eq_mesoamerica_eclipse.webp#dd_tile=10x5:7,2", "stats": {"dmgPct": 19, "acc": 6}, "category": "weapon", "subTypeZh": "秘典", "en_name": "Mictlan Cleaver", "regionEn": "Mesoamerica Eclipse · Obsidian Altar"}, {"id": "mesoamerica_eclipse_eq_29", "name": "染血翡翠葬玉面具·灵匕", "region": "mesoamerica_eclipse", "regionZh": "日蚀神庙·米克特兰死界", "slot": "weapon_r", "slotZh": "右手武器", "dropSource": "elite", "bossId": null, "bossZh": null, "rarity": "epic", "rarityZh": "史诗", "elem": "bleed", "icon": "../assets/dd_atlases/atlas_eq_mesoamerica_eclipse.webp#dd_tile=10x5:8,2", "stats": {"dmgPct": 13, "acc": 12}, "category": "weapon", "subTypeZh": "灵匕", "en_name": "Solar-Rite Scepter", "regionEn": "Mesoamerica Eclipse · Obsidian Altar"}, {"id": "mesoamerica_eclipse_eq_30", "name": "秘纹挖心黑曜祭匕·礼帽", "region": "mesoamerica_eclipse", "regionZh": "日蚀神庙·米克特兰死界", "slot": "hat", "slotZh": "帽子", "dropSource": "elite", "bossId": null, "bossZh": null, "rarity": "epic", "rarityZh": "史诗", "elem": "bleed", "icon": "../assets/dd_atlases/atlas_eq_mesoamerica_eclipse.webp#dd_tile=10x5:9,2", "stats": {"acc": 13, "stressResist": 12}, "category": "hat", "subTypeZh": "礼帽", "en_name": "Feathered Mask", "regionEn": "Mesoamerica Eclipse · Obsidian Altar"}, {"id": "mesoamerica_eclipse_eq_31", "name": "秘纹骷髅血祭圣杯·风衣", "region": "mesoamerica_eclipse", "regionZh": "日蚀神庙·米克特兰死界", "slot": "clothes", "slotZh": "衣服", "dropSource": "elite", "bossId": null, "bossZh": null, "rarity": "epic", "rarityZh": "史诗", "elem": "bleed", "icon": "../assets/dd_atlases/atlas_eq_mesoamerica_eclipse.webp#dd_tile=10x5:0,3", "stats": {"maxHp": 16, "prot": 8}, "category": "clothes", "subTypeZh": "风衣", "en_name": "Pyre Mantle", "regionEn": "Mesoamerica Eclipse · Obsidian Altar"}, {"id": "mesoamerica_eclipse_eq_32", "name": "古神雄鹰金羽盾·胫甲", "region": "mesoamerica_eclipse", "regionZh": "日蚀神庙·米克特兰死界", "slot": "pants", "slotZh": "裤子", "dropSource": "elite", "bossId": null, "bossZh": null, "rarity": "epic", "rarityZh": "史诗", "elem": "bleed", "icon": "../assets/dd_atlases/atlas_eq_mesoamerica_eclipse.webp#dd_tile=10x5:1,3", "stats": {"maxHp": 12, "dodge": 8}, "category": "pants", "subTypeZh": "胫甲", "en_name": "Cinnabar Tassets", "regionEn": "Mesoamerica Eclipse · Obsidian Altar"}, {"id": "mesoamerica_eclipse_eq_33", "name": "淬炼冥界骨笛·长靴", "region": "mesoamerica_eclipse", "regionZh": "日蚀神庙·米克特兰死界", "slot": "shoes", "slotZh": "鞋子", "dropSource": "elite", "bossId": null, "bossZh": null, "rarity": "epic", "rarityZh": "史诗", "elem": "bleed", "icon": "../assets/dd_atlases/atlas_eq_mesoamerica_eclipse.webp#dd_tile=10x5:2,3", "stats": {"spd": 3, "dodge": 9}, "category": "shoes", "subTypeZh": "长靴", "en_name": "Umbral Striders", "regionEn": "Mesoamerica Eclipse · Obsidian Altar"}, {"id": "mesoamerica_eclipse_eq_34", "name": "淬炼绿松石火蛇戒·袖甲", "region": "mesoamerica_eclipse", "regionZh": "日蚀神庙·米克特兰死界", "slot": "bracer", "slotZh": "护腕", "dropSource": "elite", "bossId": null, "bossZh": null, "rarity": "epic", "rarityZh": "史诗", "elem": "bleed", "icon": "../assets/dd_atlases/atlas_eq_mesoamerica_eclipse.webp#dd_tile=10x5:3,3", "stats": {"crit": 7, "reactDmgPct": 16}, "category": "bracer", "subTypeZh": "袖甲", "en_name": "Aztec Cuffs", "regionEn": "Mesoamerica Eclipse · Obsidian Altar"}, {"id": "mesoamerica_eclipse_eq_35", "name": "染血日蚀石盘护符·耳坠", "region": "mesoamerica_eclipse", "regionZh": "日蚀神庙·米克特兰死界", "slot": "acc_c", "slotZh": "奇物护符", "dropSource": "elite", "bossId": null, "bossZh": null, "rarity": "epic", "rarityZh": "史诗", "elem": "bleed", "icon": "../assets/dd_atlases/atlas_eq_mesoamerica_eclipse.webp#dd_tile=10x5:4,3", "stats": {"reactDmgPct": 15, "crit": 5, "goldBonus": 10, "deathblowResist": 4}, "category": "accessory", "subTypeZh": "耳坠", "en_name": "Sacrificial Crest", "regionEn": "Mesoamerica Eclipse · Obsidian Altar"}, {"id": "mesoamerica_eclipse_eq_36", "name": "青铜奇物·圣徽", "region": "mesoamerica_eclipse", "regionZh": "日蚀神庙·米克特兰死界", "slot": "acc_r", "slotZh": "右饰品", "dropSource": "normal", "bossId": null, "bossZh": null, "rarity": "rare", "rarityZh": "精良", "elem": "bleed", "icon": "../assets/dd_atlases/atlas_eq_mesoamerica_eclipse.webp#dd_tile=10x5:5,3", "stats": {"stressResist": 12, "reactDmgPct": 11, "healPct": 9}, "category": "accessory", "subTypeZh": "圣徽", "en_name": "Jade Amulet", "regionEn": "Mesoamerica Eclipse · Obsidian Altar"}, {"id": "mesoamerica_eclipse_eq_37", "name": "青铜武器·战刃", "region": "mesoamerica_eclipse", "regionZh": "日蚀神庙·米克特兰死界", "slot": "weapon_l", "slotZh": "左手武器", "dropSource": "normal", "bossId": null, "bossZh": null, "rarity": "rare", "rarityZh": "精良", "elem": "void", "icon": "../assets/dd_atlases/atlas_eq_mesoamerica_eclipse.webp#dd_tile=10x5:6,3", "stats": {"dmgPct": 16, "acc": 5}, "category": "weapon", "subTypeZh": "战刃", "en_name": "Flint Blade", "regionEn": "Mesoamerica Eclipse · Obsidian Altar"}, {"id": "mesoamerica_eclipse_eq_38", "name": "荒原防具·短刃", "region": "mesoamerica_eclipse", "regionZh": "日蚀神庙·米克特兰死界", "slot": "weapon_r", "slotZh": "右手武器", "dropSource": "normal", "bossId": null, "bossZh": null, "rarity": "rare", "rarityZh": "精良", "elem": "void", "icon": "../assets/dd_atlases/atlas_eq_mesoamerica_eclipse.webp#dd_tile=10x5:7,3", "stats": {"dmgPct": 11, "acc": 10}, "category": "weapon", "subTypeZh": "短刃", "en_name": "Jungle Dirk", "regionEn": "Mesoamerica Eclipse · Obsidian Altar"}, {"id": "mesoamerica_eclipse_eq_39", "name": "青铜护符·帽冠", "region": "mesoamerica_eclipse", "regionZh": "日蚀神庙·米克特兰死界", "slot": "hat", "slotZh": "帽子", "dropSource": "normal", "bossId": null, "bossZh": null, "rarity": "rare", "rarityZh": "精良", "elem": "void", "icon": "../assets/dd_atlases/atlas_eq_mesoamerica_eclipse.webp#dd_tile=10x5:8,3", "stats": {"acc": 12, "stressResist": 10}, "category": "hat", "subTypeZh": "帽冠", "en_name": "Sunstone Hood", "regionEn": "Mesoamerica Eclipse · Obsidian Altar"}, {"id": "mesoamerica_eclipse_eq_40", "name": "行者圣物·战袍", "region": "mesoamerica_eclipse", "regionZh": "日蚀神庙·米克特兰死界", "slot": "clothes", "slotZh": "衣服", "dropSource": "normal", "bossId": null, "bossZh": null, "rarity": "rare", "rarityZh": "精良", "elem": "void", "icon": "../assets/dd_atlases/atlas_eq_mesoamerica_eclipse.webp#dd_tile=10x5:9,3", "stats": {"maxHp": 14, "prot": 7}, "category": "clothes", "subTypeZh": "战袍", "en_name": "Macuahuitl Vestments", "regionEn": "Mesoamerica Eclipse · Obsidian Altar"}, {"id": "mesoamerica_eclipse_eq_41", "name": "荒原徽章·战裤", "region": "mesoamerica_eclipse", "regionZh": "日蚀神庙·米克特兰死界", "slot": "pants", "slotZh": "裤子", "dropSource": "normal", "bossId": null, "bossZh": null, "rarity": "rare", "rarityZh": "精良", "elem": "void", "icon": "../assets/dd_atlases/atlas_eq_mesoamerica_eclipse.webp#dd_tile=10x5:0,4", "stats": {"maxHp": 10, "dodge": 7}, "category": "pants", "subTypeZh": "战裤", "en_name": "Amber Leggings", "regionEn": "Mesoamerica Eclipse · Obsidian Altar"}, {"id": "mesoamerica_eclipse_eq_42", "name": "行者奇物·战靴", "region": "mesoamerica_eclipse", "regionZh": "日蚀神庙·米克特兰死界", "slot": "shoes", "slotZh": "鞋子", "dropSource": "normal", "bossId": null, "bossZh": null, "rarity": "rare", "rarityZh": "精良", "elem": "void", "icon": "../assets/dd_atlases/atlas_eq_mesoamerica_eclipse.webp#dd_tile=10x5:1,4", "stats": {"spd": 3, "dodge": 8}, "category": "shoes", "subTypeZh": "战靴", "en_name": "Copal Treads", "regionEn": "Mesoamerica Eclipse · Obsidian Altar"}, {"id": "mesoamerica_eclipse_eq_43", "name": "古旧武器·护腕", "region": "mesoamerica_eclipse", "regionZh": "日蚀神庙·米克特兰死界", "slot": "bracer", "slotZh": "护腕", "dropSource": "normal", "bossId": null, "bossZh": null, "rarity": "rare", "rarityZh": "精良", "elem": "void", "icon": "../assets/dd_atlases/atlas_eq_mesoamerica_eclipse.webp#dd_tile=10x5:2,4", "stats": {"crit": 6, "reactDmgPct": 14}, "category": "bracer", "subTypeZh": "护腕", "en_name": "Steppe Vambraces", "regionEn": "Mesoamerica Eclipse · Obsidian Altar"}, {"id": "mesoamerica_eclipse_eq_44", "name": "青铜防具·戒指", "region": "mesoamerica_eclipse", "regionZh": "日蚀神庙·米克特兰死界", "slot": "acc_l", "slotZh": "左饰品", "dropSource": "normal", "bossId": null, "bossZh": null, "rarity": "uncommon", "rarityZh": "优秀", "elem": "void", "icon": "../assets/dd_atlases/atlas_eq_mesoamerica_eclipse.webp#dd_tile=10x5:3,4", "stats": {"reactDmgPct": 11, "crit": 4, "goldBonus": 8}, "category": "accessory", "subTypeZh": "戒指", "en_name": "Serpent Band", "regionEn": "Mesoamerica Eclipse · Obsidian Altar"}, {"id": "mesoamerica_eclipse_eq_45", "name": "行者护符·护符", "region": "mesoamerica_eclipse", "regionZh": "日蚀神庙·米克特兰死界", "slot": "acc_c", "slotZh": "奇物护符", "dropSource": "normal", "bossId": null, "bossZh": null, "rarity": "uncommon", "rarityZh": "优秀", "elem": "void", "icon": "../assets/dd_atlases/atlas_eq_mesoamerica_eclipse.webp#dd_tile=10x5:4,4", "stats": {"stressResist": 10, "reactDmgPct": 9, "healPct": 8, "deathblowResist": 4}, "category": "accessory", "subTypeZh": "护符", "en_name": "Totem Censer", "regionEn": "Mesoamerica Eclipse · Obsidian Altar"}, {"id": "mesoamerica_eclipse_eq_46", "name": "荒原圣物·长剑", "region": "mesoamerica_eclipse", "regionZh": "日蚀神庙·米克特兰死界", "slot": "weapon_l", "slotZh": "左手武器", "dropSource": "normal", "bossId": null, "bossZh": null, "rarity": "uncommon", "rarityZh": "优秀", "elem": "poison", "icon": "../assets/dd_atlases/atlas_eq_mesoamerica_eclipse.webp#dd_tile=10x5:5,4", "stats": {"dmgPct": 14, "acc": 5}, "category": "weapon", "subTypeZh": "长剑", "en_name": "Feather Waraxe", "regionEn": "Mesoamerica Eclipse · Obsidian Altar"}, {"id": "mesoamerica_eclipse_eq_47", "name": "荒原徽章·副手盾", "region": "mesoamerica_eclipse", "regionZh": "日蚀神庙·米克特兰死界", "slot": "weapon_r", "slotZh": "右手武器", "dropSource": "normal", "bossId": null, "bossZh": null, "rarity": "uncommon", "rarityZh": "优秀", "elem": "poison", "icon": "../assets/dd_atlases/atlas_eq_mesoamerica_eclipse.webp#dd_tile=10x5:6,4", "stats": {"dmgPct": 9, "acc": 10}, "category": "weapon", "subTypeZh": "副手盾", "en_name": "Cacao Dagger", "regionEn": "Mesoamerica Eclipse · Obsidian Altar"}, {"id": "mesoamerica_eclipse_eq_48", "name": "古旧奇物·法师帽", "region": "mesoamerica_eclipse", "regionZh": "日蚀神庙·米克特兰死界", "slot": "hat", "slotZh": "帽子", "dropSource": "normal", "bossId": null, "bossZh": null, "rarity": "uncommon", "rarityZh": "优秀", "elem": "poison", "icon": "../assets/dd_atlases/atlas_eq_mesoamerica_eclipse.webp#dd_tile=10x5:7,4", "stats": {"acc": 10, "stressResist": 9}, "category": "hat", "subTypeZh": "法师帽", "en_name": "Turquoise Cowl", "regionEn": "Mesoamerica Eclipse · Obsidian Altar"}, {"id": "mesoamerica_eclipse_eq_49", "name": "青铜武器·胸甲", "region": "mesoamerica_eclipse", "regionZh": "日蚀神庙·米克特兰死界", "slot": "clothes", "slotZh": "衣服", "dropSource": "normal", "bossId": null, "bossZh": null, "rarity": "uncommon", "rarityZh": "优秀", "elem": "poison", "icon": "../assets/dd_atlases/atlas_eq_mesoamerica_eclipse.webp#dd_tile=10x5:8,4", "stats": {"maxHp": 12, "prot": 6}, "category": "clothes", "subTypeZh": "胸甲", "en_name": "Atlatl Robe", "regionEn": "Mesoamerica Eclipse · Obsidian Altar"}, {"id": "mesoamerica_eclipse_eq_50", "name": "荒原防具·护腿", "region": "mesoamerica_eclipse", "regionZh": "日蚀神庙·米克特兰死界", "slot": "pants", "slotZh": "裤子", "dropSource": "normal", "bossId": null, "bossZh": null, "rarity": "uncommon", "rarityZh": "优秀", "elem": "poison", "icon": "../assets/dd_atlases/atlas_eq_mesoamerica_eclipse.webp#dd_tile=10x5:9,4", "stats": {"maxHp": 9, "dodge": 6}, "category": "pants", "subTypeZh": "护腿", "en_name": "Dusk Trousers", "regionEn": "Mesoamerica Eclipse · Obsidian Altar"}, {"id": "rlyeh_abyss_eq_01", "name": "父神达贡·战刃", "region": "rlyeh_abyss", "regionZh": "拉莱耶深渊·极暗禁区", "slot": "weapon_l", "slotZh": "左手武器", "dropSource": "boss", "bossId": "cth_b01", "bossZh": "父神达贡", "rarity": "mythic", "rarityZh": "神话", "elem": "void", "icon": "../assets/dd_atlases/atlas_eq_rlyeh_abyss.webp#dd_tile=10x5:0,0", "stats": {"dmgPct": 39, "critDmg": 38, "armorPen": 27, "stressTakenPct": 18}, "category": "weapon", "subTypeZh": "战刃", "en_name": "Ancestral Eldritch Cleaver", "regionEn": "R'lyeh Abyss · Sunken Star-Citadel"}, {"id": "rlyeh_abyss_eq_02", "name": "母神海德·短刃", "region": "rlyeh_abyss", "regionZh": "拉莱耶深渊·极暗禁区", "slot": "weapon_r", "slotZh": "右手武器", "dropSource": "boss", "bossId": "cth_b02", "bossZh": "母神海德拉", "rarity": "mythic", "rarityZh": "神话", "elem": "void", "icon": "../assets/dd_atlases/atlas_eq_rlyeh_abyss.webp#dd_tile=10x5:1,0", "stats": {"reactDmgPct": 38, "procRate": 26, "statusPotency": 30, "stressResist": -18}, "category": "weapon", "subTypeZh": "短刃", "en_name": "Ancestral Yog-Sothoth Dagger", "regionEn": "R'lyeh Abyss · Sunken Star-Citadel"}, {"id": "rlyeh_abyss_eq_03", "name": "黄衣之王·帽冠", "region": "rlyeh_abyss", "regionZh": "拉莱耶深渊·极暗禁区", "slot": "hat", "slotZh": "帽子", "dropSource": "boss", "bossId": "cth_b03", "bossZh": "黄衣之王哈斯塔", "rarity": "mythic", "rarityZh": "神话", "elem": "void", "icon": "../assets/dd_atlases/atlas_eq_rlyeh_abyss.webp#dd_tile=10x5:2,0", "stats": {"maxHp": 25, "prot": 18, "deathblowResist": 27, "stressTakenPct": 14}, "category": "hat", "subTypeZh": "帽冠", "en_name": "Ancestral Nyarlathotep Cowl", "regionEn": "R'lyeh Abyss · Sunken Star-Citadel"}, {"id": "rlyeh_abyss_eq_04", "name": "伟大沉睡·战袍", "region": "rlyeh_abyss", "regionZh": "拉莱耶深渊·极暗禁区", "slot": "clothes", "slotZh": "衣服", "dropSource": "boss", "bossId": "cth_b04", "bossZh": "伟大沉睡者克苏鲁", "rarity": "mythic", "rarityZh": "神话", "elem": "void", "icon": "../assets/dd_atlases/atlas_eq_rlyeh_abyss.webp#dd_tile=10x5:3,0", "stats": {"crit": 20, "lowLightDmg": 34, "executeBonus": 30, "maxHp": -12}, "category": "clothes", "subTypeZh": "战袍", "en_name": "Ancestral Sunken Mail", "regionEn": "R'lyeh Abyss · Sunken Star-Citadel"}, {"id": "rlyeh_abyss_eq_05", "name": "伏行之混·战裤", "region": "rlyeh_abyss", "regionZh": "拉莱耶深渊·极暗禁区", "slot": "pants", "slotZh": "裤子", "dropSource": "boss", "bossId": "cth_b05", "bossZh": "伏行之混沌奈亚拉托提普", "rarity": "mythic", "rarityZh": "神话", "elem": "void", "icon": "../assets/dd_atlases/atlas_eq_rlyeh_abyss.webp#dd_tile=10x5:4,0", "stats": {"prot": 22, "riposteBonus": 34, "res_debuff": 30, "spd": -3}, "category": "pants", "subTypeZh": "战裤", "en_name": "Ancestral Shoggoth Leggings", "regionEn": "R'lyeh Abyss · Sunken Star-Citadel"}, {"id": "rlyeh_abyss_eq_06", "name": "黑山羊莎·战靴", "region": "rlyeh_abyss", "regionZh": "拉莱耶深渊·极暗禁区", "slot": "shoes", "slotZh": "鞋子", "dropSource": "boss", "bossId": "cth_b06", "bossZh": "黑山羊莎布·尼古拉丝", "rarity": "mythic", "rarityZh": "神话", "elem": "void", "icon": "../assets/dd_atlases/atlas_eq_rlyeh_abyss.webp#dd_tile=10x5:5,0", "stats": {"spd": 6, "skillHaste": 24, "dodge": 16, "stressTakenPct": 20}, "category": "shoes", "subTypeZh": "战靴", "en_name": "Ancestral Eldritch Treads", "regionEn": "R'lyeh Abyss · Sunken Star-Citadel"}, {"id": "rlyeh_abyss_eq_07", "name": "万物归一·护腕", "region": "rlyeh_abyss", "regionZh": "拉莱耶深渊·极暗禁区", "slot": "bracer", "slotZh": "护腕", "dropSource": "boss", "bossId": "cth_b07", "bossZh": "万物归一者犹格·索托斯", "rarity": "mythic", "rarityZh": "神话", "elem": "void", "icon": "../assets/dd_atlases/atlas_eq_rlyeh_abyss.webp#dd_tile=10x5:6,0", "stats": {"dmgPct": 40, "bonusVsMarked": 28, "lifesteal": 0.1, "dodge": -10}, "category": "bracer", "subTypeZh": "护腕", "en_name": "Ancestral Yog-Sothoth Wraps", "regionEn": "R'lyeh Abyss · Sunken Star-Citadel"}, {"id": "rlyeh_abyss_eq_08", "name": "盲目痴愚·戒指", "region": "rlyeh_abyss", "regionZh": "拉莱耶深渊·极暗禁区", "slot": "acc_l", "slotZh": "左饰品", "dropSource": "boss", "bossId": "cth_b08", "bossZh": "盲目痴愚之神阿撒托斯", "rarity": "mythic", "rarityZh": "神话", "elem": "void", "icon": "../assets/dd_atlases/atlas_eq_rlyeh_abyss.webp#dd_tile=10x5:7,0", "stats": {"critDmg": 42, "lowLightCrit": 22, "procRate": 20, "prot": -9}, "category": "accessory", "subTypeZh": "戒指", "en_name": "Ancestral Nyarlathotep Seal", "regionEn": "R'lyeh Abyss · Sunken Star-Citadel"}, {"id": "rlyeh_abyss_eq_09", "name": "恩凯沉睡·护符", "region": "rlyeh_abyss", "regionZh": "拉莱耶深渊·极暗禁区", "slot": "acc_r", "slotZh": "右饰品", "dropSource": "boss", "bossId": "cth_b09", "bossZh": "恩凯沉睡者撒托古亚", "rarity": "mythic", "rarityZh": "神话", "elem": "void", "icon": "../assets/dd_atlases/atlas_eq_rlyeh_abyss.webp#dd_tile=10x5:8,0", "stats": {"healPct": 34, "virtueBonus": 26, "skillHaste": 20, "dmgPct": -10}, "category": "accessory", "subTypeZh": "护符", "en_name": "Ancestral Sunken Amulet", "regionEn": "R'lyeh Abyss · Sunken Star-Citadel"}, {"id": "rlyeh_abyss_eq_10", "name": "风行者伊·长剑", "region": "rlyeh_abyss", "regionZh": "拉莱耶深渊·极暗禁区", "slot": "weapon_l", "slotZh": "左手武器", "dropSource": "boss", "bossId": "cth_b10", "bossZh": "风行者伊塔库亚", "rarity": "mythic", "rarityZh": "神话", "elem": "curse", "icon": "../assets/dd_atlases/atlas_eq_rlyeh_abyss.webp#dd_tile=10x5:9,0", "stats": {"armorPen": 32, "reactDmgPct": 34, "crit": 16, "maxHp": -11}, "category": "weapon", "subTypeZh": "长剑", "en_name": "R'lyeh Star-Abyss Carapace", "regionEn": "R'lyeh Abyss · Sunken Star-Citadel"}, {"id": "rlyeh_abyss_eq_11", "name": "失落死灵之书残本·副手盾", "region": "rlyeh_abyss", "regionZh": "拉莱耶深渊·极暗禁区", "slot": "weapon_r", "slotZh": "右手武器", "dropSource": "boss", "bossId": "cth_b01", "bossZh": "父神达贡", "rarity": "legendary", "rarityZh": "传说", "elem": "curse", "icon": "../assets/dd_atlases/atlas_eq_rlyeh_abyss.webp#dd_tile=10x5:0,1", "stats": {"dmgPct": 28, "critDmg": 30, "acc": 10, "stressTakenPct": 15}, "category": "weapon", "subTypeZh": "副手盾", "en_name": "Sovereign Shoggoth Focus", "regionEn": "R'lyeh Abyss · Sunken Star-Citadel"}, {"id": "rlyeh_abyss_eq_12", "name": "失落触须黑曜短匕·法师帽", "region": "rlyeh_abyss", "regionZh": "拉莱耶深渊·极暗禁区", "slot": "hat", "slotZh": "帽子", "dropSource": "boss", "bossId": "cth_b02", "bossZh": "母神海德拉", "rarity": "legendary", "rarityZh": "传说", "elem": "curse", "icon": "../assets/dd_atlases/atlas_eq_rlyeh_abyss.webp#dd_tile=10x5:1,1", "stats": {"statusPotency": 28, "reactDmgPct": 26, "procRate": 16, "stressResist": -16}, "category": "hat", "subTypeZh": "法师帽", "en_name": "Sovereign Eldritch Crown", "regionEn": "R'lyeh Abyss · Sunken Star-Citadel"}, {"id": "rlyeh_abyss_eq_13", "name": "失落非欧几里得魔·胸甲", "region": "rlyeh_abyss", "regionZh": "拉莱耶深渊·极暗禁区", "slot": "clothes", "slotZh": "衣服", "dropSource": "boss", "bossId": "cth_b03", "bossZh": "黄衣之王哈斯塔", "rarity": "legendary", "rarityZh": "传说", "elem": "curse", "icon": "../assets/dd_atlases/atlas_eq_rlyeh_abyss.webp#dd_tile=10x5:2,1", "stats": {"maxHp": 18, "prot": 15, "res_stun": 24, "spd": -2}, "category": "clothes", "subTypeZh": "胸甲", "en_name": "Sovereign Yog-Sothoth Mantle", "regionEn": "R'lyeh Abyss · Sunken Star-Citadel"}, {"id": "rlyeh_abyss_eq_14", "name": "失落深海铜提灯·护腿", "region": "rlyeh_abyss", "regionZh": "拉莱耶深渊·极暗禁区", "slot": "pants", "slotZh": "裤子", "dropSource": "boss", "bossId": "cth_b04", "bossZh": "伟大沉睡者克苏鲁", "rarity": "legendary", "rarityZh": "传说", "elem": "curse", "icon": "../assets/dd_atlases/atlas_eq_rlyeh_abyss.webp#dd_tile=10x5:3,1", "stats": {"dodge": 15, "skillHaste": 18, "spd": 4, "maxHp": -8}, "category": "pants", "subTypeZh": "护腿", "en_name": "Sovereign Nyarlathotep Trousers", "regionEn": "R'lyeh Abyss · Sunken Star-Citadel"}, {"id": "rlyeh_abyss_eq_15", "name": "失落黄印黄金吊坠·疾风靴", "region": "rlyeh_abyss", "regionZh": "拉莱耶深渊·极暗禁区", "slot": "shoes", "slotZh": "鞋子", "dropSource": "boss", "bossId": "cth_b05", "bossZh": "伏行之混沌奈亚拉托提普", "rarity": "legendary", "rarityZh": "传说", "elem": "curse", "icon": "../assets/dd_atlases/atlas_eq_rlyeh_abyss.webp#dd_tile=10x5:4,1", "stats": {"executeBonus": 28, "lowLightDmg": 26, "crit": 11, "prot": -7}, "category": "shoes", "subTypeZh": "疾风靴", "en_name": "Great Old One Bone Bell", "regionEn": "R'lyeh Abyss · Sunken Star-Citadel"}, {"id": "rlyeh_abyss_eq_16", "name": "失落星辰棱镜晶簇·符文臂甲", "region": "rlyeh_abyss", "regionZh": "拉莱耶深渊·极暗禁区", "slot": "bracer", "slotZh": "护腕", "dropSource": "boss", "bossId": "cth_b06", "bossZh": "黑山羊莎布·尼古拉丝", "rarity": "legendary", "rarityZh": "传说", "elem": "curse", "icon": "../assets/dd_atlases/atlas_eq_rlyeh_abyss.webp#dd_tile=10x5:5,1", "stats": {"riposteBonus": 28, "armorPen": 20, "acc": 9, "dodge": -8}, "category": "bracer", "subTypeZh": "符文臂甲", "en_name": "Sovereign Sunken Bracers", "regionEn": "R'lyeh Abyss · Sunken Star-Citadel"}, {"id": "rlyeh_abyss_eq_17", "name": "失落疯狂眼球魔戒·耳环", "region": "rlyeh_abyss", "regionZh": "拉莱耶深渊·极暗禁区", "slot": "acc_c", "slotZh": "奇物护符", "dropSource": "boss", "bossId": "cth_b07", "bossZh": "万物归一者犹格·索托斯", "rarity": "legendary", "rarityZh": "传说", "elem": "curse", "icon": "../assets/dd_atlases/atlas_eq_rlyeh_abyss.webp#dd_tile=10x5:6,1", "stats": {"lifesteal": 0.09, "dmgPct": 24, "lowLightCrit": 14, "stressTakenPct": 14}, "category": "accessory", "subTypeZh": "耳环", "en_name": "Sovereign Shoggoth Idol", "regionEn": "R'lyeh Abyss · Sunken Star-Citadel"}, {"id": "rlyeh_abyss_eq_18", "name": "失落深渊锈蚀铁锚·吊坠", "region": "rlyeh_abyss", "regionZh": "拉莱耶深渊·极暗禁区", "slot": "acc_r", "slotZh": "右饰品", "dropSource": "boss", "bossId": "cth_b08", "bossZh": "盲目痴愚之神阿撒托斯", "rarity": "legendary", "rarityZh": "传说", "elem": "curse", "icon": "../assets/dd_atlases/atlas_eq_rlyeh_abyss.webp#dd_tile=10x5:7,1", "stats": {"bonusVsMarked": 26, "critDmg": 28, "procRate": 15, "maxHp": -8}, "category": "accessory", "subTypeZh": "吊坠", "en_name": "Sovereign Eldritch Talisman", "regionEn": "R'lyeh Abyss · Sunken Star-Citadel"}, {"id": "rlyeh_abyss_eq_19", "name": "失落异界星海罗盘·法杖", "region": "rlyeh_abyss", "regionZh": "拉莱耶深渊·极暗禁区", "slot": "weapon_l", "slotZh": "左手武器", "dropSource": "boss", "bossId": "cth_b09", "bossZh": "恩凯沉睡者撒托古亚", "rarity": "legendary", "rarityZh": "传说", "elem": "shock", "icon": "../assets/dd_atlases/atlas_eq_rlyeh_abyss.webp#dd_tile=10x5:8,1", "stats": {"healPct": 26, "deathblowResist": 18, "res_debuff": 24}, "category": "weapon", "subTypeZh": "法杖", "en_name": "King in Yellow Shadow Seal", "regionEn": "R'lyeh Abyss · Sunken Star-Citadel"}, {"id": "rlyeh_abyss_eq_20", "name": "失落古神低语香炉·魔导书", "region": "rlyeh_abyss", "regionZh": "拉莱耶深渊·极暗禁区", "slot": "weapon_r", "slotZh": "右手武器", "dropSource": "boss", "bossId": "cth_b10", "bossZh": "风行者伊塔库亚", "rarity": "legendary", "rarityZh": "传说", "elem": "shock", "icon": "../assets/dd_atlases/atlas_eq_rlyeh_abyss.webp#dd_tile=10x5:9,1", "stats": {"virtueBonus": 22, "stressResist": 22, "skillHaste": 14}, "category": "weapon", "subTypeZh": "魔导书", "en_name": "Sovereign Yog-Sothoth Dagger", "regionEn": "R'lyeh Abyss · Sunken Star-Citadel"}, {"id": "rlyeh_abyss_eq_21", "name": "淬炼黑山羊暗角·头盔", "region": "rlyeh_abyss", "regionZh": "拉莱耶深渊·极暗禁区", "slot": "hat", "slotZh": "帽子", "dropSource": "elite", "bossId": null, "bossZh": null, "rarity": "epic", "rarityZh": "史诗", "elem": "shock", "icon": "../assets/dd_atlases/atlas_eq_rlyeh_abyss.webp#dd_tile=10x5:0,2", "stats": {"acc": 13, "stressResist": 12}, "category": "hat", "subTypeZh": "头盔", "en_name": "R'lyeh Helm", "regionEn": "R'lyeh Abyss · Sunken Star-Citadel"}, {"id": "rlyeh_abyss_eq_22", "name": "古神犹格时空银钥·礼服", "region": "rlyeh_abyss", "regionZh": "拉莱耶深渊·极暗禁区", "slot": "clothes", "slotZh": "衣服", "dropSource": "elite", "bossId": null, "bossZh": null, "rarity": "epic", "rarityZh": "史诗", "elem": "shock", "icon": "../assets/dd_atlases/atlas_eq_rlyeh_abyss.webp#dd_tile=10x5:1,2", "stats": {"maxHp": 16, "prot": 8}, "category": "clothes", "subTypeZh": "礼服", "en_name": "Eldritch Mail", "regionEn": "R'lyeh Abyss · Sunken Star-Citadel"}, {"id": "rlyeh_abyss_eq_23", "name": "染血阿撒托斯核笛·长裙裤", "region": "rlyeh_abyss", "regionZh": "拉莱耶深渊·极暗禁区", "slot": "pants", "slotZh": "裤子", "dropSource": "elite", "bossId": null, "bossZh": null, "rarity": "epic", "rarityZh": "史诗", "elem": "shock", "icon": "../assets/dd_atlases/atlas_eq_rlyeh_abyss.webp#dd_tile=10x5:2,2", "stats": {"maxHp": 12, "dodge": 8}, "category": "pants", "subTypeZh": "长裙裤", "en_name": "Starspawn Greaves", "regionEn": "R'lyeh Abyss · Sunken Star-Citadel"}, {"id": "rlyeh_abyss_eq_24", "name": "染血撒托古亚蟾偶·轻履", "region": "rlyeh_abyss", "regionZh": "拉莱耶深渊·极暗禁区", "slot": "shoes", "slotZh": "鞋子", "dropSource": "elite", "bossId": null, "bossZh": null, "rarity": "epic", "rarityZh": "史诗", "elem": "shock", "icon": "../assets/dd_atlases/atlas_eq_rlyeh_abyss.webp#dd_tile=10x5:3,2", "stats": {"spd": 3, "dodge": 9}, "category": "shoes", "subTypeZh": "轻履", "en_name": "Hastur Sabatons", "regionEn": "R'lyeh Abyss · Sunken Star-Citadel"}, {"id": "rlyeh_abyss_eq_25", "name": "染血伊塔库亚寒风·手环", "region": "rlyeh_abyss", "regionZh": "拉莱耶深渊·极暗禁区", "slot": "bracer", "slotZh": "护腕", "dropSource": "elite", "bossId": null, "bossZh": null, "rarity": "epic", "rarityZh": "史诗", "elem": "shock", "icon": "../assets/dd_atlases/atlas_eq_rlyeh_abyss.webp#dd_tile=10x5:4,2", "stats": {"crit": 7, "reactDmgPct": 16}, "category": "bracer", "subTypeZh": "手环", "en_name": "Yog-Sothoth Gauntlets", "regionEn": "R'lyeh Abyss · Sunken Star-Citadel"}, {"id": "rlyeh_abyss_eq_26", "name": "染血死灵之书残本·指环", "region": "rlyeh_abyss", "regionZh": "拉莱耶深渊·极暗禁区", "slot": "acc_l", "slotZh": "左饰品", "dropSource": "elite", "bossId": null, "bossZh": null, "rarity": "epic", "rarityZh": "史诗", "elem": "shock", "icon": "../assets/dd_atlases/atlas_eq_rlyeh_abyss.webp#dd_tile=10x5:5,2", "stats": {"reactDmgPct": 15, "crit": 5, "goldBonus": 10}, "category": "accessory", "subTypeZh": "指环", "en_name": "Abyssal Ring", "regionEn": "R'lyeh Abyss · Sunken Star-Citadel"}, {"id": "rlyeh_abyss_eq_27", "name": "染血触须黑曜短匕·挂饰", "region": "rlyeh_abyss", "regionZh": "拉莱耶深渊·极暗禁区", "slot": "acc_c", "slotZh": "奇物护符", "dropSource": "elite", "bossId": null, "bossZh": null, "rarity": "epic", "rarityZh": "史诗", "elem": "shock", "icon": "../assets/dd_atlases/atlas_eq_rlyeh_abyss.webp#dd_tile=10x5:6,2", "stats": {"stressResist": 14, "reactDmgPct": 13, "healPct": 10, "deathblowResist": 4}, "category": "accessory", "subTypeZh": "挂饰", "en_name": "Voidborn Lantern", "regionEn": "R'lyeh Abyss · Sunken Star-Citadel"}, {"id": "rlyeh_abyss_eq_28", "name": "染血非欧几里得魔·秘典", "region": "rlyeh_abyss", "regionZh": "拉莱耶深渊·极暗禁区", "slot": "weapon_l", "slotZh": "左手武器", "dropSource": "elite", "bossId": null, "bossZh": null, "rarity": "epic", "rarityZh": "史诗", "elem": "void", "icon": "../assets/dd_atlases/atlas_eq_rlyeh_abyss.webp#dd_tile=10x5:7,2", "stats": {"dmgPct": 19, "acc": 6}, "category": "weapon", "subTypeZh": "秘典", "en_name": "Nyarlathotep Cleaver", "regionEn": "R'lyeh Abyss · Sunken Star-Citadel"}, {"id": "rlyeh_abyss_eq_29", "name": "禁断深海铜提灯·灵匕", "region": "rlyeh_abyss", "regionZh": "拉莱耶深渊·极暗禁区", "slot": "weapon_r", "slotZh": "右手武器", "dropSource": "elite", "bossId": null, "bossZh": null, "rarity": "epic", "rarityZh": "史诗", "elem": "void", "icon": "../assets/dd_atlases/atlas_eq_rlyeh_abyss.webp#dd_tile=10x5:8,2", "stats": {"dmgPct": 13, "acc": 12}, "category": "weapon", "subTypeZh": "灵匕", "en_name": "Cyclopean Scepter", "regionEn": "R'lyeh Abyss · Sunken Star-Citadel"}, {"id": "rlyeh_abyss_eq_30", "name": "染血黄印黄金吊坠·礼帽", "region": "rlyeh_abyss", "regionZh": "拉莱耶深渊·极暗禁区", "slot": "hat", "slotZh": "帽子", "dropSource": "elite", "bossId": null, "bossZh": null, "rarity": "epic", "rarityZh": "史诗", "elem": "void", "icon": "../assets/dd_atlases/atlas_eq_rlyeh_abyss.webp#dd_tile=10x5:9,2", "stats": {"acc": 13, "stressResist": 12}, "category": "hat", "subTypeZh": "礼帽", "en_name": "Non-Euclidean Mask", "regionEn": "R'lyeh Abyss · Sunken Star-Citadel"}, {"id": "rlyeh_abyss_eq_31", "name": "古神星辰棱镜晶簇·风衣", "region": "rlyeh_abyss", "regionZh": "拉莱耶深渊·极暗禁区", "slot": "clothes", "slotZh": "衣服", "dropSource": "elite", "bossId": null, "bossZh": null, "rarity": "epic", "rarityZh": "史诗", "elem": "void", "icon": "../assets/dd_atlases/atlas_eq_rlyeh_abyss.webp#dd_tile=10x5:0,3", "stats": {"maxHp": 16, "prot": 8}, "category": "clothes", "subTypeZh": "风衣", "en_name": "Sunken Mantle", "regionEn": "R'lyeh Abyss · Sunken Star-Citadel"}, {"id": "rlyeh_abyss_eq_32", "name": "染血疯狂眼球魔戒·胫甲", "region": "rlyeh_abyss", "regionZh": "拉莱耶深渊·极暗禁区", "slot": "pants", "slotZh": "裤子", "dropSource": "elite", "bossId": null, "bossZh": null, "rarity": "epic", "rarityZh": "史诗", "elem": "void", "icon": "../assets/dd_atlases/atlas_eq_rlyeh_abyss.webp#dd_tile=10x5:1,3", "stats": {"maxHp": 12, "dodge": 8}, "category": "pants", "subTypeZh": "胫甲", "en_name": "Astral Tassets", "regionEn": "R'lyeh Abyss · Sunken Star-Citadel"}, {"id": "rlyeh_abyss_eq_33", "name": "秘纹深渊锈蚀铁锚·长靴", "region": "rlyeh_abyss", "regionZh": "拉莱耶深渊·极暗禁区", "slot": "shoes", "slotZh": "鞋子", "dropSource": "elite", "bossId": null, "bossZh": null, "rarity": "epic", "rarityZh": "史诗", "elem": "void", "icon": "../assets/dd_atlases/atlas_eq_rlyeh_abyss.webp#dd_tile=10x5:2,3", "stats": {"spd": 3, "dodge": 9}, "category": "shoes", "subTypeZh": "长靴", "en_name": "Deep One Striders", "regionEn": "R'lyeh Abyss · Sunken Star-Citadel"}, {"id": "rlyeh_abyss_eq_34", "name": "淬炼异界星海罗盘·袖甲", "region": "rlyeh_abyss", "regionZh": "拉莱耶深渊·极暗禁区", "slot": "bracer", "slotZh": "护腕", "dropSource": "elite", "bossId": null, "bossZh": null, "rarity": "epic", "rarityZh": "史诗", "elem": "void", "icon": "../assets/dd_atlases/atlas_eq_rlyeh_abyss.webp#dd_tile=10x5:3,3", "stats": {"crit": 7, "reactDmgPct": 16}, "category": "bracer", "subTypeZh": "袖甲", "en_name": "Shoggoth Cuffs", "regionEn": "R'lyeh Abyss · Sunken Star-Citadel"}, {"id": "rlyeh_abyss_eq_35", "name": "禁断古神低语香炉·耳坠", "region": "rlyeh_abyss", "regionZh": "拉莱耶深渊·极暗禁区", "slot": "acc_l", "slotZh": "左饰品", "dropSource": "elite", "bossId": null, "bossZh": null, "rarity": "epic", "rarityZh": "史诗", "elem": "void", "icon": "../assets/dd_atlases/atlas_eq_rlyeh_abyss.webp#dd_tile=10x5:4,3", "stats": {"reactDmgPct": 15, "crit": 5, "goldBonus": 10}, "category": "accessory", "subTypeZh": "耳坠", "en_name": "Celestial Seal", "regionEn": "R'lyeh Abyss · Sunken Star-Citadel"}, {"id": "rlyeh_abyss_eq_36", "name": "行者奇物·圣徽", "region": "rlyeh_abyss", "regionZh": "拉莱耶深渊·极暗禁区", "slot": "acc_r", "slotZh": "右饰品", "dropSource": "normal", "bossId": null, "bossZh": null, "rarity": "rare", "rarityZh": "精良", "elem": "void", "icon": "../assets/dd_atlases/atlas_eq_rlyeh_abyss.webp#dd_tile=10x5:5,3", "stats": {"stressResist": 12, "reactDmgPct": 11, "healPct": 9}, "category": "accessory", "subTypeZh": "圣徽", "en_name": "Brine Amulet", "regionEn": "R'lyeh Abyss · Sunken Star-Citadel"}, {"id": "rlyeh_abyss_eq_37", "name": "青铜武器·战刃", "region": "rlyeh_abyss", "regionZh": "拉莱耶深渊·极暗禁区", "slot": "weapon_l", "slotZh": "左手武器", "dropSource": "normal", "bossId": null, "bossZh": null, "rarity": "rare", "rarityZh": "精良", "elem": "curse", "icon": "../assets/dd_atlases/atlas_eq_rlyeh_abyss.webp#dd_tile=10x5:6,3", "stats": {"dmgPct": 16, "acc": 5}, "category": "weapon", "subTypeZh": "战刃", "en_name": "Coral Blade", "regionEn": "R'lyeh Abyss · Sunken Star-Citadel"}, {"id": "rlyeh_abyss_eq_38", "name": "青铜防具·短刃", "region": "rlyeh_abyss", "regionZh": "拉莱耶深渊·极暗禁区", "slot": "weapon_r", "slotZh": "右手武器", "dropSource": "normal", "bossId": null, "bossZh": null, "rarity": "rare", "rarityZh": "精良", "elem": "curse", "icon": "../assets/dd_atlases/atlas_eq_rlyeh_abyss.webp#dd_tile=10x5:7,3", "stats": {"dmgPct": 11, "acc": 10}, "category": "weapon", "subTypeZh": "短刃", "en_name": "Barnacle Dirk", "regionEn": "R'lyeh Abyss · Sunken Star-Citadel"}, {"id": "rlyeh_abyss_eq_39", "name": "古旧护符·帽冠", "region": "rlyeh_abyss", "regionZh": "拉莱耶深渊·极暗禁区", "slot": "hat", "slotZh": "帽子", "dropSource": "normal", "bossId": null, "bossZh": null, "rarity": "rare", "rarityZh": "精良", "elem": "curse", "icon": "../assets/dd_atlases/atlas_eq_rlyeh_abyss.webp#dd_tile=10x5:8,3", "stats": {"acc": 12, "stressResist": 10}, "category": "hat", "subTypeZh": "帽冠", "en_name": "Tidal Hood", "regionEn": "R'lyeh Abyss · Sunken Star-Citadel"}, {"id": "rlyeh_abyss_eq_40", "name": "荒原圣物·战袍", "region": "rlyeh_abyss", "regionZh": "拉莱耶深渊·极暗禁区", "slot": "clothes", "slotZh": "衣服", "dropSource": "normal", "bossId": null, "bossZh": null, "rarity": "rare", "rarityZh": "精良", "elem": "curse", "icon": "../assets/dd_atlases/atlas_eq_rlyeh_abyss.webp#dd_tile=10x5:9,3", "stats": {"maxHp": 14, "prot": 7}, "category": "clothes", "subTypeZh": "战袍", "en_name": "Mire Vestments", "regionEn": "R'lyeh Abyss · Sunken Star-Citadel"}, {"id": "rlyeh_abyss_eq_41", "name": "行者徽章·战裤", "region": "rlyeh_abyss", "regionZh": "拉莱耶深渊·极暗禁区", "slot": "pants", "slotZh": "裤子", "dropSource": "normal", "bossId": null, "bossZh": null, "rarity": "rare", "rarityZh": "精良", "elem": "curse", "icon": "../assets/dd_atlases/atlas_eq_rlyeh_abyss.webp#dd_tile=10x5:0,4", "stats": {"maxHp": 10, "dodge": 7}, "category": "pants", "subTypeZh": "战裤", "en_name": "Whispering Leggings", "regionEn": "R'lyeh Abyss · Sunken Star-Citadel"}, {"id": "rlyeh_abyss_eq_42", "name": "青铜奇物·战靴", "region": "rlyeh_abyss", "regionZh": "拉莱耶深渊·极暗禁区", "slot": "shoes", "slotZh": "鞋子", "dropSource": "normal", "bossId": null, "bossZh": null, "rarity": "rare", "rarityZh": "精良", "elem": "curse", "icon": "../assets/dd_atlases/atlas_eq_rlyeh_abyss.webp#dd_tile=10x5:1,4", "stats": {"spd": 3, "dodge": 8}, "category": "shoes", "subTypeZh": "战靴", "en_name": "Saltworn Treads", "regionEn": "R'lyeh Abyss · Sunken Star-Citadel"}, {"id": "rlyeh_abyss_eq_43", "name": "古旧武器·护腕", "region": "rlyeh_abyss", "regionZh": "拉莱耶深渊·极暗禁区", "slot": "bracer", "slotZh": "护腕", "dropSource": "normal", "bossId": null, "bossZh": null, "rarity": "rare", "rarityZh": "精良", "elem": "curse", "icon": "../assets/dd_atlases/atlas_eq_rlyeh_abyss.webp#dd_tile=10x5:2,4", "stats": {"crit": 6, "reactDmgPct": 14}, "category": "bracer", "subTypeZh": "护腕", "en_name": "Gloom Vambraces", "regionEn": "R'lyeh Abyss · Sunken Star-Citadel"}, {"id": "rlyeh_abyss_eq_44", "name": "荒原防具·戒指", "region": "rlyeh_abyss", "regionZh": "拉莱耶深渊·极暗禁区", "slot": "acc_c", "slotZh": "奇物护符", "dropSource": "normal", "bossId": null, "bossZh": null, "rarity": "uncommon", "rarityZh": "优秀", "elem": "curse", "icon": "../assets/dd_atlases/atlas_eq_rlyeh_abyss.webp#dd_tile=10x5:3,4", "stats": {"reactDmgPct": 11, "crit": 4, "goldBonus": 8, "deathblowResist": 4}, "category": "accessory", "subTypeZh": "戒指", "en_name": "Trench Lantern", "regionEn": "R'lyeh Abyss · Sunken Star-Citadel"}, {"id": "rlyeh_abyss_eq_45", "name": "青铜护符·护符", "region": "rlyeh_abyss", "regionZh": "拉莱耶深渊·极暗禁区", "slot": "acc_r", "slotZh": "右饰品", "dropSource": "normal", "bossId": null, "bossZh": null, "rarity": "uncommon", "rarityZh": "优秀", "elem": "curse", "icon": "../assets/dd_atlases/atlas_eq_rlyeh_abyss.webp#dd_tile=10x5:4,4", "stats": {"stressResist": 10, "reactDmgPct": 9, "healPct": 8}, "category": "accessory", "subTypeZh": "护符", "en_name": "Kelp Charm", "regionEn": "R'lyeh Abyss · Sunken Star-Citadel"}, {"id": "rlyeh_abyss_eq_46", "name": "破损圣物·长剑", "region": "rlyeh_abyss", "regionZh": "拉莱耶深渊·极暗禁区", "slot": "weapon_l", "slotZh": "左手武器", "dropSource": "normal", "bossId": null, "bossZh": null, "rarity": "uncommon", "rarityZh": "优秀", "elem": "shock", "icon": "../assets/dd_atlases/atlas_eq_rlyeh_abyss.webp#dd_tile=10x5:5,4", "stats": {"dmgPct": 14, "acc": 5}, "category": "weapon", "subTypeZh": "长剑", "en_name": "Driftwood Waraxe", "regionEn": "R'lyeh Abyss · Sunken Star-Citadel"}, {"id": "rlyeh_abyss_eq_47", "name": "行者徽章·副手盾", "region": "rlyeh_abyss", "regionZh": "拉莱耶深渊·极暗禁区", "slot": "weapon_r", "slotZh": "右手武器", "dropSource": "normal", "bossId": null, "bossZh": null, "rarity": "uncommon", "rarityZh": "优秀", "elem": "shock", "icon": "../assets/dd_atlases/atlas_eq_rlyeh_abyss.webp#dd_tile=10x5:6,4", "stats": {"dmgPct": 9, "acc": 10}, "category": "weapon", "subTypeZh": "副手盾", "en_name": "Nautilus Dagger", "regionEn": "R'lyeh Abyss · Sunken Star-Citadel"}, {"id": "rlyeh_abyss_eq_48", "name": "青铜奇物·法师帽", "region": "rlyeh_abyss", "regionZh": "拉莱耶深渊·极暗禁区", "slot": "hat", "slotZh": "帽子", "dropSource": "normal", "bossId": null, "bossZh": null, "rarity": "uncommon", "rarityZh": "优秀", "elem": "shock", "icon": "../assets/dd_atlases/atlas_eq_rlyeh_abyss.webp#dd_tile=10x5:7,4", "stats": {"acc": 10, "stressResist": 9}, "category": "hat", "subTypeZh": "法师帽", "en_name": "Chitin Cowl", "regionEn": "R'lyeh Abyss · Sunken Star-Citadel"}, {"id": "rlyeh_abyss_eq_49", "name": "荒原武器·胸甲", "region": "rlyeh_abyss", "regionZh": "拉莱耶深渊·极暗禁区", "slot": "clothes", "slotZh": "衣服", "dropSource": "normal", "bossId": null, "bossZh": null, "rarity": "uncommon", "rarityZh": "优秀", "elem": "shock", "icon": "../assets/dd_atlases/atlas_eq_rlyeh_abyss.webp#dd_tile=10x5:8,4", "stats": {"maxHp": 12, "prot": 6}, "category": "clothes", "subTypeZh": "胸甲", "en_name": "Murk Robe", "regionEn": "R'lyeh Abyss · Sunken Star-Citadel"}, {"id": "rlyeh_abyss_eq_50", "name": "行者防具·护腿", "region": "rlyeh_abyss", "regionZh": "拉莱耶深渊·极暗禁区", "slot": "pants", "slotZh": "裤子", "dropSource": "normal", "bossId": null, "bossZh": null, "rarity": "uncommon", "rarityZh": "优秀", "elem": "shock", "icon": "../assets/dd_atlases/atlas_eq_rlyeh_abyss.webp#dd_tile=10x5:9,4", "stats": {"maxHp": 9, "dodge": 6}, "category": "pants", "subTypeZh": "护腿", "en_name": "Drowned Trousers", "regionEn": "R'lyeh Abyss · Sunken Star-Citadel"}];
  const DD_EQUIP_BY_ID = Object.create(null);
  const DD_EQUIP_BY_REGION = Object.create(null);
  const _REG_ORDER = ['northern_frost','celtic_mists','mediterranean_hades','ancient_cradle','yomi_hyakki','mesoamerica_eclipse','rlyeh_abyss'];
  const DD_BOSS_IMPLICITS = {
    northern_frost: {
      weapon:    { id: 'imp_nf_weapon', region: 'northern_frost', role: 'weapon',    tier: 'legendary', zh: '霜刃碎甲', icon: '❄️', stats: { armorPen: 8, critDmg: 10 },        desc: '穿甲+8% 暴伤+10% 冻伤增伤12%', en: "Frostblade Shatter", descEn: "Armor Pen +8% · Crit DMG +10% · +12% DMG vs Frozen" },
      armor:     { id: 'imp_nf_armor',  region: 'northern_frost', role: 'armor',     tier: 'legendary', zh: '冰甲反震', icon: '🧊', stats: { prot: 8, res_stun: 14 },           desc: '护甲+8% 晕抗+14% 受击减速', en: "Glacial Countershock", descEn: "PROT +8% · Stun Res +14% · Slows attacker on hit" },
      accessory: { id: 'imp_nf_acc',    region: 'northern_frost', role: 'accessory', tier: 'legendary', zh: '极寒凝结', icon: '💎', stats: { reactDmgPct: 12, statusPotency: 8 },desc: '反应+12% 效能+8% 冰反减压3', en: "Permafrost Condense", descEn: "Reaction +12% · Potency +8% · Ice Reaction -3 Stress" },
    },
    celtic_mists: {
      weapon:    { id: 'imp_cm_weapon', region: 'celtic_mists', role: 'weapon',    tier: 'legendary', zh: '迷雾幻步', icon: '🌫️', stats: { dodge: 6, crit: 5 },                desc: '闪避+6 暴击+5% 潜行首击+18%', en: "Mist Phantom Step", descEn: "DODGE +6 · CRIT +5% · Stealth first strike +18% DMG" },
      armor:     { id: 'imp_cm_armor',  region: 'celtic_mists', role: 'armor',     tier: 'legendary', zh: '德鲁伊生机', icon: '🌿', stats: { healPct: 10, res_blight: 18 },    desc: '治疗+10% 毒抗+18% 回合回4%血', en: "Druidic Vitality", descEn: "Heal +10% · Blight Res +18% · +4% HP regen each turn" },
      accessory: { id: 'imp_cm_acc',    region: 'celtic_mists', role: 'accessory', tier: 'legendary', zh: '林境迅捷', icon: '🍃', stats: { spd: 2, skillHaste: 8 },            desc: '速度+2 急速+8% 首回合暴击+10%', en: "Sylvan Swiftness", descEn: "SPD +2 · Haste +8% · Round 1 CRIT +10%" },
    },
    mediterranean_hades: {
      weapon:    { id: 'imp_mh_weapon', region: 'mediterranean_hades', role: 'weapon',    tier: 'legendary', zh: '冥河断魂', icon: '⚔️', stats: { executeBonus: 12, critDmg: 10 },   desc: '处决+12% 暴伤+10% 残血无视闪避', en: "Stygian Soulsever", descEn: "Execute +12% · Crit DMG +10% · Low-HP hits ignore DODGE" },
      armor:     { id: 'imp_mh_armor',  region: 'mediterranean_hades', role: 'armor',     tier: 'legendary', zh: '死神誓约', icon: '🛡️', stats: { deathblowResist: 10, prot: 6 },   desc: '死门+10% 护甲+6% 濒死减伤反击', en: "Reaper Covenant", descEn: "Deathblow +10% · PROT +6% · Near-death DR & Riposte" },
      accessory: { id: 'imp_mh_acc',    region: 'mediterranean_hades', role: 'accessory', tier: 'legendary', zh: '冥火噬魂', icon: '🔥', stats: { procRate: 8, statusPotency: 12 }, desc: '触发+8% 效能+12% 击杀回血减压', en: "Underworld Soulfire", descEn: "Proc +8% · Potency +12% · Kill heals HP & relieves Stress" },
    },
    ancient_cradle: {
      weapon:    { id: 'imp_ac_weapon', region: 'ancient_cradle', role: 'weapon',    tier: 'legendary', zh: '圣碑重击', icon: '🔨', stats: { dmgPct: 8, armorPen: 7 },          desc: '伤害+8% 穿甲+7% 破高甲增伤12%', en: "Stele Heavy Smash", descEn: "DMG +8% · Armor Pen +7% · +12% DMG vs high-PROT foes" },
      armor:     { id: 'imp_ac_armor',  region: 'ancient_cradle', role: 'armor',     tier: 'legendary', zh: '黄金壁垒', icon: '🏛️', stats: { maxHp: 14, stressResist: 11 },    desc: '生命+14 抗压+11% 高光+10%甲', en: "Golden Bulwark", descEn: "Max HP +14 · Stress Res +11% · High Torch +10% PROT" },
      accessory: { id: 'imp_ac_acc',    region: 'ancient_cradle', role: 'accessory', tier: 'legendary', zh: '日轮赐福', icon: '☀️', stats: { virtueBonus: 9, healPct: 9 },      desc: '美德+9% 治疗+9% 辅助回火把+4', en: "Solar Wheel Blessing", descEn: "Virtue +9% · Heal +9% · Support skills +4 Torch" },
    },
    yomi_hyakki: {
      weapon:    { id: 'imp_yh_weapon', region: 'yomi_hyakki', role: 'weapon',    tier: 'legendary', zh: '雷鬼迅斩', icon: '⚡', stats: { spd: 2, procRate: 10 },             desc: '速度+2 触发+10% 未暴击45%追击', en: "Thunder-Oni Flash", descEn: "SPD +2 · Proc +10% · Non-crit 45% follow-up strike" },
      armor:     { id: 'imp_yh_armor',  region: 'yomi_hyakki', role: 'armor',     tier: 'legendary', zh: '妖影连闪', icon: '👹', stats: { dodge: 6, riposteBonus: 10 },       desc: '闪避+6 反击+10% 闪避触发反击', en: "Yokai Shadowstep", descEn: "DODGE +6 · Riposte +10% · Dodge triggers counterattack" },
      accessory: { id: 'imp_yh_acc',    region: 'yomi_hyakki', role: 'accessory', tier: 'legendary', zh: '百鬼夜行', icon: '🏮', stats: { crit: 5, skillHaste: 7 },           desc: '暴击+5% 急速+7% 暴击叠加移速', en: "Hyakki Night Parade", descEn: "CRIT +5% · Haste +7% · Crits stack bonus SPD" },
    },
    mesoamerica_eclipse: {
      weapon:    { id: 'imp_me_weapon', region: 'mesoamerica_eclipse', role: 'weapon',    tier: 'legendary', zh: '太阳耀斑', icon: '🌞', stats: { critDmg: 10, reactDmgPct: 10 },  desc: '暴伤+10% 反应+10% 火雷+15%', en: "Solar Flare", descEn: "Crit DMG +10% · Reaction +10% · Fire/Shock +15% DMG" },
      armor:     { id: 'imp_me_armor',  region: 'mesoamerica_eclipse', role: 'armor',     tier: 'legendary', zh: '黑曜血铠', icon: '🩸', stats: { maxHp: 12, lifesteal: 0.07 },    desc: '生命+12 吸血+7% 受击流血反伤', en: "Obsidian Bloodmail", descEn: "Max HP +12 · Lifesteal +7% · Reflects Bleed when hit" },
      accessory: { id: 'imp_me_acc',    region: 'mesoamerica_eclipse', role: 'accessory', tier: 'legendary', zh: '日蚀血祭', icon: '🌑', stats: { lowLightDmg: 14, executeBonus: 10 }, desc: '暗伤+14% 处决+10% 暗暴+8%', en: "Eclipse Blood Rite", descEn: "Dark DMG +14% · Execute +10% · Low Torch +8% CRIT" },
    },
    rlyeh_abyss: {
      weapon:    { id: 'imp_ra_weapon', region: 'rlyeh_abyss', role: 'weapon',    tier: 'legendary', zh: '虚空裂隙', icon: '🌀', stats: { armorPen: 8, reactDmgPct: 9 },      desc: '穿甲+8% 反应+9% 攻击施加易伤', en: "Void Rift", descEn: "Armor Pen +8% · Reaction +9% · Attacks apply Vulnerable" },
      armor:     { id: 'imp_ra_armor',  region: 'rlyeh_abyss', role: 'armor',     tier: 'legendary', zh: '旧日侵蚀', icon: '👁️', stats: { stressResist: 10, statusPotency: 11 }, desc: '抗压+10% 效能+11% 受击降敌命中', en: "Eldritch Erosion", descEn: "Stress Res +10% · Potency +11% · Lowers attacker ACC" },
      accessory: { id: 'imp_ra_acc',    region: 'rlyeh_abyss', role: 'accessory', tier: 'legendary', zh: '星界坍缩', icon: '✨', stats: { critDmg: 10, procRate: 8 },         desc: '暴伤+10% 触发+8% 三元+18%', en: "Astral Collapse", descEn: "Crit DMG +10% · Proc +8% · Tri-element Reaction +18%" },
    },
  };

  // SLICE_02 + M6_B113_R276 Mythic-Exclusive Boss Implicits (21 distinct myt_* IDs, 0/21 stats overlap with Legendary imp_*)
  const DD_MYTHIC_IMPLICITS = {
    northern_frost: {
      weapon:    { id: 'myt_nf_weapon', region: 'northern_frost', role: 'weapon',    tier: 'mythic', zh: '芬里尔裂冰', en: "Fenrir's Glacier Cleave", icon: '🐺', stats: { executeBonus: 18, armorPen: 16 }, desc: '斩杀增伤+18%，破甲+16%', descEn: '+18% Execute DMG, +16% Armor Pen' },
      armor:     { id: 'myt_nf_armor',  region: 'northern_frost', role: 'armor',     tier: 'mythic', zh: '永冻王甲',   en: 'Permafrost Sovereign Plate', icon: '❄️', stats: { deathblowResist: 14, riposteBonus: 18 }, desc: '死门抗性+14%，反击增伤+18%', descEn: '+14% Deathblow Res, +18% Riposte DMG' },
      accessory: { id: 'myt_nf_acc',    region: 'northern_frost', role: 'accessory', tier: 'mythic', zh: '冥霜心核',   en: 'Helheim Frostcore', icon: '💠', stats: { critDmg: 22, statusPotency: 16 }, desc: '爆伤+22%，异常效能+16%', descEn: '+22% CRIT DMG, +16% Status Potency' },
    },
    celtic_mists: {
      weapon:    { id: 'myt_cm_weapon', region: 'celtic_mists', role: 'weapon',    tier: 'mythic', zh: '魔眼破阵',   en: "Balor's Sightbreaker", icon: '👁️', stats: { bonusVsMarked: 20, critDmg: 20 }, desc: '对标记增伤+20%，爆伤+20%', descEn: '+20% DMG vs Marked, +20% CRIT DMG' },
      armor:     { id: 'myt_cm_armor',  region: 'celtic_mists', role: 'armor',     tier: 'mythic', zh: '古树圣庇',   en: 'Elderwood Sanctuary', icon: '🌳', stats: { healPct: 20, virtueBonus: 14 }, desc: '治疗+20%，美德率+14%', descEn: '+20% Heal, +14% Virtue Chance' },
      accessory: { id: 'myt_cm_acc',    region: 'celtic_mists', role: 'accessory', tier: 'mythic', zh: '猎王疾影',   en: "Wild Hunt's Stride", icon: '🦌', stats: { skillHaste: 16, dodge: 10 }, desc: '极速+16%，闪避+10', descEn: '+16% Skill Haste, +10 DODGE' },
    },
    mediterranean_hades: {
      weapon:    { id: 'myt_mh_weapon', region: 'mediterranean_hades', role: 'weapon',    tier: 'mythic', zh: '冥王收割', en: "Hades's Harvester", icon: '⚰️', stats: { lifesteal: 0.08, executeBonus: 20 }, desc: '吸血+8%，斩杀增伤+20%', descEn: '+8% Lifesteal, +20% Execute DMG' },
      armor:     { id: 'myt_mh_armor',  region: 'mediterranean_hades', role: 'armor',     tier: 'mythic', zh: '冥河不朽', en: 'Stygian Undying Mail', icon: '🏛️', stats: { deathblowResist: 18, prot: 12 }, desc: '死门抗性+18%，护甲+12%', descEn: '+18% Deathblow Res, +12% PROT' },
      accessory: { id: 'myt_mh_acc',    region: 'mediterranean_hades', role: 'accessory', tier: 'mythic', zh: '魂灯燃烬', en: 'Ashen Soul Lantern', icon: '🕯️', stats: { lowLightCrit: 14, riposteBonus: 20 }, desc: '低亮暴击+14%，反击增伤+20%', descEn: '+14% Low-Light CRIT, +20% Riposte DMG' },
    },
    ancient_cradle: {
      weapon:    { id: 'myt_ac_weapon', region: 'ancient_cradle', role: 'weapon',    tier: 'mythic', zh: '天命裁决', en: 'Tablet of Destiny', icon: '⚡', stats: { armorPen: 22, bonusVsMarked: 18 }, desc: '破甲+22%，对标记增伤+18%', descEn: '+22% Armor Pen, +18% DMG vs Marked' },
      armor:     { id: 'myt_ac_armor',  region: 'ancient_cradle', role: 'armor',     tier: 'mythic', zh: '圣殿金身', en: 'Ziggurat Aegis', icon: '👑', stats: { healPct: 22, res_debuff: 24 }, desc: '治疗+22%，减益抗+24%', descEn: '+22% Heal, +24% Debuff Res' },
      accessory: { id: 'myt_ac_acc',    region: 'ancient_cradle', role: 'accessory', tier: 'mythic', zh: '炽阳权印', en: 'Solar Sovereign Signet', icon: '🌟', stats: { virtueBonus: 18, skillHaste: 14 }, desc: '美德率+18%，极速+14%', descEn: '+18% Virtue Chance, +14% Skill Haste' },
    },
    yomi_hyakki: {
      weapon:    { id: 'myt_yh_weapon', region: 'yomi_hyakki', role: 'weapon',    tier: 'mythic', zh: '八岐断空', en: 'Orochi Sky-Sunder', icon: '⚔️', stats: { critDmg: 28, procRate: 14 }, desc: '爆伤+28%，触发率+14%', descEn: '+28% CRIT DMG, +14% Proc Rate' },
      armor:     { id: 'myt_yh_armor',  region: 'yomi_hyakki', role: 'armor',     tier: 'mythic', zh: '九尾幻身', en: 'Nine-Tail Mirage Garb', icon: '🦊', stats: { riposteBonus: 22, dodge: 11 }, desc: '反击增伤+22%，闪避+11', descEn: '+22% Riposte DMG, +11 DODGE' },
      accessory: { id: 'myt_yh_acc',    region: 'yomi_hyakki', role: 'accessory', tier: 'mythic', zh: '天鼓雷鸣', en: "Raijin's Thunder Drum", icon: '🥁', stats: { reactDmgPct: 24, skillHaste: 15 }, desc: '元素反应+24%，极速+15%', descEn: '+24% React DMG, +15% Skill Haste' },
    },
    mesoamerica_eclipse: {
      weapon:    { id: 'myt_me_weapon', region: 'mesoamerica_eclipse', role: 'weapon',    tier: 'mythic', zh: '日蚀焚天', en: 'Eclipse Sky-Scorcher', icon: '☄️', stats: { lowLightDmg: 24, lifesteal: 0.07 }, desc: '低亮增伤+24%，吸血+7%', descEn: '+24% Low-Light DMG, +7% Lifesteal' },
      armor:     { id: 'myt_me_armor',  region: 'mesoamerica_eclipse', role: 'armor',     tier: 'mythic', zh: '血阳祭铠', en: 'Blood-Sun Ceremonial Mail', icon: '🛡️', stats: { deathblowResist: 16, lifesteal: 0.06 }, desc: '死门抗性+16%，吸血+6%', descEn: '+16% Deathblow Res, +6% Lifesteal' },
      accessory: { id: 'myt_me_acc',    region: 'mesoamerica_eclipse', role: 'accessory', tier: 'mythic', zh: '暗蚀圣徽', en: 'Umbral Eclipse Crest', icon: '🌘', stats: { lowLightCrit: 16, statusPotency: 18 }, desc: '低亮暴击+16%，异常效能+18%', descEn: '+16% Low-Light CRIT, +18% Status Potency' },
    },
    rlyeh_abyss: {
      weapon:    { id: 'myt_ra_weapon', region: 'rlyeh_abyss', role: 'weapon',    tier: 'mythic', zh: '旧日裂星', en: 'Star-Cleaver of Old', icon: '🌌', stats: { armorPen: 24, critDmg: 26 }, desc: '破甲+24%，爆伤+26%', descEn: '+24% Armor Pen, +26% CRIT DMG' },
      armor:     { id: 'myt_ra_armor',  region: 'rlyeh_abyss', role: 'armor',     tier: 'mythic', zh: '深渊凝壳', en: 'Abyssal Carapace', icon: '🐙', stats: { deathblowResist: 20, res_stun: 26 }, desc: '死门抗性+20%，眩晕抗+26%', descEn: '+20% Deathblow Res, +26% Stun Res' },
      accessory: { id: 'myt_ra_acc',    region: 'rlyeh_abyss', role: 'accessory', tier: 'mythic', zh: '时空奇点', en: 'Spacetime Singularity', icon: '⏳', stats: { procRate: 18, skillHaste: 18 }, desc: '触发率+18%，极速+18%', descEn: '+18% Proc Rate, +18% Skill Haste' },
    },
  };

  const DD_IMPLICIT_BY_ID = Object.create(null);
  Object.values(DD_BOSS_IMPLICITS).forEach(regMap => {
    Object.values(regMap).forEach(im => { DD_IMPLICIT_BY_ID[im.id] = im; });
  });
  const DD_MYTHIC_IMPLICIT_BY_ID = Object.create(null);
  Object.values(DD_MYTHIC_IMPLICITS).forEach(regMap => {
    Object.values(regMap).forEach(im => { DD_MYTHIC_IMPLICIT_BY_ID[im.id] = im; });
  });
  function lookupImplicitDef(impId) {
    return _eqOwn(DD_MYTHIC_IMPLICIT_BY_ID, impId) || _eqOwn(DD_IMPLICIT_BY_ID, impId) || null;
  }
  function resolveBossImplicit(regionId, slotId, rarity) {
    const srcMap = (rarity === 'mythic') ? DD_MYTHIC_IMPLICITS : DD_BOSS_IMPLICITS;
    const regMap = srcMap[regionId] || srcMap.northern_frost;
    const role = (slotId === 'weapon_l' || slotId === 'weapon_r') ? 'weapon'
      : ((slotId === 'acc_l' || slotId === 'acc_r' || slotId === 'acc_c') ? 'accessory' : 'armor');
    return regMap[role] || null;
  }

  const DD_ABYSSAL_CORRUPTIONS = [
    { id: 'cor_hubris',      zh: '狂妄裂颅', icon: '💀', slots: ['weapon_l', 'acc_l', 'acc_c'], stats: { critDmg: 45, maxHp: -12 }, penalty: { critTakenPct: 25 }, desc: '【深渊腐化】暴击伤害+45%｜代价：生命-12，受暴击伤害+25%', en: "Hubris Skullsplitter", descEn: "[Abyssal Corruption] Crit DMG +45% | Cost: Max HP -12, Crit DMG taken +25%" },
    { id: 'cor_overload',    zh: '过载触媒', icon: '⚗️', slots: ['weapon_r', 'acc_r', 'acc_c'], stats: { procRate: 20, statusPotency: 30 }, penalty: { rxSelfStress: 5 }, desc: '【深渊腐化】触发率+20%、异常效能+30%｜代价：每次触发反应自身+5压', en: "Overload Catalyst", descEn: "[Abyssal Corruption] Proc Rate +20%, Status Potency +30% | Cost: +5 self Stress per Reaction" },
    { id: 'cor_bloodpierce', zh: '嗜血凿甲', icon: '🩸', slots: ['weapon_l', 'weapon_r', 'acc_l'], stats: { armorPen: 30, dmgPct: 15 }, penalty: { actSelfHpPct: 6 }, desc: '【深渊腐化】破甲穿透+30%、伤害+15%｜代价：每次行动流失6%当前生命', en: "Bloodpierce Gouger", descEn: "[Abyssal Corruption] Armor Pen +30%, DMG +15% | Cost: Lose 6% current HP per action" },
    { id: 'cor_hourglass',   zh: '逆时沙漏', icon: '⏳', slots: ['hat', 'acc_r', 'acc_c'], stats: { skillHaste: 25 }, penalty: { dodge: -15, stressTakenPct: 12 }, desc: '【深渊腐化】技能急速+25%｜代价：闪避-15、受压+12%', en: "Reverse Hourglass", descEn: "[Abyssal Corruption] Skill Haste +25% | Cost: DODGE -15, Stress taken +12%" },
  ];
  const DD_CORRUPTION_BY_ID = Object.create(null);
  DD_ABYSSAL_CORRUPTIONS.forEach(c => { DD_CORRUPTION_BY_ID[c.id] = c; });

  const _EQ_STAT_WEIGHTS = {
    maxHp: 0.6, dmgPct: 1.5, crit: 2.0, acc: 1.2, dodge: 1.8, prot: 1.8, spd: 3.5,
    reactDmgPct: 1.1, stressResist: 1.0, goldBonus: 0.5, lifesteal: 180,
    deathblowResist: 1.0, lowLightDmg: 0.8, healPct: 1.2, virtueBonus: 1.0,
    res_stun: 0.4, res_blight: 0.4, res_bleed: 0.4, res_burn: 0.4, res_debuff: 0.4, res_move: 0.4,
    critDmg: 1.0, armorPen: 1.3, statusPotency: 0.9, procRate: 1.2, skillHaste: 1.5,
    executeBonus: 0.9, effectDurBonus: 14, effectStackBonus: 14, riposteBonus: 1.0, bonusVsMarked: 1.0
  };
  function scoreEquipStats(st) {
    if (!st || typeof st !== 'object') return 0;
    let s = 0;
    for (const k in st) {
      if (!Object.prototype.hasOwnProperty.call(st, k)) continue;
      const v = st[k];
      if (k === 'armorPierce' && v) {
        s += (typeof v === 'number' && Number.isFinite(v)) ? Math.round(v * 40 * 10) / 10 : 16;
      } else if (typeof v === 'number' && Number.isFinite(v)) {
        if (k === 'stressTakenPct') s -= v * 0.6;
        else s += v * (_EQ_STAT_WEIGHTS[k] || 1.0);
      }
    }
    return Math.round(s * 10) / 10;
  }
  function _scalePositiveStats(st, factor) {
    if (!st || !Number.isFinite(factor) || factor <= 0) return;
    for (const k of Object.keys(st)) {
      const v = st[k];
      if (typeof v !== 'number' || !Number.isFinite(v) || v <= 0) continue;
      if (k === 'effectDurBonus' || k === 'effectStackBonus' || k === 'stressTakenPct' || k === 'armorPierce') continue;
      if (k === 'lifesteal') st[k] = Number(Math.max(0.02, v * factor).toFixed(2));
      else st[k] = Math.max(1, Math.round(v * factor));
    }
  }
  // M1-Card2: 21 Regional Set Procs (activated at 6-piece, strictly isolated from B1 hero resources)
  const DD_REGIONAL_SET_PROCS = {
    set_nf_ragnarok:  { id: 'proc_nf_ragnarok',  hook: 'on_hit',        tier: 4, zh: '命中冻结目标获+3护盾(每回合1次)', en: "Hitting a Frozen target grants +3 Shield (1/turn)" },
    set_nf_blackwood: { id: 'proc_nf_blackwood', hook: 'on_kill',       tier: 4, zh: '击杀回4生命并减压2(每回合1次)', en: "On kill: heal 4 HP and relieve 2 Stress (1/turn)" },
    set_nf_rune:      { id: 'proc_nf_rune',      hook: 'on_reaction',   tier: 4, zh: '触发反应获速度+1(2回合)', en: "Triggering a Reaction grants +1 SPD (2 turns)" },
    set_cm_balor:     { id: 'proc_cm_balor',     hook: 'on_attack_pre', tier: 4, zh: '对衰变/标记目标增伤+8%', en: "+8% DMG vs Cursed or Marked targets" },
    set_cm_druid:     { id: 'proc_cm_druid',     hook: 'on_turn_start', tier: 4, zh: '回合初若受伤自动回2生命', en: "At turn start, if injured, auto-heal 2 HP" },
    set_cm_unseelie:  { id: 'proc_cm_unseelie',  hook: 'on_hit',        tier: 4, zh: '暴击或命中流血目标闪避+5(1回合)', en: "Crit or hitting a Bleeding target grants +5 DODGE (1 turn)" },
    set_mh_olympus:   { id: 'proc_mh_olympus',   hook: 'on_hurt',       tier: 4, zh: '受击护甲+4%，生命≤60%时架起1回合反击(2回合冷却)', en: "When hit: +4% PROT; at <=60% HP gain 1-turn Riposte (2-turn CD)" },
    set_mh_duat:      { id: 'proc_mh_duat',      hook: 'on_turn_start', tier: 4, zh: '回合初获+3圣盾', en: "At turn start, gain +3 Aegis Shield" },
    set_mh_styx:      { id: 'proc_mh_styx',      hook: 'on_attack_pre', tier: 4, zh: '对标记目标额外增伤+10%', en: "+10% bonus DMG vs Marked targets" },
    set_ac_babylon:   { id: 'proc_ac_babylon',   hook: 'on_reaction',   tier: 4, zh: '触发反应全队每员减压3点', en: "Triggering a Reaction relieves 3 Stress for all allies" },
    set_ac_asura:     { id: 'proc_ac_asura',     hook: 'on_hit',        tier: 4, zh: '命中灼烧目标附加3点穿甲业火', en: "Hitting a Burning target deals +3 armor-piercing Karmic Fire DMG" },
    set_ac_naga:      { id: 'proc_ac_naga',      hook: 'on_hit',        tier: 4, zh: '命中中毒目标降敌命中-5(1回合)', en: "Hitting a Poisoned target inflicts -5 ACC (1 turn)" },
    set_yh_orochi:    { id: 'proc_yh_orochi',    hook: 'on_kill',       tier: 4, zh: '击杀获暴击+6%(2回合)', en: "On kill: gain +6% CRIT (2 turns)" },
    set_yh_kitsune:   { id: 'proc_yh_kitsune',   hook: 'on_hurt',       tier: 4, zh: '受击降攻击者命中-5(1回合)', en: "When hit: inflict -5 ACC on attacker (1 turn)" },
    set_yh_raijin:    { id: 'proc_yh_raijin',    hook: 'on_reaction',   tier: 4, zh: '触发反应获伤害+6%(2回合)', en: "Triggering a Reaction grants +6% DMG (2 turns)" },
    set_me_bloodsun:  { id: 'proc_me_bloodsun',  hook: 'on_hit',        tier: 4, zh: '命中流血目标回复3生命', en: "Hitting a Bleeding target restores 3 HP" },
    set_me_mirror:    { id: 'proc_me_mirror',    hook: 'on_attack_pre', tier: 4, zh: '低光照(<=50)额外增伤+10%', en: "+10% bonus DMG at Low Torch (<=50)" },
    set_me_jade:      { id: 'proc_me_jade',      hook: 'on_turn_start', tier: 4, zh: '回合初若有压力自动减压2', en: "At turn start, if Stressed, auto-relieve 2 Stress" },
    set_ra_cthulhu:   { id: 'proc_ra_cthulhu',   hook: 'on_reaction',   tier: 4, zh: '触发反应附加目标1回合易伤', en: "Triggering a Reaction inflicts Vulnerable (1 turn)" },
    set_ra_hastur:    { id: 'proc_ra_hastur',    hook: 'on_attack_pre', tier: 4, zh: '对减益/衰变目标额外增伤+8%', en: "+8% bonus DMG vs Debuffed or Cursed targets" },
    set_ra_yog:       { id: 'proc_ra_yog',       hook: 'on_hurt',       tier: 4, zh: '受击减压3并获+2时空护盾', en: "When hit: relieve 3 Stress and gain +2 Spacetime Shield" },
  };
  const _SET_ELEM_ZH = { freeze: '冻结', bleed: '流血', sunder: '破甲', curse: '衰变', poison: '剧毒', shock: '感电', burn: '灼烧', void: '虚空' };
  const _SET_STAT_FMT = {
    maxHp: v => `生命+${v}`, dmgPct: v => `伤害+${v}%`, crit: v => `暴击+${v}%`, acc: v => `命中+${v}`,
    dodge: v => `闪避+${v}`, prot: v => `护甲+${v}%`, spd: v => `速度+${v}`, reactDmgPct: v => `元素反应+${v}%`,
    stressResist: v => `抗压+${v}%`, goldBonus: v => `金币+${v}%`, lifesteal: v => `吸血+${Math.round(v * 100)}%`,
    deathblowResist: v => `死门抗性+${v}%`, lowLightDmg: v => `低光伤+${v}%`, healPct: v => `治疗+${v}%`,
    riposteBonus: v => `反击+${v}%`, bonusVsMarked: v => `标记增伤+${v}%`,
    res_stun: v => `晕抗+${v}%`, res_blight: v => `毒抗+${v}%`, res_bleed: v => `血抗+${v}%`,
    res_burn: v => `火抗+${v}%`, res_debuff: v => `减益抗+${v}%`, res_move: v => `位移抗+${v}%`,
    effectDurBonus: v => `效果回合+${v}`, effectStackBonus: v => `效果层数+${v}`,
    onHitElem: v => `攻击附带${_SET_ELEM_ZH[v] || v}`,
    armorPierce: v => v === true ? '无视护甲' : `穿甲+${Math.round(Number(v) * 100)}%`,
  };
  function _formatSetTier(obj) {
    if (!obj || typeof obj !== 'object') return '';
    return Object.entries(obj).map(([k, v]) => _SET_STAT_FMT[k] ? _SET_STAT_FMT[k](v) : `${k}+${v}`).join('/');
  }
  const _SET_ELEM_EN = { freeze: 'Freeze', bleed: 'Bleed', sunder: 'Sunder', curse: 'Curse', poison: 'Poison', shock: 'Shock', burn: 'Burn', void: 'Void' };
  const _SET_STAT_FMT_EN = {
    maxHp: v => `HP+${v}`, dmgPct: v => `DMG+${v}%`, crit: v => `CRIT+${v}%`, acc: v => `ACC+${v}`,
    dodge: v => `DODGE+${v}`, prot: v => `PROT+${v}%`, spd: v => `SPD+${v}`, reactDmgPct: v => `Reaction+${v}%`,
    stressResist: v => `Stress Res+${v}%`, goldBonus: v => `Gold+${v}%`, lifesteal: v => `Lifesteal+${Math.round(v * 100)}%`,
    deathblowResist: v => `Deathblow Res+${v}%`, lowLightDmg: v => `Dark DMG+${v}%`, healPct: v => `Heal+${v}%`,
    riposteBonus: v => `Riposte+${v}%`, bonusVsMarked: v => `vs Marked+${v}%`,
    res_stun: v => `Stun Res+${v}%`, res_blight: v => `Blight Res+${v}%`, res_bleed: v => `Bleed Res+${v}%`,
    res_burn: v => `Burn Res+${v}%`, res_debuff: v => `Debuff Res+${v}%`, res_move: v => `Move Res+${v}%`,
    effectDurBonus: v => `Duration+${v}T`, effectStackBonus: v => `Stacks+${v}`,
    onHitElem: v => `On-Hit ${_SET_ELEM_EN[v] || v}`,
    armorPierce: v => v === true ? 'Ignore PROT' : `Armor Pen+${Math.round(Number(v) * 100)}%`,
  };
  function _formatSetTierEn(obj) {
    if (!obj || typeof obj !== 'object') return '';
    return Object.entries(obj).map(([k, v]) => _SET_STAT_FMT_EN[k] ? _SET_STAT_FMT_EN[k](v) : `${k}+${v}`).join('/');
  }

  // M6_B122_R285: 21 Regional Sets 2pc Soul Micro-Mechanics (1 concise regional identity sentence each, zero duplicates)
  const DD_REGIONAL_SET_2P_PROCS = {
    set_nf_ragnarok:  { id: 'p2_nf_ragnarok',  icon: '❄️', zh: '首回合获得+10%最大生命护盾', en: 'Round 1: gain +10% Max HP Shield' },
    set_nf_blackwood: { id: 'p2_nf_blackwood', icon: '🧊', zh: '受击时寒霜反震攻击者(速度-2,1回)', en: 'On hit: chill attacker (-2 SPD, 1t)' },
    set_nf_rune:      { id: 'p2_nf_rune',      icon: '💠', zh: '攻击冻结/减速目标伤害+10%', en: '+10% DMG vs Frozen/Slowed foes' },
    set_cm_balor:     { id: 'p2_cm_balor',     icon: '☠️', zh: '命中剧毒目标时向相邻敌扩散剧毒', en: 'Hitting Blighted foe spreads Blight to adjacent' },
    set_cm_druid:     { id: 'p2_cm_druid',     icon: '🌿', zh: '治疗同时赋予目标+5点护盾', en: 'Healing also grants target +5 Shield' },
    set_cm_unseelie:  { id: 'p2_cm_unseelie',  icon: '🌙', zh: '闪避≥20时回合初回复4%生命并减压3', en: 'DODGE >=20: heal 4% HP & -3 Stress at turn start' },
    set_mh_olympus:   { id: 'p2_mh_olympus',   icon: '⚡', zh: '命中感电目标链式弹射4点真伤', en: 'Hitting Shocked foe chains 4 True DMG' },
    set_mh_duat:      { id: 'p2_mh_duat',      icon: '☀️', zh: '护盾承伤时暴击+8%(2回)', en: 'Shield absorbing a hit grants +8% CRIT (2t)' },
    set_mh_styx:      { id: 'p2_mh_styx',      icon: '⚖️', zh: '首次濒危(≤25%血)稳血+8%并获反击', en: 'First time ≤25% HP: heal 8% & gain Riposte' },
    set_ac_babylon:   { id: 'p2_ac_babylon',   icon: '🏛️', zh: '首回合先手速度+4且首击伤害+10%', en: 'Round 1: +4 SPD & +10% first-hit DMG' },
    set_ac_asura:     { id: 'p2_ac_asura',     icon: '🔥', zh: '攻击高护甲(≥15%)目标穿甲增伤+12%', en: '+12% DMG vs Armored foes (PROT ≥15%)' },
    set_ac_naga:      { id: 'p2_ac_naga',      icon: '🐍', zh: '中后排(2-4位)出手后闪避+8(1回)', en: 'Acting from Ranks 2–4 grants +8 DODGE (1t)' },
    set_yh_orochi:    { id: 'p2_yh_orochi',    icon: '🩸', zh: '攻击流血目标暴击+10%且伤害+8%', en: '+10% CRIT & +8% DMG vs Bleeding foes' },
    set_yh_kitsune:   { id: 'p2_yh_kitsune',   icon: '🦊', zh: '攻击残血(≤35%)目标斩杀增伤+14%', en: '+14% Execute DMG vs foes ≤35% HP' },
    set_yh_raijin:    { id: 'p2_yh_raijin',    icon: '🥁', zh: '击杀回复6%生命并提速+3(2回)', en: 'On Kill: heal 6% HP & +3 SPD (2t)' },
    set_me_bloodsun:  { id: 'p2_me_bloodsun',  icon: '🩸', zh: '生命>50%时消耗3%生命换取+12%伤害', en: 'HP >50%: spend 3% HP for +12% DMG' },
    set_me_mirror:    { id: 'p2_me_mirror',    icon: '🪞', zh: '命中灼烧目标提速+2(2回)', en: 'Hitting a Burning foe grants +2 SPD (2t)' },
    set_me_jade:      { id: 'p2_me_jade',      icon: '🔆', zh: '高亮火把(≥70)全伤害+10%', en: 'At Torch ≥70: deal +10% DMG' },
    set_ra_cthulhu:   { id: 'p2_ra_cthulhu',   icon: '👁️', zh: '低火把(≤40)暴击+10%且伤害+8%', en: 'At Torch ≤40: +10% CRIT & +8% DMG' },
    set_ra_hastur:    { id: 'p2_ra_hastur',    icon: '👑', zh: '命中异常目标传染相邻敌闪避-10(2回)', en: 'Spreads -10 DODGE (2t) to adjacent foe' },
    set_ra_yog:       { id: 'p2_ra_yog',       icon: '🌀', zh: '高压(≥40)攻击附加4点深渊真伤', en: 'At Stress ≥40: attacks add +4 True DMG' }
  };

  // M6_R284: 6-Piece Ultimate Capstone Map (moved down from 8-piece for attainable 2/4/6 mix-and-match)
  const DD_SET6_CAPSTONE_BY_ELEM = {
    freeze: { fx: 'rxStressHeal', zh: '每次触发元素反应全队减压4点，反应伤+22%', en: 'Elemental Reactions relieve 4 Stress party-wide, Reaction DMG +22%', bonus: { reactDmgPct: 22, stressResist: 12 } },
    bleed:  { fx: 'killExtraAct', zh: '暴击或击杀回复12%生命并速度+3，伤害+15%', en: 'Crit or Kill heals 12% HP & +3 SPD, DMG +15%', bonus: { dmgPct: 15, spd: 3 } },
    sunder: { fx: 'critCdReset',  zh: '暴击缩减1项技能冷却1回合，暴击+9%', en: 'Crits reduce a skill CD by 1 turn, CRIT +9%', bonus: { crit: 9, dmgPct: 12 } },
    curse:  { fx: 'dotAmplify',   zh: '所有流血/剧毒/灼烧持续伤害+30%，抗压+14%', en: 'All Bleed/Blight/Burn DoTs +30%, Stress Res +14%', bonus: { reactDmgPct: 18, stressResist: 14 } },
    poison: { fx: 'dotAmplify',   zh: '剧毒与反应伤害+30%，治疗效果+16%', en: 'Blight & Reaction DMG +30%, Healing +16%', bonus: { reactDmgPct: 26, healPct: 16 } },
    shock:  { fx: 'critCdReset',  zh: '暴击刷新冷却1回合，反击伤害+24%', en: 'Crits reduce CD by 1 turn, Riposte DMG +24%', bonus: { riposteBonus: 24, crit: 8 } },
    burn:   { fx: 'killExtraAct', zh: '击杀回复12%生命并爆发增伤+16%', en: 'On Kill: heal 12% HP & +16% DMG', bonus: { dmgPct: 16, crit: 8 } },
    void:   { fx: 'lowLightCrit', zh: '低光照暴击+18%且元素反应全队减压4点', en: 'Low Torch CRIT +18% & Reactions relieve 4 Stress party-wide', bonus: { lowLightDmg: 20, reactDmgPct: 22 } }
  };

  // C9-EQ + M6_R284: Calibrate 21 regional sets into 2/4(Core Proc)/6(Ultimate Capstone) tiers
  DD_SETS.forEach(s => {
    if (!s || s.isClassSet) return;
    const totalSc = scoreEquipStats(s.b2) + scoreEquipStats(s.b4) + scoreEquipStats(s.b6);
    if (totalSc > 0) {
      const target = Math.max(120, Math.min(142, totalSc));
      if (totalSc < 118 || totalSc > 144) {
        const f = target / totalSc;
        _scalePositiveStats(s.b2, f);
        _scalePositiveStats(s.b4, f);
        _scalePositiveStats(s.b6, f);
      }
    }
    const sp = DD_REGIONAL_SET_PROCS[s.id];
    if (sp) s.setProc = sp;
    const p2 = DD_REGIONAL_SET_2P_PROCS[s.id];
    if (p2) s.set2Proc = p2;
    const m6 = DD_SET6_CAPSTONE_BY_ELEM[s.elem] || DD_SET6_CAPSTONE_BY_ELEM.freeze;
    s.set6Capstone = m6;
    s.desc = `2件(区域魂):${_formatSetTier(s.b2)}${p2 ? ' + ' + p2.zh : ''} · 4件(核心机制):${_formatSetTier(s.b4)}${sp ? ' + ' + sp.zh : ''} · 6件(终极质变):${_formatSetTier(s.b6)} + ${m6.zh}`;
    s.descEn = `2pc (Soul):${_formatSetTierEn(s.b2)}${p2 ? ' + ' + p2.en : ''} · 4pc (Core Proc):${_formatSetTierEn(s.b4)}${sp && sp.en ? ' + ' + sp.en : ''} · 6pc (Ultimate):${_formatSetTierEn(s.b6)} + ${m6.en}`;
  });

  function getEquipRollBounds(rarity) {
    if (rarity === 'mythic') return [0.88, 1.18];
    if (rarity === 'legendary') return [0.85, 1.12];
    return [0.90, 1.10];
  }

  function rollDynamicEquipInstance(item, rng) {
    if (!item || typeof item !== 'object') return item;
    if (item.rarity !== 'legendary' && item.rarity !== 'mythic') return item;
    const r = typeof rng === 'function' ? rng : Math.random;
    const baseTpl = item._templateStats || item.stats || {};
    const [minM, maxM] = getEquipRollBounds(item.rarity);
    let inst;
    try { inst = JSON.parse(JSON.stringify(item)); } catch (_) { return item; }
    const safeU = () => { const x = Number(r()); return Number.isFinite(x) ? Math.max(0, Math.min(0.999999, x)) : 0.5; };
    inst.baseId = item.baseId || item.id;
    inst.isInstance = true;
    inst.id = 'inst_' + inst.baseId + '_' + Date.now().toString(36) + '_' + Math.floor(safeU() * 99999).toString(36);
    inst._templateStats = Object.assign({}, baseTpl);
    inst.rollMultRange = [minM, maxM];
    const rolled = {};
    for (const k of Object.keys(baseTpl)) {
      const v = baseTpl[k];
      if (typeof v === 'number' && Number.isFinite(v) && v > 0 && k !== 'stressTakenPct') {
        const m = minM + safeU() * (maxM - minM);
        rolled[k] = k === 'lifesteal' ? Number(Math.max(0.01, v * m).toFixed(2)) : Math.max(1, Math.round(v * m));
      } else {
        rolled[k] = v;
      }
    }
    inst.stats = rolled;
    const q = computeEquipRollQuality(inst);
    inst.rollQualityPct = q.overallPct;
    inst.icon = item.icon || resolveChibiEquipIcon(inst);
    DD_EQUIP_BY_ID[inst.id] = inst;
    return inst;
  }

  function computeEquipRollQuality(it) {
    if (!it || !it.stats || typeof it.stats !== 'object') {
      return { overallPct: 100, tier: 'gold', stats: {} };
    }
    const baseTpl = it._templateStats || (it.baseId && Object.prototype.hasOwnProperty.call(DD_EQUIP_BY_ID, it.baseId) && DD_EQUIP_BY_ID[it.baseId]._templateStats) || it.stats;
    const [minM, maxM] = Array.isArray(it.rollMultRange) && it.rollMultRange.length === 2 ? it.rollMultRange : getEquipRollBounds(it.rarity);
    const perStat = {};
    let sumPct = 0, cnt = 0, corruptCnt = 0;
    for (const k of Object.keys(it.stats)) {
      const val = it.stats[k];
      if (typeof val === 'number' && !Number.isFinite(val)) { corruptCnt++; continue; }
      if (typeof val !== 'number' || val <= 0 || k === 'stressTakenPct') continue;
      const baseV = (typeof baseTpl[k] === 'number' && Number.isFinite(baseTpl[k]) && baseTpl[k] > 0) ? baseTpl[k] : val;
      const minV = k === 'lifesteal' ? Number((baseV * minM).toFixed(2)) : Math.max(1, Math.round(baseV * minM));
      const maxV = k === 'lifesteal' ? Number((baseV * maxM).toFixed(2)) : Math.max(1, Math.round(baseV * maxM));
      const pct = maxV > 0 ? Math.max(1, Math.min(100, Math.round((val / maxV) * 100))) : 100;
      perStat[k] = { val, min: minV, max: maxV, pct };
      sumPct += pct;
      cnt++;
    }
    const overallPct = cnt > 0 ? Math.max(1, Math.min(100, Math.round(sumPct / cnt))) : (corruptCnt > 0 ? 0 : 100);
    const tier = overallPct >= 95 ? 'gold' : (overallPct >= 80 ? 'purple' : 'muted');
    return { overallPct, tier, stats: perStat };
  }

  function formatStatWithRollPct(k, val, it, labelText) {
    const q = computeEquipRollQuality(it);
    const info = q.stats && q.stats[k];
    const pctStr = info ? ` (${info.pct}%)` : '';
    const vStr = k === 'lifesteal' ? `${Math.round(val * 100)}%` : `${val > 0 ? '+' : ''}${val}${/Pct|crit|prot|res_|Bonus|Pen|Haste|Potency|Rate|Resist/i.test(k) ? '%' : ''}`;
    return `${labelText || k} ${vStr}${pctStr}`;
  }

  function renderEquipRollBadgeHtml(it) {
    const q = computeEquipRollQuality(it);
    const color = q.tier === 'gold' ? '#f5c542' : (q.tier === 'purple' ? '#c084fc' : '#94a3b8');
    const _rEn = (typeof window !== 'undefined' && ((window.G && window.G.lang === 'en') || window.__DD_LANG__ === 'en')) || (typeof document !== 'undefined' && document.documentElement && /^en/i.test(document.documentElement.lang || '')); return `<span class="eq-roll-badge eq-roll-${q.tier}" data-roll-pct="${q.overallPct}" style="font-size:10px;font-weight:700;padding:1px 5px;border-radius:6px;border:1px solid ${color};color:${color};white-space:nowrap;">${_rEn ? 'Roll' : '品质'} ${q.overallPct}%</span>`;
  }

  DD_EQUIPMENT.forEach(it => {
    if (it.stats && !it._rawStats) it._rawStats = Object.assign({}, it.stats);
    const _rIdx = Math.max(0, _REG_ORDER.indexOf(it.region || it.regionId));
    const _rMul = 1 + _rIdx * 0.03;
    if (_rIdx > 0 && it.stats && !it._regScaled) {
      for (const [sk, sv] of Object.entries(it.stats)) {
        if (typeof sv === 'number' && sv > 0 && sk !== 'stressTakenPct') {
          it.stats[sk] = Math.abs(sv) < 1 ? Number((sv * _rMul).toFixed(3)) : Math.round(sv * _rMul);
        }
      }
      it._regScaled = true;
    }
    if ((it.rarity === 'mythic' || it.rarity === 'legendary') && !it.isCrafted && !it.implicitId) {
      const imp = resolveBossImplicit(it.region || it.regionId, it.slot, it.rarity);
      if (imp) {
        it.implicitId = imp.id;
        it.implicitZh = `${imp.icon} ${imp.zh}`;
        it.implicitDesc = imp.desc;
        it.implicitEn = `${imp.icon} ${imp.en || imp.zh}`;
        it.implicitDescEn = imp.descEn || imp.desc;
      }
    }
    if (it.stats && !it._secEnriched && it.dropSource !== 'boss') {
      const rarTier = it.rarity === 'mythic' ? 3 : (it.rarity === 'legendary' ? 2 : (it.rarity === 'epic' ? 1 : 0));
      if (rarTier > 0) {
        if (it.slot === 'hat')      it.stats.skillHaste = (it.stats.skillHaste || 0) + 4 + rarTier * 3;
        if (it.slot === 'weapon_l') { it.stats.critDmg = (it.stats.critDmg || 0) + 8 + rarTier * 6; it.stats.armorPen = (it.stats.armorPen || 0) + 4 + rarTier * 3; }
        if (it.slot === 'weapon_r') it.stats.statusPotency = (it.stats.statusPotency || 0) + 8 + rarTier * 6;
        if (it.slot === 'clothes')  { it.stats.res_bleed = (it.stats.res_bleed || 0) + 5 + rarTier * 3; it.stats.res_burn = (it.stats.res_burn || 0) + 4 + rarTier * 2; }
        if (it.slot === 'pants')    { it.stats.res_move = (it.stats.res_move || 0) + 5 + rarTier * 3; it.stats.res_blight = (it.stats.res_blight || 0) + 4 + rarTier * 2; }
        if (it.slot === 'shoes')    { it.stats.procRate = (it.stats.procRate || 0) + 3 + rarTier * 2; it.stats.skillHaste = (it.stats.skillHaste || 0) + 3 + rarTier * 2; }
        if (it.slot === 'bracer')   { it.stats.procRate = (it.stats.procRate || 0) + 4 + rarTier * 3; it.stats.armorPen = (it.stats.armorPen || 0) + 3 + rarTier * 2; }
        if (it.slot === 'acc_l')    it.stats.critDmg = (it.stats.critDmg || 0) + 6 + rarTier * 5;
        if (it.slot === 'acc_r')    it.stats.statusPotency = (it.stats.statusPotency || 0) + 6 + rarTier * 5;
        if (it.slot === 'acc_c')    { it.stats.deathblowResist = (it.stats.deathblowResist || 0) + 4 + rarTier * 2; it.stats.virtueBonus = (it.stats.virtueBonus || 0) + 3 + rarTier * 2; }
        // M1-Card1: Guarantee >= 3 distinct stat keys for every epic+ drop item
        const _fallbackKeys = ['skillHaste', 'res_debuff', 'procRate'];
        for (const _fk of _fallbackKeys) {
          if (Object.keys(it.stats).length >= 3) break;
          if (!( _fk in it.stats )) it.stats[_fk] = 3 + rarTier * 2;
        }
      }
      it._secEnriched = true;
    }
    // M1-Card1 7-Region Gear Gradient: Mythic 68 + regIdx*2.5 (68..83), Legendary 56 + regIdx*2.0 (56..68)
    if (it.stats && !it.isCrafted && (it.rarity === 'legendary' || it.rarity === 'mythic')) {
      const tgtSc = it.rarity === 'mythic' ? (68 + _rIdx * 2.5) : (56 + _rIdx * 2.0);
      for (let _si = 0; _si < 2; _si++) {
        const curSc = scoreEquipStats(it.stats);
        if (Math.abs(curSc - tgtSc) <= 0.6) break;
        const _posOnly = {};
        for (const [_pk, _pv] of Object.entries(it.stats)) {
          if (typeof _pv === 'number' && _pv > 0 && _pk !== 'stressTakenPct' && _pk !== 'critTakenPct' && _pk !== 'rxSelfStress' && _pk !== 'actSelfHpPct') _posOnly[_pk] = _pv;
        }
        const posSc = scoreEquipStats(_posOnly);
        if (posSc > 0) {
          const negSc = curSc - posSc;
          const factor = (tgtSc - negSc) / posSc;
          if (factor > 0.4 && factor < 2.5) _scalePositiveStats(it.stats, factor);
        }
      }
    }
    if (it.stats && !it._templateStats) it._templateStats = Object.assign({}, it.stats);
    DD_EQUIP_BY_ID[it.id] = it;
    if (!DD_EQUIP_BY_REGION[it.region]) DD_EQUIP_BY_REGION[it.region] = [];
    DD_EQUIP_BY_REGION[it.region].push(it);
  });

  function canEquipInSlot(item, slotId, heroId) {
    if (!item || !slotId) return false;
    if (heroId && item.heroRestrict && item.heroRestrict !== heroId) return false;
    const sm = DD_SLOT_BY_ID[slotId];
    if (!sm) return false;
    return item.category === sm.category;
  }

  function getCompatibleSlots(item) {
    if (!item) return [];
    return DD_EQUIP_SLOTS.filter(s => s.category === item.category).map(s => s.id);
  }

  function migrateHeroEquipment(equipMap) {
    const out = {};
    DD_EQUIP_SLOTS.forEach(s => { out[s.id] = null; });
    if (!equipMap || typeof equipMap !== 'object') return out;
    const legacyFallback = { weapon: 'weapon_l', armor: 'clothes', amulet: 'acc_r', relic: 'acc_l', emblem: 'bracer', curio: 'acc_c' };
    for (const k in equipMap) {
      const eqId = equipMap[k];
      if (!eqId) continue;
      const it = (typeof eqId === 'string' && Object.prototype.hasOwnProperty.call(DD_EQUIP_BY_ID, eqId)) ? DD_EQUIP_BY_ID[eqId] : null;
      if (!it) {
        if (DD_SLOT_BY_ID[k] && /^(crafted_|clsrelic_|inst_)/.test(String(eqId)) && !out[k]) out[k] = eqId;
        continue;
      }
      if (DD_SLOT_BY_ID[k] && canEquipInSlot(it, k) && !out[k]) {
        out[k] = eqId;
      } else {
        const compat = getCompatibleSlots(it);
        const freeSlot = compat.find(sid => !out[sid]) || legacyFallback[k] || compat[0];
        if (freeSlot && !out[freeSlot]) out[freeSlot] = eqId;
      }
    }
    return out;
  }

  const _eqHasOwn = Object.prototype.hasOwnProperty;
  function _eqOwn(map, k) { return (map && typeof k === 'string' && _eqHasOwn.call(map, k)) ? map[k] : null; }

  function computeEquipmentBonuses(equipMap, enhanceMap) {
    const total = {
      maxHp: 0, dmgPct: 0, crit: 0, acc: 0, dodge: 0, prot: 0, spd: 0,
      reactDmgPct: 0, stressResist: 0, goldBonus: 0, lifesteal: 0,
      deathblowResist: 0, lowLightDmg: 0, healPct: 0, virtueBonus: 0,
      res_stun: 0, res_blight: 0, res_bleed: 0, res_burn: 0, res_debuff: 0, res_move: 0,
      critDmg: 0, armorPen: 0, statusPotency: 0, procRate: 0, skillHaste: 0, executeBonus: 0, effectDurBonus: 0, effectStackBonus: 0,
      critTakenPct: 0, rxSelfStress: 0, actSelfHpPct: 0,
      stressTakenPct: 0, armorPierce: false, riposteBonus: 0, bonusVsMarked: 0, onHitElems: [], traits: [], implicits: [], corruptions: [], set8Effects: [], classSetEffects: [], setProcs: [], activeSets: []
    };
    if (!equipMap) return total;
    const enh = enhanceMap || (typeof window !== 'undefined' && window.__DD_ENHANCE_MAP__) || {};
    const setCounts = Object.create(null);
    const addStats = (st, mult) => {
      if (!st || typeof st !== 'object') return;
      const m = (Number.isFinite(mult) && mult > 0) ? mult : 1;
      for (const k in st) {
        if (!Object.prototype.hasOwnProperty.call(st, k)) continue;
        if (k === 'onHitElem') { if (total.onHitElems.indexOf(st[k]) === -1) total.onHitElems.push(st[k]); }
        else if (k === 'armorPierce') { if (st[k] === true) total.armorPierce = true; else if (typeof st[k] === 'number' && st[k] > 0 && total.armorPierce !== true) total.armorPierce = Math.max(Number(total.armorPierce || 0), st[k]); }
        else if (typeof st[k] === 'number' && Number.isFinite(st[k]) && _eqHasOwn.call(total, k) && typeof total[k] === 'number') {
          const val = (m === 1 || st[k] < 0 || k === 'stressTakenPct') ? st[k] : (k === 'lifesteal' ? Number((st[k] * m).toFixed(2)) : Math.round(st[k] * m));
          total[k] = total[k] + val;
        }
      }
    };
    for (const slotKey in equipMap) {
      if (!Object.prototype.hasOwnProperty.call(equipMap, slotKey)) continue;
      const idOrObj = equipMap[slotKey];
      const it = typeof idOrObj === 'string' ? _eqOwn(DD_EQUIP_BY_ID, idOrObj) : idOrObj;
      if (!it || typeof it !== 'object') continue;
      const rawLv = Number(it.enhanceLv != null ? it.enhanceLv : (enh[it.id] || 0));
      const lv = it.isCrafted ? Math.max(0, Math.min(5, Number.isFinite(rawLv) ? Math.floor(rawLv) : 0)) : 0;
      const enhMult = 1 + lv * 0.05;
      addStats(it.stats, enhMult);
      // +3 / +5 Enhance Milestone Perks (M1-Card1: full 1.0x milestone bonus)
      if (it.isCrafted && lv >= 3) {
        const m3 = getEnhanceMilestoneBonus(slotKey, 3);
        addStats(m3, 1.0);
      }
      if (it.isCrafted && lv >= 5) {
        const m5 = getEnhanceMilestoneBonus(slotKey, 5);
        addStats(m5, 1.0);
      }
      // Build-Defining Mechanical Trait aggregation (validated own-property)
      const _trDef = _eqOwn(DD_TRAIT_BY_ID, it.traitId);
      if (_trDef && total.traits.indexOf(it.traitId) === -1) {
        total.traits.push(it.traitId);
      }
      // Boss/Mythic/Legendary Drop Native Regional Implicit Mechanism (non-stacking per unique implicitId & region:role)
      const _impDef = lookupImplicitDef(it.implicitId);
      if (_impDef && total.implicits.indexOf(it.implicitId) === -1) {
        total.implicits.push(it.implicitId);
        const _rrKey = (_impDef.region || '') + ':' + (_impDef.role || '');
        if (!total._impRR) total._impRR = Object.create(null);
        if (_impDef.stats && !total._impRR[_rrKey]) {
          total._impRR[_rrKey] = it.implicitId;
          addStats(_impDef.stats, 1);
        }
      }
      // Abyssal Double-Edged Corruption Affix
      const _corDef = _eqOwn(DD_CORRUPTION_BY_ID, it.corruptionId);
      if (_corDef) {
        const cor = _corDef;
        if (total.corruptions.indexOf(cor.id) === -1) total.corruptions.push(cor.id);
        addStats(cor.stats, 1);
        if (cor.penalty) {
          if (cor.penalty.critTakenPct) total.critTakenPct += cor.penalty.critTakenPct;
          if (cor.penalty.rxSelfStress) total.rxSelfStress += cor.penalty.rxSelfStress;
          if (cor.penalty.actSelfHpPct) total.actSelfHpPct += cor.penalty.actSelfHpPct;
          if (cor.penalty.dodge) total.dodge += cor.penalty.dodge;
          if (cor.penalty.stressTakenPct) total.stressTakenPct += cor.penalty.stressTakenPct;
        }
      }
      // Body-part intrinsic DD resistance bonuses (strengthened by forging +0..+5)
      if (slotKey === 'hat')     { total.res_debuff += 6 + lv * 2; total.res_stun += 4 + lv; }
      if (slotKey === 'clothes') { total.res_bleed += 6 + lv * 2; total.res_burn += 6 + lv * 2; }
      if (slotKey === 'pants')   { total.res_move += 8 + lv * 2; total.res_blight += 5 + lv; }
      if (slotKey === 'shoes')   { total.res_move += 6 + lv * 2; }
      if (slotKey === 'bracer')  { total.res_stun += 6 + lv * 2; }
      if (slotKey === 'acc_l')   { total.virtueBonus += 4 + lv; }
      if (slotKey === 'acc_r')   { total.res_blight += 6 + lv; total.res_debuff += 6 + lv; }
      if (slotKey === 'acc_c')   { total.deathblowResist += 4 + lv; total.virtueBonus += 3 + lv; }
      const _effSetId = it.infusedSetId || it.setId || null;
      if (_effSetId) {
        if (it.infusedSetId) total._infusedCount = (total._infusedCount || 0) + 1;
        setCounts[_effSetId] = (setCounts[_effSetId] || 0) + 1;
      }
    }
    for (const sid in setCounts) {
      const cnt = setCounts[sid];
      const s = _eqOwn(DD_SET_BY_ID, sid);
      if (!s) continue;
      const tiers = [];
      if (cnt >= 2 && s.b2) { addStats(s.b2); tiers.push(2); }
      if (cnt >= 4 && s.b4) {
        addStats(s.b4);
        tiers.push(4);
        if (s.setProc && s.setProc.id && total.setProcs.indexOf(s.setProc.id) === -1) total.setProcs.push(s.setProc.id);
      }
      if (cnt >= 6 && s.b6) {
        addStats(s.b6);
        tiers.push(6);
        if (!s.isClassSet) {
          const m6 = s.set6Capstone || DD_SET6_CAPSTONE_BY_ELEM[s.elem] || DD_SET6_CAPSTONE_BY_ELEM.freeze;
          addStats(m6.bonus);
          if (total.set8Effects.indexOf(m6.fx) === -1) total.set8Effects.push(m6.fx);
        }
      }
      if (s.classFx && cnt >= 2 && total.classSetEffects.indexOf(s.classFx) === -1) total.classSetEffects.push(s.classFx);
      if (tiers.length) total.activeSets.push({ id: s.id, zh: s.zh, en: s.en || s.nameEn || s.zh, count: cnt, tiers, isClassSet: !!s.isClassSet, desc: s.desc, descEn: s.descEn || s.desc });
    }
    if (total._impRR) delete total._impRR;
    return total;
  }

  function attachRegionalSetToDrop(item, regionId, enemyTier, r) {
    if (!item || typeof item !== 'object') return item;
    if (item.setId) return item;
    const regKey = regionId || item.region || '';
    const regSets = DD_SETS.filter(s => s && !s.isClassSet && s.region === regKey);
    if (!regSets.length) return item;
    const chance = enemyTier === 'boss' ? 1.0 : ((enemyTier === 'elite' || enemyTier === 'chest' || enemyTier === 'curio') ? 0.80 : 0.45);
    if (chance < 1.0 && r() >= chance) return item;
    const elemMatches = item.elem ? regSets.filter(s => s.elem === item.elem) : [];
    const chosenPool = (elemMatches.length && r() < 0.55) ? elemMatches : regSets;
    const pickedSet = chosenPool[Math.floor(r() * chosenPool.length)] || regSets[0];
    let inst = item;
    if (!item.isInstance) {
      try { inst = JSON.parse(JSON.stringify(item)); } catch (_) { inst = Object.assign({}, item); }
      inst.baseId = item.baseId || item.id;
      inst.isInstance = true;
      inst.id = 'drop_' + inst.baseId + '_' + Date.now().toString(36) + '_' + Math.floor(r() * 99999).toString(36);
    }
    inst.setId = pickedSet.id;
    inst.setZh = pickedSet.zh;
    inst.setEn = pickedSet.en || pickedSet.nameEn || pickedSet.zh;
    DD_EQUIP_BY_ID[inst.id] = inst;
    return inst;
  }

  function rollLootDrop(regionId, enemyTier, bossId, rng) {
    const r = rng || Math.random;
    const regList = _eqOwn(DD_EQUIP_BY_REGION, regionId);
    const srcTier = (enemyTier === 'chest' || enemyTier === 'curio') ? 'elite' : enemyTier;
    const pool = (Array.isArray(regList) ? regList : []).filter(it => it.dropSource === srcTier);
    let picked = null;
    if (srcTier === 'boss' && bossId) {
      const exact = pool.filter(it => it.bossId === bossId);
      if (exact.length) {
        const hasExactMythic = exact.some(it => it.rarity === 'mythic');
        const regionMythics = !hasExactMythic ? pool.filter(it => it.rarity === 'mythic') : [];
        if (!hasExactMythic && regionMythics.length && r() < 0.35) {
          picked = regionMythics[Math.floor(r() * regionMythics.length)];
        } else {
          picked = exact[Math.floor(r() * exact.length)];
        }
      }
    }
    if (!picked) picked = pool.length ? pool[Math.floor(r() * pool.length)] : null;
    if (!picked) return null;
    if (picked.rarity === 'legendary' || picked.rarity === 'mythic') {
      if (picked.rarity === 'mythic' && typeof window !== 'undefined' && window.DDEvents && typeof window.DDEvents.emit === 'function') window.DDEvents.emit('combat:mythic_drop', { item: picked, region: regionId });
      const _rv = r();
      const dyn = rollDynamicEquipInstance(picked, () => _rv);
      let _sr = Math.floor(_rv * 4294967296) >>> 0;
      const _setRng = () => { _sr = (_sr * 1664525 + 1013904223) >>> 0; return _sr / 4294967296; };
      return attachRegionalSetToDrop(dyn, regionId, enemyTier, _setRng);
    }
    let _sr2 = 2166136261;
    const _key = String(picked.id || '') + '|' + String(regionId || '') + '|' + String(enemyTier || '');
    for (let _i = 0; _i < _key.length; _i++) { _sr2 ^= _key.charCodeAt(_i); _sr2 = Math.imul(_sr2, 16777619) >>> 0; }
    const _setRng2 = () => { _sr2 = (_sr2 * 1664525 + 1013904223) >>> 0; return _sr2 / 4294967296; };
    return attachRegionalSetToDrop(picked, regionId, enemyTier, _setRng2);
  }


  // Town-Forged Q-Chibi Equipment Generator (uses Q-chibi cel-shaded art ../assets/dd_equipment_q/<region>/<slot>.webp)
  function registerCraftedItems(list) {
    if (!Array.isArray(list)) return;
    list.forEach(it => {
      if (!it || !it.id) return;
      if (it.isCrafted) {
        if (!it.traitId) {
          if (it.isClassRelic && it.heroRestrict && HERO_RELIC_TRAIT[it.heroRestrict]) {
            it.traitId = HERO_RELIC_TRAIT[it.heroRestrict];
          } else {
            const pool = REGION_TRAIT_POOLS[it.region] || DD_EQUIP_TRAITS.map(t => t.id);
            let h = 0;
            for (let i = 0; i < it.id.length; i++) h = (h * 31 + it.id.charCodeAt(i)) >>> 0;
            it.traitId = pool[h % pool.length];
          }
        }
        const tObj = _eqOwn(DD_TRAIT_BY_ID, it.traitId);
        if (tObj) {
          it.traitZh = tObj.icon ? `${tObj.icon} ${tObj.zh}` : tObj.zh;
          it.traitDesc = tObj.desc;
          it.traitEn = tObj.icon ? `${tObj.icon} ${tObj.en || tObj.zh}` : (tObj.en || tObj.zh);
          it.traitDescEn = tObj.descEn || tObj.desc;
        }
        const _ci = resolveChibiEquipIcon(it);
        if (_ci) it.icon = _ci;
      } else if (it.isInstance) {
        const baseRef = _eqOwn(DD_EQUIP_BY_ID, it.baseId);
        if (!it._templateStats && baseRef && baseRef._templateStats) {
          it._templateStats = Object.assign({}, baseRef._templateStats);
        }
        if (!it.implicitId && (it.rarity === 'mythic' || it.rarity === 'legendary')) {
          const imp = resolveBossImplicit(it.region || it.regionId, it.slot, it.rarity);
          if (imp) {
            it.implicitId = imp.id;
            it.implicitZh = `${imp.icon} ${imp.zh}`;
            it.implicitDesc = imp.desc;
            it.implicitEn = `${imp.icon} ${imp.en || imp.zh}`;
            it.implicitDescEn = imp.descEn || imp.desc;
          }
        } else if (it.implicitId && (!it.implicitEn || !it.implicitDescEn)) {
          const impRef = lookupImplicitDef(it.implicitId);
          if (impRef) {
            it.implicitEn = `${impRef.icon} ${impRef.en || impRef.zh}`;
            it.implicitDescEn = impRef.descEn || impRef.desc;
          }
        }
        if (it.corruptionId && (!it.corruptionEn || !it.corruptionDescEn)) {
          const corRef = _eqOwn(DD_CORRUPTION_BY_ID, it.corruptionId);
          if (corRef) {
            it.corruptionEn = `${corRef.icon} ${corRef.en || corRef.zh}`;
            it.corruptionDescEn = corRef.descEn || corRef.desc;
          }
        }
        if (it.infusedSetId && !it.infusedSetEn) {
          const isRef = _eqOwn(DD_SET_BY_ID, it.infusedSetId);
          if (isRef) it.infusedSetEn = isRef.en || isRef.zh;
        }
        if (typeof it.rollQualityPct !== 'number' || !Number.isFinite(it.rollQualityPct)) {
          it.rollQualityPct = computeEquipRollQuality(it).overallPct;
        }
        if (!it.icon) {
          const _ci = resolveChibiEquipIcon(it);
          if (_ci) it.icon = _ci;
        }
      }
      DD_EQUIP_BY_ID[it.id] = it;
    });
  }


  // ===== 12 BUILD-DEFINING MECHANICAL TRAITS (NON-HOMOGENIZED EQUIPMENT DEPTH) =====
  const DD_EQUIP_TRAITS = [
    { id: 'first_strike',    zh: '先攻突袭',   icon: '⚡', desc: '第1回合伤害+38%·暴击+20%，抢占先手秒杀核心', en: "First Strike", descEn: "Round 1 DMG +38% · CRIT +20% for explosive opening burst" },
    { id: 'berserk_blood',   zh: '残血狂怒',   icon: '🩸', desc: '每损失10%生命，伤害+6%·暴击+3%（绝境狂战）', en: "Berserk Blood", descEn: "+6% DMG & +3% CRIT per 10% missing HP" },
    { id: 'crit_siphon',     zh: '暴击汲魂',   icon: '💎', desc: '每次暴击回复10%最大生命并减压-8', en: "Crit Siphon", descEn: "Crits heal 10% Max HP and relieve 8 Stress" },
    { id: 'kill_frenzy',     zh: '斩杀嗜血',   icon: '💀', desc: '击杀敌人后减压-14并获得2回合+18%伤害狂热', en: "Kill Frenzy", descEn: "Kills relieve 14 Stress and grant +18% DMG for 2 turns" },
    { id: 'thorns_counter',  zh: '荆棘反伤',   icon: '🌵', desc: '受击时反弹25%伤害并附加流血', en: "Thorns Counter", descEn: "Reflects 25% damage taken and inflicts Bleed" },
    { id: 'vanguard_wall',   zh: '前排铁壁',   icon: '🛡️', desc: '位于1~2号位时额外护甲+18%·抗压+15%', en: "Vanguard Wall", descEn: "In Rank 1-2: +18% PROT & +15% Stress Res" },
    { id: 'sniper_perch',    zh: '后排狙镜',   icon: '🎯', desc: '位于3~4号位时伤害+22%·暴击+12%·穿透40%护甲', en: "Sniper Perch", descEn: "In Rank 3-4: +22% DMG, +12% CRIT, 40% Armor Pierce" },
    { id: 'dark_omen',       zh: '微光猎手',   icon: '🌑', desc: '火把≤50时伤害+32%·闪避+14（暗流特化）', en: "Dark Omen", descEn: "At Torch <=50: +32% DMG & +14 DODGE" },
    { id: 'radiant_grace',   zh: '圣光庇佑',   icon: '☀️', desc: '火把≥75时治疗+25%·护甲+12%·受压-20%', en: "Radiant Grace", descEn: "At Torch >=75: +25% Heal, +12% PROT, -20% Stress taken" },
    { id: 'dot_catalyst',    zh: '蚀骨催化',   icon: '🧪', desc: '元素反应伤害+35%·持续伤害(烧/血/毒)强化+35%', en: "Blight Catalyst", descEn: "Reaction DMG +35% · Burn/Bleed/Poison DMG +35%" },
    { id: 'riposte_master',  zh: '剑圣反噬',   icon: '⚔️', desc: '反击伤害+45%，攻击后35%概率自动进入反击架势', en: "Riposte Master", descEn: "Riposte DMG +45%; 35% chance to enter Riposte after attacking" },
    { id: 'deaths_defiance', zh: '死门逆转',   icon: '🔥', desc: '生命≤35%或濒死时伤害+45%·闪避+25·死门抗性+15%', en: "Death's Defiance", descEn: "At <=35% HP or Death Door: +45% DMG, +25 DODGE, +15% Deathblow Res" },
  ];
  const DD_TRAIT_BY_ID = Object.create(null);
  DD_EQUIP_TRAITS.forEach(tr => { DD_TRAIT_BY_ID[tr.id] = tr; });

  const REGION_TRAIT_POOLS = {
    northern_frost:      ['vanguard_wall', 'thorns_counter', 'deaths_defiance', 'radiant_grace'],
    celtic_mists:        ['first_strike', 'dark_omen', 'sniper_perch', 'crit_siphon'],
    mediterranean_hades: ['riposte_master', 'kill_frenzy', 'vanguard_wall', 'sniper_perch'],
    ancient_cradle:      ['dot_catalyst', 'radiant_grace', 'crit_siphon', 'first_strike'],
    yomi_hyakki:         ['first_strike', 'crit_siphon', 'riposte_master', 'kill_frenzy'],
    mesoamerica_eclipse: ['berserk_blood', 'deaths_defiance', 'kill_frenzy', 'thorns_counter'],
    rlyeh_abyss:         ['dark_omen', 'dot_catalyst', 'berserk_blood', 'sniper_perch'],
  };

  const HERO_RELIC_TRAIT = {
    ds_whale: 'vanguard_wall',
    gpt_dragon: 'berserk_blood',
    claude_flame: 'dot_catalyst',
    gemini_cat: 'first_strike',
    grok_vamp: 'crit_siphon',
    sd_seed: 'dot_catalyst',
    wenxin_antique: 'deaths_defiance',
    longcat_hunter: 'sniper_perch',
    minimax_conch: 'radiant_grace',
    kimi_moon: 'sniper_perch',
    glm_fox: 'dark_omen',
    qwen_summon: 'dot_catalyst',
    mistral_baguette: 'riposte_master',
    llama_alpaca: 'radiant_grace',
    mimo_jester: 'kill_frenzy',
  };

  function resolveChibiEquipIcon(item) {
    const _svg = (typeof window !== 'undefined' && window.DDEquipSvg) || (typeof globalThis !== 'undefined' && globalThis.DDEquipSvg);
    if (_svg && typeof _svg.getEquipIconUri === 'function') {
      return _svg.getEquipIconUri(item);
    }
    if (item && item.icon) return item.icon;
    if (item && item.isClassRelic && item.heroRestrict) return (typeof window !== 'undefined' && window.__DD_ATLAS_URL__) ? window.__DD_ATLAS_URL__(`../assets/dd_class_relics/relic_${item.heroRestrict}.webp`) : `../assets/dd_class_relics/relic_${item.heroRestrict}.webp`;
    if (item && item.region && item.slot) return (typeof window !== 'undefined' && window.__DD_ATLAS_URL__) ? window.__DD_ATLAS_URL__(`../assets/dd_equipment_q/${item.region}/${item.slot}.webp`) : `../assets/dd_equipment_q/${item.region}/${item.slot}.webp`;
    return '';
  }

  function craftTownEquipment(opts) {
    opts = opts || {};
    const slotId = opts.slot || opts.slotId || 'weapon_l';
    const regionId = opts.region || opts.regionId || 'northern_frost';
    const bsLv = Math.max(1, Math.min(5, Number(opts.blacksmithLv || 1)));
    const rng = opts.rng || Math.random;
    const slotObj = DD_SLOT_BY_ID[slotId] || DD_EQUIP_SLOTS[0];
    const regPool = DD_EQUIP_BY_REGION[regionId] || DD_EQUIPMENT;
    const sameSlot = regPool.filter(x => x.slot === slotId);
    const setFiltered = opts.setId ? sameSlot.filter(x => x.setId === opts.setId) : sameSlot;
    const pickPool = setFiltered.length ? setFiltered : sameSlot;
    const baseTpl = pickPool.length ? pickPool[Math.floor(rng() * pickPool.length)] : regPool[0];
    // Guarantee 10/10 full-set coverage when a specific setId is requested
    const regSets = DD_SETS.filter(s => s.region === regionId);
    const fallbackSet = regSets.length ? regSets[Math.floor(rng() * regSets.length)] : DD_SETS[0];
    const targetSet = (typeof opts.setId === 'string' && Object.prototype.hasOwnProperty.call(DD_SET_BY_ID, opts.setId) && DD_SET_BY_ID[opts.setId]) ? DD_SET_BY_ID[opts.setId] : fallbackSet;
    const tpl = targetSet ? Object.assign({}, baseTpl, { setId: targetSet.id, setZh: targetSet.zh, setEn: targetSet.en || targetSet.zh, regionEn: targetSet.regionEn || baseTpl.regionEn, elem: targetSet.elem || baseTpl.elem }) : baseTpl;
    const rarityRoll = rng() + (bsLv - 1) * 0.14;
    let rarity = 'rare', rarityZh = '精良', mul = 1.0;
    if (rarityRoll >= 1.15) { rarity = 'mythic'; rarityZh = '神话'; mul = 1.28; }
    else if (rarityRoll >= 0.78) { rarity = 'legendary'; rarityZh = '传说'; mul = 1.18; }
    else if (rarityRoll >= 0.42) { rarity = 'epic'; rarityZh = '史诗'; mul = 1.09; }
    const stats = {};
    const SLOT_IDENTITY = {
      hat:      { acc: 4, stressResist: 6, skillHaste: 8 },
      weapon_l: { dmgPct: 6, acc: 3, critDmg: 14, armorPen: 8 },
      weapon_r: { acc: 4, spd: 1, statusPotency: 16 },
      clothes:  { maxHp: 8, prot: 4 },
      pants:    { maxHp: 6, dodge: 4 },
      shoes:    { spd: 2, dodge: 4, skillHaste: 6, procRate: 6 },
      bracer:   { crit: 4, procRate: 8, armorPen: 6 },
      acc_l:    { crit: 3, critDmg: 12, reactDmgPct: 6 },
      acc_r:    { stressResist: 6, healPct: 6, statusPotency: 12 },
      acc_c:    { deathblowResist: 5, virtueBonus: 5 },
    };
    const ELEM_IDENTITY = {
      burn:   { dmgPct: 4, reactDmgPct: 6 },
      freeze: { prot: 4, res_stun: 8 },
      shock:  { spd: 1, crit: 4 },
      sunder: { acc: 5, dmgPct: 4 },
      poison: { reactDmgPct: 8, res_blight: 8 },
      bleed:  { crit: 4, lifesteal: 0.04 },
      void:   { lowLightDmg: 10, stressResist: 6 },
      curse:  { dodge: 5, reactDmgPct: 8 },
    };
    const mergedBase = Object.assign({}, tpl._rawStats || tpl.stats || {});
    for (const _ck of Object.keys(mergedBase)) { if (typeof mergedBase[_ck] === 'number' && (mergedBase[_ck] < 0 || _ck === 'stressTakenPct' || _ck === 'critTakenPct' || _ck === 'rxSelfStress' || _ck === 'actSelfHpPct')) delete mergedBase[_ck]; }
    const _craftRIdx = Math.max(0, _REG_ORDER.indexOf(regionId));
    const _craftRMul = 1 + _craftRIdx * 0.06;
    const slotBonus = SLOT_IDENTITY[slotId] || {};
    const elemBonus = ELEM_IDENTITY[tpl.elem] || {};
    Object.entries(slotBonus).forEach(([k, v]) => { mergedBase[k] = (mergedBase[k] || 0) + v; });
    Object.entries(elemBonus).forEach(([k, v]) => { mergedBase[k] = (mergedBase[k] || 0) + v; });
    if ((slotId === 'hat' || slotId === 'weapon_l' || slotId === 'weapon_r') && mergedBase.crit) {
      const cConv = mergedBase.crit;
      delete mergedBase.crit;
      if (slotId === 'hat') mergedBase.acc = (mergedBase.acc || 0) + cConv;
      else mergedBase.dmgPct = (mergedBase.dmgPct || 0) + cConv;
    }
    Object.entries(mergedBase).forEach(([k, v]) => {
      if (typeof v === 'number') {
        stats[k] = k === 'lifesteal'
          ? Number((v * mul).toFixed(2))
          : Math.max(1, Math.round(v * mul * _craftRMul * (1 + (bsLv - 1) * 0.04)));
      }
    });
    const _craftSc = scoreEquipStats(stats);
    const _craftRarMult = rarity === 'mythic' ? 1.35 : (rarity === 'legendary' ? 1.14 : (rarity === 'epic' ? 1.07 : 1.0));
    const _craftTarget = (35.5 + (bsLv - 1) * 1.75 + _craftRIdx * 2.36) * _craftRarMult;
    if (_craftSc > 0) _scalePositiveStats(stats, _craftTarget / _craftSc);
    const uid = `crafted_${regionId}_${slotId}_${Date.now().toString(36)}_${Math.floor(rng() * 9999)}`;
    const trPool = REGION_TRAIT_POOLS[regionId] || ['first_strike', 'crit_siphon', 'vanguard_wall', 'dot_catalyst'];
    const rolledTraitId = trPool[Math.floor(rng() * trPool.length)];
    const rolledTrait = DD_TRAIT_BY_ID[rolledTraitId];
    const crafted = {
      id: uid,
      name: `镇锻·${(tpl.setZh || tpl.regionZh || '秘银').slice(0, 4)}${slotObj.zh}`,
      region: regionId,
      regionZh: tpl.regionZh,
      slot: slotId,
      slotZh: slotObj.zh,
      dropSource: 'crafted',
      isCrafted: true,
      enhanceLv: 0,
      blacksmithLv: bsLv,
      rarity,
      rarityZh,
      setId: tpl.setId,
      setZh: tpl.setZh,
      setEn: tpl.setEn || (tpl.setId && DD_SET_BY_ID[tpl.setId] ? DD_SET_BY_ID[tpl.setId].en : tpl.setZh),
      elem: tpl.elem,
      traitId: rolledTrait ? rolledTrait.id : null,
      traitZh: rolledTrait ? `${rolledTrait.icon} ${rolledTrait.zh}` : null,
      traitDesc: rolledTrait ? rolledTrait.desc : null,
      traitEn: rolledTrait ? `${rolledTrait.icon} ${rolledTrait.en || rolledTrait.zh}` : null,
      traitDescEn: rolledTrait ? (rolledTrait.descEn || rolledTrait.desc) : null,
      icon: '',
      stats,
      category: slotObj.category,
      subTypeZh: `${rolledTrait ? rolledTrait.zh + '·' : ''}${slotObj.zh}`,
    };
    crafted.icon = resolveChibiEquipIcon(crafted);
    DD_EQUIP_BY_ID[crafted.id] = crafted;
    return crafted;
  }


  // ===== SET INFUSION (BOSS DROPS) & ABYSSAL CORRUPTION (DOUBLE-EDGED RISK-REWARD) =====
  let _instCloneSeq = 0;
  function cloneEquipInstance(item) {
    if (!item || typeof item !== 'object') return null;
    if (item.isCrafted || item.isInstance) return item;
    let clone;
    try { clone = JSON.parse(JSON.stringify(item)); } catch (_) { return null; }
    clone.baseId = item.baseId || item.id;
    clone.isInstance = true;
    clone.id = 'inst_' + clone.baseId + '_' + Date.now().toString(36) + '_' + (++_instCloneSeq).toString(36);
    clone.icon = item.icon || resolveChibiEquipIcon(clone);
    DD_EQUIP_BY_ID[clone.id] = clone;
    return clone;
  }

  function infuseSetOnDrop(item, setId) {
    if (!item || typeof item !== 'object' || item.isCrafted || item.isClassRelic) return { error: '仅限地牢掉落装备进行套装注灵' };
    const s = (typeof setId === 'string' && Object.prototype.hasOwnProperty.call(DD_SET_BY_ID, setId)) ? DD_SET_BY_ID[setId] : null;
    if (!s || s.isClassSet) return { error: '无效的区域套装' };
    if (item.infusedSetId === s.id) return { error: '该装备已注入【' + s.zh + '】套装灵魂，无需重复注灵' };
    const target = cloneEquipInstance(item);
    if (!target) return { error: '装备实例克隆失败' };
    target.infusedSetId = s.id;
    target.infusedSetZh = s.zh;
    target.infusedSetEn = s.en || s.zh;
    return { set: s, item: target, id: s.id, zh: s.zh, en: s.en || s.zh };
  }

  function corruptEquipment(item, opts) {
    if (!item || typeof item !== 'object') return { error: '无效装备' };
    if (item.corruptionId) return { error: '该装备已完成深渊腐化，不可重复腐化' };
    opts = opts || {};
    const rng = typeof opts.rng === 'function' ? opts.rng : Math.random;
    const pool = DD_ABYSSAL_CORRUPTIONS.filter(c => c.slots.includes(item.slot));
    if (!pool.length) return { error: '该部位不支持深渊腐化（仅限帽子/武器/饰品）' };
    const customCor = (typeof opts.corruptionId === 'string' && Object.prototype.hasOwnProperty.call(DD_CORRUPTION_BY_ID, opts.corruptionId))
      ? DD_CORRUPTION_BY_ID[opts.corruptionId] : null;
    const rawR = Number(rng());
    const safeR = Number.isFinite(rawR) ? Math.max(0, Math.min(0.999999, rawR)) : 0;
    const pick = (customCor && Array.isArray(customCor.slots) && customCor.slots.includes(item.slot))
      ? customCor
      : pool[Math.floor(safeR * pool.length)];
    const target = cloneEquipInstance(item);
    if (!target) return { error: '装备实例克隆失败' };
    target.corruptionId = pick.id;
    target.corruptionZh = `${pick.icon} ${pick.zh}`;
    target.corruptionDesc = pick.desc;
    target.corruptionEn = `${pick.icon} ${pick.en || pick.zh}`;
    target.corruptionDescEn = pick.descEn || pick.desc;
    return { corruption: pick, item: target, id: pick.id, zh: pick.zh, en: pick.en || pick.zh, icon: pick.icon, desc: pick.desc, descEn: pick.descEn || pick.desc };
  }

  // ===== CHARACTER-MATCHED 10-SLOT PLACEHOLDER ASSETS (15 HEROES, ZERO GENERIC DUPLICATES) =====
  const DD_HERO_SLOT_THEMES = {
    ds_whale:         { region: 'rlyeh_abyss',         accent: '#38bdf8', styleZh: '深海潮汐武装' },
    gpt_dragon:       { region: 'mediterranean_hades', accent: '#fb923c', styleZh: '白金龙裔重甲' },
    claude_flame:     { region: 'mesoamerica_eclipse', accent: '#f59e0b', styleZh: '烈阳法典圣装' },
    gemini_cat:       { region: 'yomi_hyakki',         accent: '#818cf8', styleZh: '星辰幻影轻装' },
    grok_vamp:        { region: 'rlyeh_abyss',         accent: '#f43f5e', styleZh: '猩红血族礼装' },
    minimax_conch:    { region: 'ancient_cradle',      accent: '#2dd4bf', styleZh: '珊瑚潮声礼服' },
    kimi_moon:        { region: 'northern_frost',      accent: '#c084fc', styleZh: '银月猎手战装' },
    glm_fox:          { region: 'yomi_hyakki',         accent: '#a78bfa', styleZh: '九尾狐火法袍' },
    qwen_summon:      { region: 'ancient_cradle',      accent: '#60a5fa', styleZh: '星阵机枢法装' },
    mistral_baguette: { region: 'mediterranean_hades', accent: '#fbbf24', styleZh: '决斗剑士礼装' },
    llama_alpaca:     { region: 'celtic_mists',        accent: '#a3e635', styleZh: '咒缚绒羽秘装' },
    mimo_jester:      { region: 'mesoamerica_eclipse', accent: '#fb7185', styleZh: '绯红剧团戏服' },
  };

  function getHeroSlotPlaceholder(heroId, slotId) {
    const th = DD_HERO_SLOT_THEMES[heroId] || DD_HERO_SLOT_THEMES.gpt_dragon;
    if (slotId === 'acc_c' && DD_CLASS_RELIC_BY_HERO && DD_CLASS_RELIC_BY_HERO[heroId]) {
      return DD_CLASS_RELIC_BY_HERO[heroId].icon;
    }
    const validSlots = ['hat','weapon_l','weapon_r','clothes','pants','shoes','bracer','acc_l','acc_r','acc_c'];
    const sKey = validSlots.includes(slotId) ? slotId : 'weapon_l';
    if (DD_HERO_SLOT_THEMES[heroId] && sKey !== 'acc_c') {
      return `../assets/dd_hero_slots/${heroId}/${sKey}.webp`;
    }
    return (typeof window !== 'undefined' && window.__DD_ATLAS_URL__) ? window.__DD_ATLAS_URL__(`../assets/dd_equipment_q/${th.region}/${sKey}.webp`) : `../assets/dd_equipment_q/${th.region}/${sKey}.webp`;
  }

  function getEnhanceMilestoneBonus(slotKey, tier) {
    const sk = (slotKey && typeof slotKey === 'object') ? slotKey.slot : slotKey;
    const isNoCritSlot = (sk === 'hat' || sk === 'weapon_l' || sk === 'weapon_r');
    if (tier === 3) {
      if (sk === 'weapon_l') return { critDmg: 12, armorPen: 6 };
      if (sk === 'weapon_r') return { statusPotency: 14, acc: 4 };
      if (sk === 'hat') return { skillHaste: 8, stressResist: 6 };
      if (sk === 'clothes' || sk === 'pants') return { maxHp: 10, prot: 4 };
      if (sk === 'shoes') return { spd: 1, procRate: 6 };
      if (sk === 'bracer') return { crit: 4, procRate: 6 };
      return { stressResist: 8, reactDmgPct: 10 };
    }
    if (tier === 5) {
      return isNoCritSlot
        ? { reactDmgPct: 10, dmgPct: 5, deathblowResist: 6 }
        : { reactDmgPct: 10, crit: 4, deathblowResist: 6 };
    }
    return {};
  }

  function getEnhanceMilestoneDesc(slotKey, tier) {
    const sk = (slotKey && typeof slotKey === 'object') ? slotKey.slot : slotKey;
    const isNoCritSlot = (sk === 'hat' || sk === 'weapon_l' || sk === 'weapon_r');
    const parts = [];
    if (tier >= 3) {
      if (sk === 'weapon_l') parts.push('+3 淬火共鸣：暴伤+12%·破甲穿透+6%');
      else if (sk === 'weapon_r') parts.push('+3 淬火共鸣：异常效能+14%·命中+4');
      else if (sk === 'hat') parts.push('+3 淬火共鸣：技能急速+8%·抗压+6%');
      else if (sk === 'clothes' || sk === 'pants') parts.push('+3 淬火共鸣：生命+10·护甲+4%');
      else if (sk === 'shoes') parts.push('+3 淬火共鸣：速度+1·触发率+6%');
      else if (sk === 'bracer') parts.push('+3 淬火共鸣：暴击+4%·触发率+6%');
      else parts.push('+3 淬火共鸣：抗压+8%·元素反应+10%');
    }
    if (tier >= 5) {
      parts.push(isNoCritSlot
        ? '+5 宗师淬炼：元素反应+10%·伤害+5%·死门抗性+6%'
        : '+5 宗师淬炼：元素反应+10%·暴击+4%·死门抗性+6%');
    }
    return parts.join(' ｜ ');
  }

  const REFORGE_SECONDARY_POOL = [
    { k: 'dmgPct', min: 5, max: 12 },
    { k: 'crit', min: 3, max: 8 },
    { k: 'critDmg', min: 8, max: 22, slots: ['weapon_l', 'acc_l', 'acc_c'] },
    { k: 'armorPen', min: 5, max: 14, slots: ['weapon_l', 'bracer', 'acc_l'] },
    { k: 'statusPotency', min: 8, max: 22, slots: ['weapon_r', 'acc_r', 'acc_c'] },
    { k: 'procRate', min: 4, max: 11, slots: ['bracer', 'shoes', 'weapon_r'] },
    { k: 'skillHaste', min: 5, max: 13, slots: ['hat', 'shoes', 'acc_r'] },
    { k: 'acc', min: 4, max: 10 },
    { k: 'spd', min: 1, max: 3 },
    { k: 'dodge', min: 4, max: 10 },
    { k: 'prot', min: 4, max: 9 },
    { k: 'maxHp', min: 8, max: 18 },
    { k: 'reactDmgPct', min: 8, max: 18 },
    { k: 'stressResist', min: 6, max: 15 },
    { k: 'deathblowResist', min: 4, max: 9 },
  ];

  function reforgeCraftedEquipment(item, opts) {
    if (!item || !item.isCrafted) return null;
    opts = opts || {};
    const rng = opts.rng || Math.random;
    const lockKey = opts.lockStatKey || null;
    const bsLv = Math.max(1, Math.min(5, Number(opts.blacksmithLv || item.blacksmithLv || 1)));
    const _regOrder = _REG_ORDER;
    const _rIdx = Math.max(0, _regOrder.indexOf(item.region));
    const _rMul = 1 + _rIdx * 0.08;
    const rarityMul = (item.rarity === 'mythic' ? 1.28 : (item.rarity === 'legendary' ? 1.18 : (item.rarity === 'epic' ? 1.09 : 1.0))) * _rMul;
    const oldStats = Object.assign({}, item.stats || {});
    const keys = Object.keys(oldStats);
    const newStats = {};
    const mainKey = keys.find(k => typeof oldStats[k] === 'number' && oldStats[k] > 0 && k !== 'stressTakenPct') || keys[0];
    if (mainKey && typeof item._baseMainVal !== 'number') {
      item._baseMainVal = Number(oldStats[mainKey]) || 4;
    }
    const protectedKeys = new Set();
    keys.forEach(k => {
      const v = oldStats[k];
      if (k === 'onHitElem' || k === 'stressTakenPct' || (typeof v === 'number' && v < 0) || typeof v !== 'number') {
        newStats[k] = v;
        protectedKeys.add(k);
      }
    });
    keys.forEach((k) => {
      if (protectedKeys.has(k)) return;
      if (lockKey && k === lockKey) {
        newStats[k] = oldStats[k];
        return;
      }
      if (k === mainKey) {
        // Anchored to _baseMainVal in [0.94..1.24] range — prevents exponential inflation
        const baseVal = Number(item._baseMainVal) || Number(oldStats[k]) || 4;
        const factor = 0.94 + rng() * 0.30;
        newStats[k] = Math.abs(baseVal) < 1
          ? Number(Math.max(0.01, baseVal * factor).toFixed(3))
          : Math.max(1, Math.round(baseVal * factor));
      } else if (item.isClassRelic) {
        // Anchor Class Relic secondary stats to _baseStats so repeated reforging cannot compound infinitely
        if (!item._baseStats || typeof item._baseStats !== 'object') {
          item._baseStats = Object.assign({}, oldStats);
        }
        if (typeof item._baseStats[k] !== 'number') item._baseStats[k] = Number(oldStats[k]) || 4;
        const baseV = Number(item._baseStats[k]) || 4;
        const fac = 0.88 + rng() * 0.27;
        newStats[k] = Math.abs(baseV) < 1 ? Number(Math.max(0.01, baseV * fac).toFixed(3)) : Math.max(1, Math.round(baseV * fac));
      } else {
        // Secondary stat can shift into another complementary stat from pool
        const _noCritSlot = (item.slot === 'hat' || item.slot === 'weapon_l' || item.slot === 'weapon_r');
        const cand = REFORGE_SECONDARY_POOL.filter(p => !newStats[p.k] && p.k !== lockKey && !protectedKeys.has(p.k) && !(_noCritSlot && p.k === 'crit') && (!p.slots || p.slots.includes(item.slot)));
        const pick = cand.length ? cand[Math.floor(rng() * cand.length)] : REFORGE_SECONDARY_POOL[0];
        const raw = pick.min + Math.floor(rng() * (pick.max - pick.min + 1));
        newStats[pick.k] = Math.max(1, Math.round(raw * rarityMul * (1 + (bsLv - 1) * 0.05)));
      }
    });
    // Guarantee at least 3 affixes on epic+ or blacksmith Lv.3+
    if (Object.keys(newStats).length < 3 && (bsLv >= 3 || item.rarity === 'epic' || item.rarity === 'legendary' || item.rarity === 'mythic')) {
      const _noCritSlot2 = (item.slot === 'hat' || item.slot === 'weapon_l' || item.slot === 'weapon_r');
      const cand = REFORGE_SECONDARY_POOL.filter(p => !newStats[p.k] && !(_noCritSlot2 && p.k === 'crit') && (!p.slots || p.slots.includes(item.slot)));
      if (cand.length) {
        const pick = cand[Math.floor(rng() * cand.length)];
        const raw = pick.min + Math.floor(rng() * (pick.max - pick.min + 1));
        newStats[pick.k] = Math.max(1, Math.round(raw * rarityMul));
      }
    }
    item.stats = newStats;
    item.reforgeCount = (item.reforgeCount || 0) + 1;
    return { oldStats, newStats };
  }

  function enchantCraftedEquipment() {
    return { error: '装备铭刻系统已移除' };
  }


  // ===== DARKEST DUNGEON + COMMUNITY MOD STYLE: 15 CLASS-EXCLUSIVE 2-PC RELIC SETS =====
  // Every piece enforces heroRestrict, carries risk-reward trade-offs (e.g. +stressTakenPct / -spd / -dodge),
  // uses unique artwork (../assets/dd_class_relics/relic_<heroId>.webp), and unlocks a signature 2-pc class synergy.
  const DD_CLASS_RELIC_SETS = [
    {
      heroId: 'ds_whale', heroZh: '深海巨鲸', setId: 'set_cls_ds_whale', zh: '深渊潮汐圣契', elem: 'freeze',
      icon: '../assets/dd_atlases/atlas_class_relics.webp#dd_tile=4x4:2,0', sigSlot: 'weapon_l',
      amuletName: '巨鲸·深渊鲸骨罗盘', sigName: '巨鲸·镇海玄铁鲸锚',
      amuletStats: { maxHp: 22, prot: 12, res_move: 25, spd: -2 },
      sigStats: { dmgPct: 16, prot: 10, onHitElem: 'freeze', dodge: -6 },
      b2: { maxHp: 18, prot: 14, stressResist: 20, riposteBonus: 25 },
      classFx: 'cls_whale_bastion',
      tradeoffZh: '代价：速度-2 / 闪避-6（换取极高护甲与反击韧性）',
      desc: '【深海巨鲸专属2件】生命+18/护甲+14%/抗压+20%/反击+25%，护卫队友时全队减伤'
    },
    {
      heroId: 'gpt_dragon', heroZh: '炽焰巨龙', setId: 'set_cls_gpt_dragon', zh: '暴君龙心王契', elem: 'burn',
      icon: '../assets/dd_atlases/atlas_class_relics.webp#dd_tile=4x4:1,1', sigSlot: 'weapon_l',
      amuletName: '暴君·炽核龙心吊坠', sigName: '暴君·熔岩龙息战刃',
      amuletStats: { dmgPct: 20, crit: 10, stressTakenPct: 14 },
      sigStats: { dmgPct: 22, reactDmgPct: 18, onHitElem: 'burn', dodge: -8 },
      b2: { dmgPct: 26, crit: 12, armorPierce: 0.35 },
      classFx: 'cls_dragon_tyrant',
      tradeoffZh: '代价：受压+14% / 闪避-8（换取破甲与极致火伤）',
      desc: '【炽焰巨龙专属2件】伤害+26%/暴击+12%/穿甲+35%，龙息处决势不可挡'
    },
    {
      heroId: 'claude_flame', heroZh: '向日葵圣焰', setId: 'set_cls_claude_flame', zh: '辉阳诗篇圣契', elem: 'burn',
      icon: '../assets/dd_atlases/atlas_class_relics.webp#dd_tile=4x4:1,0', sigSlot: 'weapon_r',
      amuletName: '辉阳·金葵圣礼日轮', sigName: '辉阳·炽日诗篇圣典',
      amuletStats: { healPct: 22, stressResist: 18, virtueBonus: 12, maxHp: -6 },
      sigStats: { reactDmgPct: 22, dmgPct: 12, onHitElem: 'burn', prot: -5 },
      b2: { healPct: 24, reactDmgPct: 28, stressResist: 20 },
      classFx: 'cls_claude_radiance',
      tradeoffZh: '代价：生命-6 / 护甲-5%（换取圣光治疗+24%与美德率加成）',
      desc: '【向日葵圣焰专属2件】治疗+24%/元素反应+28%/抗压+20%，高光照下圣焰耀世'
    },
    {
      heroId: 'gemini_cat', heroZh: '双子星猫', setId: 'set_cls_gemini_cat', zh: '双子星棱镜契', elem: 'shock',
      icon: '../assets/dd_atlases/atlas_class_relics.webp#dd_tile=4x4:3,0', sigSlot: 'acc_l',
      amuletName: '双子·折射星棱镜匣', sigName: '双子·相位星环指戒',
      amuletStats: { spd: 4, crit: 12, maxHp: -8 },
      sigStats: { reactDmgPct: 24, dodge: 10, onHitElem: 'shock', stressTakenPct: 12 },
      b2: { spd: 4, crit: 14, reactDmgPct: 30 },
      classFx: 'cls_gemini_prism',
      tradeoffZh: '代价：生命-8 / 受压+12%（换取极速双子回响与高暴击）',
      desc: '【双子星猫专属2件】速度+4/暴击+14%/元素反应+30%，镜像连击频发'
    },
    {
      heroId: 'grok_vamp', heroZh: '腥红领主', setId: 'set_cls_grok_vamp', zh: '腥红血月宫廷契', elem: 'bleed',
      icon: '../assets/dd_atlases/atlas_class_relics.webp#dd_tile=4x4:2,1', sigSlot: 'weapon_l',
      amuletName: '腥红·血月伯爵圣杯', sigName: '腥红·嗜血蝠翼长剑',
      amuletStats: { lifesteal: 0.14, dmgPct: 16, stressTakenPct: 16 },
      sigStats: { dmgPct: 26, acc: 8, onHitElem: 'bleed', res_burn: -20 },
      b2: { lifesteal: 0.18, dmgPct: 22, crit: 12 },
      classFx: 'cls_vamp_crimson',
      tradeoffZh: '代价：受压+16% / 火抗-20%（猩红庭院式嗜血高风险爆发）',
      desc: '【腥红领主专属2件】吸血+18%/伤害+22%/暴击+12%，以血养战永不停歇'
    },
{
      heroId: 'sd_seed', heroZh: '世界树之种', setId: 'set_cls_sd_seed', zh: '世界树孢子圣契', elem: 'poison',
      icon: '../assets/dd_atlases/atlas_class_relics.webp#dd_tile=4x4:2,3', sigSlot: 'weapon_r',
      amuletName: '世界树·翡翠母株圣核', sigName: '世界树·腐殖荆棘法杖',
      amuletStats: { reactDmgPct: 26, res_blight: 30, spd: -2 },
      sigStats: { maxHp: 14, healPct: 16, onHitElem: 'poison', dodge: -6 },
      b2: { reactDmgPct: 38, healPct: 20, maxHp: 14 },
      classFx: 'cls_seed_bloom',
      tradeoffZh: '代价：速度-2 / 闪避-6（换取恐怖的元素反应与剧毒滋养）',
      desc: '【世界树之种专属2件】元素反应+38%/治疗+20%/生命+14，催化全队元素引爆'
    },
    {
      heroId: 'minimax_conch', heroZh: '珊瑚海螺歌姬', setId: 'set_cls_minimax_conch', zh: '潮音咏叹圣契', elem: 'freeze',
      icon: '../assets/dd_atlases/atlas_class_relics.webp#dd_tile=4x4:3,2', sigSlot: 'acc_r',
      amuletName: '潮音·珍珠珊瑚法螺', sigName: '潮音·深海回响耳坠',
      amuletStats: { healPct: 25, stressResist: 22, dmgPct: -10 },
      sigStats: { spd: 3, dodge: 12, virtueBonus: 14, prot: -5 },
      b2: { healPct: 28, stressResist: 24, spd: 3 },
      classFx: 'cls_conch_aria',
      tradeoffZh: '代价：直伤-10% / 护甲-5%（换取顶级全队治愈与减压颂歌）',
      desc: '【珊瑚海螺歌姬专属2件】治疗+28%/抗压+24%/速度+3，团队不倒的咏叹核心'
    },
    {
      heroId: 'kimi_moon', heroZh: '银月剑影', setId: 'set_cls_kimi_moon', zh: '长夜银月剑契', elem: 'sunder',
      icon: '../assets/dd_atlases/atlas_class_relics.webp#dd_tile=4x4:3,1', sigSlot: 'weapon_l',
      amuletName: '银月·星河残月怀表', sigName: '银月·冷月孤光太刀',
      amuletStats: { crit: 14, acc: 12, maxHp: -8 },
      sigStats: { dmgPct: 20, spd: 3, onHitElem: 'sunder', stressTakenPct: 12 },
      b2: { crit: 18, armorPierce: 0.35, spd: 4 },
      classFx: 'cls_kimi_crescent',
      tradeoffZh: '代价：生命-8 / 受压+12%（换取无视护甲的极致月弧必杀）',
      desc: '【银月剑影专属2件】暴击+18%/穿甲+35%/速度+4，一闪斩断重甲强敌'
    },
    {
      heroId: 'glm_fox', heroZh: '狐火提灯书生', setId: 'set_cls_glm_fox', zh: '幽冥狐火暗契', elem: 'curse',
      icon: '../assets/dd_atlases/atlas_class_relics.webp#dd_tile=4x4:0,1', sigSlot: 'weapon_r',
      amuletName: '狐火·青冥九尾骨灯', sigName: '狐火·暗夜诡卷折扇',
      amuletStats: { lowLightDmg: 30, dodge: 14, stressTakenPct: 15 },
      sigStats: { acc: 10, reactDmgPct: 28, onHitElem: 'curse', maxHp: -6 },
      b2: { lowLightDmg: 42, dodge: 16, reactDmgPct: 26 },
      classFx: 'cls_fox_darkness',
      tradeoffZh: '代价：受压+15% / 生命-6（极暗火把下的极致高危收割者）',
      desc: '【狐火提灯书生专属2件】低亮伤+42%/闪避+16/元素反应+26%，熄灯作战主宰全场'
    },
    {
      heroId: 'qwen_summon', heroZh: '星穹机蜂师', setId: 'set_cls_qwen_summon', zh: '星穹矩阵蜂契', elem: 'shock',
      icon: '../assets/dd_atlases/atlas_class_relics.webp#dd_tile=4x4:1,3', sigSlot: 'weapon_r',
      amuletName: '星穹·黄金蜂巢中枢', sigName: '星穹·量子脉冲指挥杖',
      amuletStats: { acc: 14, reactDmgPct: 24, prot: -6 },
      sigStats: { dmgPct: 16, spd: 3, onHitElem: 'shock', stressTakenPct: 10 },
      b2: { dmgPct: 20, reactDmgPct: 32, acc: 12 },
      classFx: 'cls_qwen_swarm',
      tradeoffZh: '代价：护甲-6% / 受压+10%（换取毁灭级蜂群齐射与感电连锁）',
      desc: '【星穹机蜂师专属2件】伤害+20%/元素反应+32%/命中+12，蜂群覆盖全域战场'
    },
{
      heroId: 'wenxin_antique', heroZh: '青花古瓷行者', setId: 'set_cls_wenxin_antique', zh: '镇窑青花玉契', elem: 'void',
      icon: '../assets/dd_atlases/atlas_class_relics.webp#dd_tile=4x4:3,3', sigSlot: 'acc_l',
      amuletName: '镇窑·冰裂青花玉玺', sigName: '镇窑·御赐碎瓷金戒',
      amuletStats: { goldBonus: 35, deathblowResist: 15, prot: -6 },
      sigStats: { dmgPct: 24, acc: 8, onHitElem: 'void', maxHp: -8 },
      b2: { goldBonus: 45, deathblowResist: 15, dmgPct: 24 },
      classFx: 'cls_wenxin_porcelain',
      tradeoffZh: '代价：生命-8 / 护甲-6%（脆弱瓷躯换取暴利劫掠与玉碎爆发）',
      desc: '【青花古瓷行者专属2件】金币+45%/死门抗性+15%/伤害+24%，绝境玉碎反杀'
    },
    {
      heroId: 'mistral_baguette', heroZh: '法棍剑圣', setId: 'set_cls_mistral_baguette', zh: '烤炉骑士剑契', elem: 'sunder',
      icon: '../assets/dd_atlases/atlas_class_relics.webp#dd_tile=4x4:0,3', sigSlot: 'weapon_l',
      amuletName: '剑圣·金麦骑士纹章', sigName: '剑圣·圣窑硬化长法棍',
      amuletStats: { riposteBonus: 28, dodge: 12, stressTakenPct: 10 },
      sigStats: { dmgPct: 18, acc: 10, onHitElem: 'sunder', res_bleed: -15 },
      b2: { riposteBonus: 35, crit: 14, spd: 3 },
      classFx: 'cls_mistral_duelist',
      tradeoffZh: '代价：受压+10% / 血抗-15%（换取决斗者级高频反击与破甲）',
      desc: '【法棍剑圣专属2件】反击伤害+35%/暴击+14%/速度+3，攻守一体的决斗大师'
    },
    {
      heroId: 'llama_alpaca', heroZh: '卢恩羊驼乐师', setId: 'set_cls_llama_alpaca', zh: '卢恩牧歌星契', elem: 'shock',
      icon: '../assets/dd_atlases/atlas_class_relics.webp#dd_tile=4x4:0,2', sigSlot: 'acc_r',
      amuletName: '牧歌·银绒卢恩星铃', sigName: '牧歌·草原诗弦手环',
      amuletStats: { spd: 4, stressResist: 20, virtueBonus: 14, dmgPct: -8 },
      sigStats: { dodge: 12, healPct: 16, onHitElem: 'shock', prot: -5 },
      b2: { spd: 5, stressResist: 22, healPct: 20 },
      classFx: 'cls_llama_chord',
      tradeoffZh: '代价：直伤-8% / 护甲-5%（换取全队先手提速与美德共鸣）',
      desc: '【卢恩羊驼乐师专属2件】速度+5/抗压+22%/治疗+20%，以卢恩乐章掌控节奏'
    },
{
      heroId: 'longcat_hunter', heroZh: '苍月孤狼猎手', setId: 'set_cls_longcat_hunter', zh: '苍月猎魂狼契', elem: 'bleed',
      icon: '../assets/dd_atlases/atlas_class_relics.webp#dd_tile=4x4:1,2', sigSlot: 'weapon_l',
      amuletName: '猎魂·苍月银狼獠牙', sigName: '猎魂·绝影长爪猎刃',
      amuletStats: { bonusVsMarked: 40, crit: 12, maxHp: -8 },
      sigStats: { dmgPct: 20, acc: 12, onHitElem: 'bleed', prot: -6 },
      b2: { bonusVsMarked: 55, crit: 16, dmgPct: 18 },
      classFx: 'cls_longcat_hunt',
      tradeoffZh: '代价：生命-8 / 护甲-6%（换取对标记目标的毁灭级狙杀）',
      desc: '【苍月孤狼猎手专属2件】标记增伤+55%/暴击+16%/伤害+18%，锁定即终结'
    },
    {
      heroId: 'mimo_jester', heroZh: '天鹅绒丑角', setId: 'set_cls_mimo_jester', zh: '终幕假面狂契', elem: 'curse',
      icon: '../assets/dd_atlases/atlas_class_relics.webp#dd_tile=4x4:2,2', sigSlot: 'acc_l',
      amuletName: '终幕·泣笑天鹅绒假面', sigName: '终幕·谢幕铃铛魔戒',
      amuletStats: { crit: 14, dodge: 14, stressTakenPct: 16 },
      sigStats: { spd: 4, dmgPct: 18, onHitElem: 'curse', maxHp: -10 },
      b2: { crit: 20, spd: 5, dmgPct: 26 },
      classFx: 'cls_mimo_finale',
      tradeoffZh: '代价：生命-10 / 受压+16%（极脆身板换取终幕一击必杀）',
      desc: '【天鹅绒丑角专属2件】暴击+20%/速度+5/伤害+26%，积攒安可一击谢幕'
    }
  ];

  // C9-EQ: Compress 15 class relics into 130-155 band (<= 1.20x horizontal spread, lifting support relics)
  DD_CLASS_RELIC_SETS.forEach(cs => {
    const sc = scoreEquipStats(cs.amuletStats) + scoreEquipStats(cs.sigStats) + scoreEquipStats(cs.b2);
    if (sc > 0 && (sc < 132 || sc > 153)) {
      const tgt = Math.max(134, Math.min(151, sc));
      const f = tgt / sc;
      _scalePositiveStats(cs.amuletStats, f);
      _scalePositiveStats(cs.sigStats, f);
      _scalePositiveStats(cs.b2, f);
    }
  });
  const DD_CLASS_RELIC_BY_HERO = Object.create(null);
  DD_CLASS_RELIC_SETS.forEach(cs => {
    DD_CLASS_RELIC_BY_HERO[cs.heroId] = cs;
    DD_SET_BY_ID[cs.setId] = {
      id: cs.setId,
      zh: cs.zh,
      elem: cs.elem,
      b2: cs.b2,
      b4: null,
      b6: null,
      isClassSet: true,
      heroId: cs.heroId,
      classFx: cs.classFx,
      desc: cs.desc,
    };
  });

  function craftClassRelicEquipment(opts) {
    opts = opts || {};
    const heroId = opts.heroId;
    const cs = DD_CLASS_RELIC_BY_HERO[heroId];
    if (!cs) return null;
    const bsLv = Math.max(1, Math.min(5, Number(opts.blacksmithLv || 2)));
    const rng = opts.rng || Math.random;
    const wantSlot = opts.slotId === cs.sigSlot ? cs.sigSlot : (opts.slotId === 'acc_c' ? 'acc_c' : (rng() < 0.5 ? 'acc_c' : cs.sigSlot));
    const isAmulet = wantSlot === 'acc_c';
    const slotObj = DD_SLOT_BY_ID[wantSlot] || DD_SLOT_BY_ID['acc_c'];
    const baseStats = isAmulet ? cs.amuletStats : cs.sigStats;
    const stats = {};
    const scale = 1 + Math.max(0, bsLv - 2) * 0.08;
    Object.entries(baseStats).forEach(([k, v]) => {
      if (typeof v === 'number') {
        if (k === 'lifesteal') stats[k] = Number((v * scale).toFixed(2));
        else if (v < 0 || k === 'stressTakenPct') stats[k] = v; // keep trade-off penalty intact
        else stats[k] = Math.max(1, Math.round(v * scale));
      } else {
        stats[k] = v;
      }
    });
    const uid = `clsrelic_${heroId}_${wantSlot}_${Date.now().toString(36)}_${Math.floor(rng() * 9999)}`;
    const crafted = {
      id: uid,
      name: isAmulet ? cs.amuletName : cs.sigName,
      region: 'class_relic',
      regionZh: `${cs.heroZh}·职业圣物`,
      slot: wantSlot,
      slotZh: slotObj.zh,
      dropSource: 'class_relic',
      isCrafted: true,
      isClassRelic: true,
      heroRestrict: heroId,
      heroRestrictZh: cs.heroZh,
      tradeoffZh: cs.tradeoffZh,
      enhanceLv: 0,
      blacksmithLv: bsLv,
      rarity: 'mythic',
      rarityZh: '先祖圣物',
      setId: cs.setId,
      setZh: cs.zh,
      elem: cs.elem,
      traitId: HERO_RELIC_TRAIT[heroId] || 'crit_siphon',
      traitZh: DD_TRAIT_BY_ID[HERO_RELIC_TRAIT[heroId] || 'crit_siphon'].icon + ' ' + DD_TRAIT_BY_ID[HERO_RELIC_TRAIT[heroId] || 'crit_siphon'].zh,
      traitDesc: DD_TRAIT_BY_ID[HERO_RELIC_TRAIT[heroId] || 'crit_siphon'].desc,
      traitEn: DD_TRAIT_BY_ID[HERO_RELIC_TRAIT[heroId] || 'crit_siphon'].icon + ' ' + (DD_TRAIT_BY_ID[HERO_RELIC_TRAIT[heroId] || 'crit_siphon'].en || DD_TRAIT_BY_ID[HERO_RELIC_TRAIT[heroId] || 'crit_siphon'].zh),
      traitDescEn: DD_TRAIT_BY_ID[HERO_RELIC_TRAIT[heroId] || 'crit_siphon'].descEn || DD_TRAIT_BY_ID[HERO_RELIC_TRAIT[heroId] || 'crit_siphon'].desc,
      icon: '',
      stats,
      category: slotObj.category,
      subTypeZh: `${cs.heroZh}专属·${slotObj.zh}`,
    };
    crafted.icon = resolveChibiEquipIcon(crafted);
    DD_EQUIP_BY_ID[crafted.id] = crafted;
    return crafted;
  }

  // Unify ALL 350 dungeon-drop equipment icons to match the Q-chibi cel-shaded style
  if (typeof DD_EQUIPMENT !== 'undefined' && Array.isArray(DD_EQUIPMENT)) {
    const regElemMap = { northern_frost: 'freeze', celtic_mists: 'poison', mediterranean_hades: 'curse', ancient_cradle: 'burn', yomi_hyakki: 'bleed', mesoamerica_eclipse: 'shock', rlyeh_abyss: 'void' };
    DD_EQUIPMENT.forEach(it => {
      if (!it) return;
      if (!it.elem) it.elem = regElemMap[it.region] || 'void';
      const _q = resolveChibiEquipIcon(it);
      if (_q) it.icon = _q;
    });
  }

  function getEquipDurabilityRatio(it) {
    if (!it || typeof it.durability !== 'number' || !Number.isFinite(it.durability)) return 1;
    const maxD = (typeof it.maxDurability === 'number' && Number.isFinite(it.maxDurability) && it.maxDurability > 0) ? it.maxDurability : 100;
    return Math.max(0, Math.min(1, it.durability / maxD));
  }
  function isLowDurability(it) {
    return Boolean(it && typeof it.durability === 'number' && getEquipDurabilityRatio(it) < 0.10);
  }
  function renderLowDurabilityBadge(it) {
    if (!isLowDurability(it)) return '';
    const pct = Math.max(0, Math.floor(getEquipDurabilityRatio(it) * 100));
    const isEn = (typeof globalThis !== 'undefined' && ((globalThis.G && globalThis.G.lang === 'en') || globalThis.DD_LANG === 'en')) || (typeof document !== 'undefined' && document.documentElement && document.documentElement.lang === 'en');
    const tip = isEn ? `Low Durability (<10%, currently ${pct}% — repair at Blacksmith)` : `耐久不足10%（当前 ${pct}%，请修理）`;
    return `<span class="eq-dur-warn" data-low-dur="1" title="${tip}">⚠️</span>`;
  }
  function repairEquipment(it) {
    if (!it || typeof it !== 'object') return null;
    const maxD = (typeof it.maxDurability === 'number' && Number.isFinite(it.maxDurability) && it.maxDurability > 0) ? Math.round(it.maxDurability) : 100;
    it.maxDurability = maxD;
    it.durability = maxD;
    return it;
  }
  function renderChunkedVaultGrid(gridEl, sig, items, renderCard, emptyHtml, onWear, onSalvage, chunkSize) {
    if (!gridEl) return;
    const step = chunkSize || 36;
    gridEl._vaultOnWear = onWear;
    gridEl._vaultOnSalvage = onSalvage;
    if (!gridEl._vaultDelegated) {
      gridEl._vaultDelegated = true;
      gridEl.addEventListener('click', (e) => {
        const wearBtn = e.target && e.target.closest ? e.target.closest('[data-wear]') : null;
        if (wearBtn && gridEl._vaultOnWear) return gridEl._vaultOnWear(wearBtn.dataset.wear);
        const salBtn = e.target && e.target.closest ? e.target.closest('[data-salvage]') : null;
        if (salBtn && gridEl._vaultOnSalvage) return gridEl._vaultOnSalvage(Number(salBtn.dataset.salvage));
      });
      let rafId = 0;
      const appendMore = () => {
        rafId = 0;
        const st = gridEl._vaultChunkState;
        if (!st || st.rendered >= st.items.length) return;
        if (gridEl.scrollTop + gridEl.clientHeight >= gridEl.scrollHeight - 280) {
          const nextEnd = Math.min(st.rendered + st.step, st.items.length);
          const html = st.items.slice(st.rendered, nextEnd).map(st.renderCard).join('');
          if (html) gridEl.insertAdjacentHTML('beforeend', html);
          st.rendered = nextEnd;
        }
      };
      gridEl.addEventListener('scroll', () => {
        if (!rafId) rafId = (typeof requestAnimationFrame === 'function') ? requestAnimationFrame(appendMore) : setTimeout(appendMore, 16);
      }, { passive: true });
    }
    if (gridEl.dataset.vaultSig === sig && gridEl._vaultChunkState) return;
    gridEl.dataset.vaultSig = sig;
    gridEl.scrollTop = 0;
    if (!items.length) {
      gridEl._vaultChunkState = { items: [], rendered: 0, step, renderCard };
      gridEl.innerHTML = emptyHtml;
      return;
    }
    const initEnd = Math.min(step, items.length);
    gridEl.innerHTML = items.slice(0, initEnd).map(renderCard).join('');
    gridEl._vaultChunkState = { items, rendered: initEnd, step, renderCard };
  }

  function formatItemRollQualityBadge(item, opts) {
    if (!item || typeof item !== 'object') return null;
    const isEn = (opts && typeof opts.forceEn === 'boolean') ? opts.forceEn : (typeof globalThis !== 'undefined' && ((globalThis.G && globalThis.G.lang === 'en') || (globalThis.DDI18n && typeof globalThis.DDI18n.getLang === 'function' && globalThis.DDI18n.getLang() === 'en')));
    const rawPct = Number(item.rollPct != null ? item.rollPct : (item.rollQuality != null ? item.rollQuality : computeEquipRollQuality(item)));
    const pct = Number.isFinite(rawPct) ? Math.max(0, Math.min(100, Math.round(rawPct))) : 50;
    let grade = 'B', color = '#94a3b8', labelZh = 'B 待重铸', labelEn = 'B Reforge';
    if (pct >= 95) { grade = 'SSS'; color = '#f59e0b'; labelZh = 'SSS 极品'; labelEn = 'SSS God-Roll'; }
    else if (pct >= 85) { grade = 'SS'; color = '#c084fc'; labelZh = 'SS 珍品'; labelEn = 'SS High-Roll'; }
    else if (pct >= 70) { grade = 'S'; color = '#38bdf8'; labelZh = 'S 优良'; labelEn = 'S Great'; }
    else if (pct >= 50) { grade = 'A'; color = '#4ade80'; labelZh = 'A 合格'; labelEn = 'A Solid'; }
    return {
      grade,
      rollPct: pct,
      color,
      labelZh: `${labelZh} (${pct}%)`,
      labelEn: `${labelEn} (${pct}%)`,
      text: isEn ? `${labelEn} (${pct}%)` : `${labelZh} (${pct}%)`
    };
  }

  function summarizeEquipPowerProfile(hero, opts) {
    if (!hero || typeof hero !== 'object') return null;
    const isEn = (opts && typeof opts.forceEn === 'boolean') ? opts.forceEn : (typeof globalThis !== 'undefined' && ((globalThis.G && globalThis.G.lang === 'en') || (globalThis.DDI18n && typeof globalThis.DDI18n.getLang === 'function' && globalThis.DDI18n.getLang() === 'en')));
    const eq = hero.equip || hero.equipment || {};
    const slotIds = Object.keys(eq).length ? Object.keys(eq) : ['weapon', 'armor', 'trinket1', 'trinket2'];
    let equippedCount = 0, rollSum = 0, implicitCount = 0, totalScore = 0;
    const setCounts = Object.create(null);
    let weakestSlot = null;
    let weakestScore = Infinity;

    for (let i = 0; i < slotIds.length; i++) {
      const sl = slotIds[i];
      if (!Object.prototype.hasOwnProperty.call(eq, sl)) continue;
      const it = eq[sl];
      if (!it || typeof it !== 'object') {
        if (weakestSlot === null || 0 < weakestScore) { weakestSlot = sl; weakestScore = 0; }
        continue;
      }
      equippedCount++;
      const badge = formatItemRollQualityBadge(it, { forceEn: isEn });
      rollSum += badge ? badge.rollPct : 50;
      const sc = scoreEquipStats(it.stats || it);
      totalScore += sc;
      if (sc < weakestScore) { weakestScore = sc; weakestSlot = sl; }
      if (it.bossImplicit) implicitCount++;
      if (typeof it.setId === 'string' && it.setId && Object.prototype.hasOwnProperty.call(DD_SET_BY_ID, it.setId)) {
        setCounts[it.setId] = (setCounts[it.setId] || 0) + 1;
      }
    }
    const avgRollPct = equippedCount > 0 ? Math.round(rollSum / equippedCount) : 0;
    const activeSets = Object.keys(setCounts).filter(k => setCounts[k] >= 2).map(k => ({ setId: k, count: setCounts[k], name: DD_SET_BY_ID[k].zh || k }));
    const summaryZh = `⚔️ 装等评分 ${Math.round(totalScore)} · 均质 ${avgRollPct}% · 套装 ${activeSets.length} · 基底 ${implicitCount}` + (weakestSlot ? ` · 短板槽：${weakestSlot}` : '');
    const summaryEn = `⚔️ Gear Score ${Math.round(totalScore)} · Avg Roll ${avgRollPct}% · Sets ${activeSets.length} · Implicits ${implicitCount}` + (weakestSlot ? ` · Weakest: ${weakestSlot}` : '');
    return {
      equippedCount,
      totalScore: Math.round(totalScore),
      avgRollPct,
      implicitCount,
      activeSets,
      weakestSlot,
      summaryZh,
      summaryEn,
      summaryText: isEn ? summaryEn : summaryZh
    };
  }

  function computeVaultSalvagePlan(vaultItems, equippedIds, opts) {
    const isEn = (opts && typeof opts.forceEn === 'boolean') ? opts.forceEn : (typeof globalThis !== 'undefined' && ((globalThis.G && globalThis.G.lang === 'en') || (globalThis.DDI18n && typeof globalThis.DDI18n.getLang === 'function' && globalThis.DDI18n.getLang() === 'en')));
    const keepRollMin = Math.max(50, Math.min(95, Number((opts && opts.keepRollMin) || 75)));
    const eqSet = Object.create(null);
    if (Array.isArray(equippedIds)) {
      for (let i = 0; i < equippedIds.length; i++) {
        if (equippedIds[i]) eqSet[String(equippedIds[i])] = true;
      }
    }
    const items = Array.isArray(vaultItems) ? vaultItems : [];
    const salvage = [];
    const keep = [];
    let estGold = 0;
    let estOre = 0;
    const GOLD_BY_RARITY = { common: 45, uncommon: 75, rare: 120, epic: 190, legendary: 320, mythic: 500 };
    const ORE_BY_RARITY = { common: 2, uncommon: 3, rare: 5, epic: 8, legendary: 14, mythic: 22 };

    for (let i = 0; i < items.length; i++) {
      const raw = items[i];
      const it = (typeof raw === 'string') ? (Object.prototype.hasOwnProperty.call(DD_EQUIP_BY_ID, raw) ? DD_EQUIP_BY_ID[raw] : null) : raw;
      if (!it || typeof it !== 'object') continue;
      const id = String(it.uid || it.id || ('item_' + i));
      const rarity = String(it.rarity || 'common').toLowerCase();
      const rollPct = Number.isFinite(Number(it.rollQualityPct)) ? Number(it.rollQualityPct) : 50;

      let protectReason = null;
      if (eqSet[id] || (it.id && eqSet[String(it.id)])) protectReason = 'equipped';
      else if (rarity === 'mythic' || rarity === 'legendary') protectReason = 'high_rarity';
      else if (it.bossImplicit || it.implicitId) protectReason = 'boss_implicit';
      else if (typeof it.setId === 'string' && it.setId) protectReason = 'set_piece';
      else if (rollPct >= keepRollMin) protectReason = 'high_roll';

      if (protectReason) {
        keep.push({ id, name: String(it.zh || it.name || id), rarity, rollPct, reason: protectReason });
      } else {
        const g = Object.prototype.hasOwnProperty.call(GOLD_BY_RARITY, rarity) ? GOLD_BY_RARITY[rarity] : 45;
        const o = Object.prototype.hasOwnProperty.call(ORE_BY_RARITY, rarity) ? ORE_BY_RARITY[rarity] : 2;
        estGold += g;
        estOre += o;
        salvage.push({ id, name: String(it.zh || it.name || id), rarity, rollPct, estGold: g, estOre: o });
      }
    }

    const summaryZh = salvage.length
      ? `♻️ 仓库拆解建议：可安全拆解 ${salvage.length} 件冗余装备（预计回收 ${estGold}G + ${estOre} 锻造矿），已保护 ${keep.length} 件高潜/套装/已穿戴装备`
      : `♻️ 仓库拆解建议：当前 ${keep.length} 件库存均为高价值或已穿戴装备，无需拆解`;
    const summaryEn = salvage.length
      ? `♻️ Vault Salvage: ${salvage.length} safe spare(s) (~${estGold}G + ${estOre} Ore); ${keep.length} protected`
      : `♻️ Vault Salvage: All ${keep.length} item(s) are protected high-value or equipped gear`;

    return {
      salvageCount: salvage.length,
      keepCount: keep.length,
      estGold,
      estOre,
      salvage,
      keep,
      summaryZh,
      summaryEn,
      summaryText: isEn ? summaryEn : summaryZh
    };
  }

  function auditEquipmentCatalogIntegrity() {
    const issues = [];
    const seenEq = Object.create(null);
    for (let i = 0; i < DD_EQUIPMENT.length; i++) {
      const it = DD_EQUIPMENT[i];
      if (!it || typeof it.id !== 'string' || !it.id) { issues.push('missing_eq_id:' + i); continue; }
      if (seenEq[it.id]) issues.push('dup_eq_id:' + it.id);
      seenEq[it.id] = true;
      if (it.setId && !Object.prototype.hasOwnProperty.call(DD_SET_BY_ID, it.setId)) {
        issues.push('unknown_set:' + it.id + ':' + it.setId);
      }
      if (it.stats && typeof it.stats === 'object') {
        const ks = Object.keys(it.stats);
        for (let k = 0; k < ks.length; k++) {
          if (!Number.isFinite(Number(it.stats[ks[k]]))) {
            issues.push('nonfinite_stat:' + it.id + ':' + ks[k]);
          }
        }
      }
    }
    const seenImp = Object.create(null);
    const impList = Array.isArray(DD_BOSS_IMPLICITS) ? DD_BOSS_IMPLICITS : (DD_IMPLICIT_BY_ID ? Object.keys(DD_IMPLICIT_BY_ID).map(k => DD_IMPLICIT_BY_ID[k]) : []);
    for (let i = 0; i < impList.length; i++) {
      const imp = impList[i];
      if (!imp || typeof imp.id !== 'string' || !imp.id) { issues.push('missing_imp_id:' + i); continue; }
      if (seenImp[imp.id]) issues.push('dup_imp_id:' + imp.id);
      seenImp[imp.id] = true;
    }
    return {
      ok: issues.length === 0,
      equipmentCount: DD_EQUIPMENT.length,
      setCount: DD_SETS.length,
      bossImplicitCount: impList.length,
      issues
    };
  }

  function computeTargetFarmAdvisor(hero, opts) {
    const isEn = (opts && typeof opts.forceEn === 'boolean') ? opts.forceEn : (typeof globalThis !== 'undefined' && ((globalThis.G && globalThis.G.lang === 'en') || (globalThis.DDI18n && typeof globalThis.DDI18n.getLang === 'function' && globalThis.DDI18n.getLang() === 'en')));
    const h = (hero && typeof hero === 'object') ? hero : {};
    const heroId = String(h.id || h.heroId || '').trim();
    const roleHint = String((opts && opts.role) || h.role || h.archetype || '').toLowerCase();
    const regionFilter = (opts && typeof opts.regionId === 'string') ? opts.regionId : null;

    const impList = Array.isArray(DD_BOSS_IMPLICITS)
      ? DD_BOSS_IMPLICITS
      : (DD_IMPLICIT_BY_ID ? Object.keys(DD_IMPLICIT_BY_ID).map(k => DD_IMPLICIT_BY_ID[k]) : []);

    const byRegion = Object.create(null);
    for (let i = 0; i < impList.length; i++) {
      const imp = impList[i];
      if (!imp || !imp.region) continue;
      if (!byRegion[imp.region]) byRegion[imp.region] = { regionId: imp.region, implicits: [], sets: [], score: 0 };
      byRegion[imp.region].implicits.push(imp);
    }
    for (let i = 0; i < DD_SETS.length; i++) {
      const s = DD_SETS[i];
      if (!s || !s.region) continue;
      if (!byRegion[s.region]) byRegion[s.region] = { regionId: s.region, implicits: [], sets: [], score: 0 };
      byRegion[s.region].sets.push(s);
    }

    const candidates = Object.keys(byRegion)
      .filter(rid => !regionFilter || rid === regionFilter)
      .map(rid => {
        const entry = byRegion[rid];
        let sc = entry.implicits.length * 10 + entry.sets.length * 8;
        const textBlob = (entry.implicits.map(x => (x.zh || x.name || '') + ' ' + (x.desc || '')).join(' ') + ' ' + entry.sets.map(x => (x.zh || x.name || '')).join(' ')).toLowerCase();
        if (/tank|guard|riposte|bulwark/.test(roleHint) && /甲|壁垒|反震|血铠|护盾|防/.test(textBlob)) sc += 25;
        if (/heal|support|sustain/.test(roleHint) && /生机|赐福|圣|恢复|减压/.test(textBlob)) sc += 25;
        if (/crit|burst|dps|strike/.test(roleHint) && /刃|重击|迅斩|耀斑|断魂|暴击/.test(textBlob)) sc += 25;
        if (/elem|dot|void|curse/.test(roleHint) && /虚空|侵蚀|雷|极寒|冥火|日蚀/.test(textBlob)) sc += 25;
        return {
          regionId: rid,
          score: sc,
          implicitCount: entry.implicits.length,
          setCount: entry.sets.length,
          topImplicits: entry.implicits.slice(0, 3).map(x => ({ id: x.id, nameZh: x.zh || x.name || x.id, nameEn: x.en || x.name || x.id })),
          topSets: entry.sets.slice(0, 3).map(x => ({ id: x.id, nameZh: x.zh || x.name || x.id, nameEn: x.en || x.name || x.id }))
        };
      })
      .sort((a, b) => b.score - a.score);

    const relicSet = (heroId && Object.prototype.hasOwnProperty.call(DD_CLASS_RELIC_BY_HERO, heroId)) ? DD_CLASS_RELIC_BY_HERO[heroId] : null;
    const top = candidates[0] || null;
    const summaryZh = top
      ? `🗺️ 定向刷图推荐：优先攻略【${top.regionId}】（${top.implicitCount} 基底 / ${top.setCount} 套装：` + top.topImplicits.map(x => x.nameZh).join('、') + '）'
      : '🗺️ 暂无可推荐刷图区域';
    const summaryEn = top
      ? `🗺️ Target Farm: Focus [${top.regionId}] (${top.implicitCount} implicits / ${top.setCount} sets: ` + top.topImplicits.map(x => x.nameEn).join(', ') + ')'
      : '🗺️ No target farming region found';
    return {
      heroId,
      hasClassRelic: !!relicSet,
      topRegion: top,
      rankedRegions: candidates.slice(0, 3),
      summaryZh,
      summaryEn,
      summaryText: isEn ? summaryEn : summaryZh
    };
  }


  function detectRosterUpgrades(droppedItems, roster, opts) {
    const isEn = (opts && typeof opts.forceEn === 'boolean') ? opts.forceEn : (typeof globalThis !== 'undefined' && ((globalThis.G && globalThis.G.lang === 'en') || (globalThis.DDI18n && typeof globalThis.DDI18n.getLang === 'function' && globalThis.DDI18n.getLang() === 'en')));
    const drops = Array.isArray(droppedItems) ? droppedItems.filter(it => it && typeof it === 'object') : [];
    const heroes = Array.isArray(roster) ? roster.filter(h => h && typeof h === 'object') : [];
    const upgrades = [];
    for (let i = 0; i < drops.length; i++) {
      const item = drops[i];
      const slot = typeof item.slot === 'string' ? item.slot : '';
      if (!slot || slot === '__proto__' || slot === 'constructor') continue;
      const newScore = scoreEquipStats(item.stats);
      if (!Number.isFinite(newScore) || newScore <= 0) continue;
      const rq = computeEquipRollQuality(item);
      const rollPct = (rq && Number.isFinite(rq.overallPct)) ? Math.round(rq.overallPct) : 0;
      let bestMatch = null;
      for (let j = 0; j < heroes.length; j++) {
        const h = heroes[j];
        const eq = (h.equipment && typeof h.equipment === 'object') ? h.equipment : ((h.equip && typeof h.equip === 'object') ? h.equip : {});
        const cur = eq[slot] || null;
        const curScore = cur ? scoreEquipStats(cur.stats) : 0;
        const delta = Math.round((newScore - (Number.isFinite(curScore) ? curScore : 0)) * 10) / 10;
        if (delta > 0 && (!bestMatch || delta > bestMatch.scoreDelta)) {
          bestMatch = {
            itemId: item.id || '',
            itemName: item.zh_name || item.name || item.id || '',
            slot,
            heroId: h.id || '',
            heroName: h.zh_name || h.name || h.id || '',
            scoreDelta: delta,
            rollPct,
            isEmptySlot: !cur,
            reasonText: isEn
              ? `▲ +${delta} score for ${h.en_name || h.name || h.id} (${slot}, roll ${rollPct}%)`
              : `▲ ${h.zh_name || h.name || h.id}【${slot}】提升 +${delta} 评分（词条 ${rollPct}%）`
          };
        }
      }
      if (bestMatch) upgrades.push(bestMatch);
    }
    upgrades.sort((a, b) => b.scoreDelta - a.scoreDelta || b.rollPct - a.rollPct);
    return { count: upgrades.length, upgrades: upgrades.slice(0, 8), topUpgrade: upgrades[0] || null };
  }


  // H14-6: Compute optimal Best-in-Slot upgrade plan respecting 10-slot compatibility, heroRestrict, 2-item Soul Infuse cap, and non-stacking Boss Implicits
  function computeBestInSlotLoadout(hero, vaultItems, opts) {
    const isEn = (opts && typeof opts.forceEn === 'boolean') ? opts.forceEn : (typeof globalThis !== 'undefined' && ((globalThis.G && globalThis.G.lang === 'en') || (globalThis.DDI18n && typeof globalThis.DDI18n.getLang === 'function' && globalThis.DDI18n.getLang() === 'en')));
    const maxSoulInfused = Math.max(0, Number((opts && opts.maxSoulInfused != null) ? opts.maxSoulInfused : 2));
    const empty = {
      ok: true,
      heroId: (hero && (hero.id || hero.uid)) || '',
      heroName: (hero && (hero.zh_name || hero.name)) || '',
      upgradeCount: 0,
      totalScoreDelta: 0,
      soulInfusedCount: 0,
      activeImplicits: [],
      recommendations: [],
      summaryText: isEn ? '✅ Current loadout is already optimal' : '✅ 当前配装已达仓库最优'
    };
    if (!hero || typeof hero !== 'object') return empty;
    const eq = (hero.equipment && typeof hero.equipment === 'object') ? hero.equipment : ((hero.equip && typeof hero.equip === 'object') ? hero.equip : {});
    const vault = Array.isArray(vaultItems) ? vaultItems.filter((it) => it && typeof it === 'object') : [];
    const slotIds = Array.isArray(DD_EQUIP_SLOTS)
      ? DD_EQUIP_SLOTS.map((s) => (typeof s === 'string' ? s : s.id)).filter(Boolean)
      : ['hat', 'weapon_l', 'clothes', 'bracer', 'acc_l', 'weapon_r', 'pants', 'shoes', 'acc_r', 'acc_c'];

    const isInfused = (it) => !!(it && (it.soulInfused || it.infusedSetId || it.infusedSet));
    const getImplicitId = (it) => {
      if (!it) return '';
      if (typeof it.bossImplicit === 'string') return it.bossImplicit;
      if (it.bossImplicit && typeof it.bossImplicit === 'object' && it.bossImplicit.id) return String(it.bossImplicit.id);
      if (typeof it.implicit === 'string') return it.implicit;
      if (it.implicit && typeof it.implicit === 'object' && it.implicit.id) return String(it.implicit.id);
      return '';
    };

    const working = Object.create(null);
    let infusedCount = 0;
    const implicitCounts = Object.create(null);
    for (let i = 0; i < slotIds.length; i++) {
      const sid = slotIds[i];
      if (!sid || sid === '__proto__' || sid === 'constructor' || sid === 'prototype') continue;
      const cur = eq[sid] || null;
      working[sid] = cur;
      if (isInfused(cur)) infusedCount++;
      const imp = getImplicitId(cur);
      if (imp) implicitCounts[imp] = (implicitCounts[imp] || 0) + 1;
    }

    const usedUids = Object.create(null);
    const recommendations = [];
    let totalScoreDelta = 0;
    const heroClassId = hero.id || hero.classId || undefined;

    for (let i = 0; i < slotIds.length; i++) {
      const sid = slotIds[i];
      if (!sid || sid === '__proto__' || sid === 'constructor' || sid === 'prototype') continue;
      const cur = working[sid] || null;
      const curScore = cur ? (Number(scoreEquipStats(cur.stats)) || 0) : 0;
      const curInfused = isInfused(cur);
      const curImp = getImplicitId(cur);

      const candidates = [];
      for (let vi = 0; vi < vault.length; vi++) {
        const it = vault[vi];
        const key = String(it.uid || it.instanceId || ((it.id || 'it') + '_' + vi));
        if (usedUids[key]) continue;
        let compat = false;
        try {
          compat = (typeof canEquipInSlot === 'function')
            ? !!canEquipInSlot(it, sid, heroClassId)
            : (it.slot === sid);
        } catch (_) {
          compat = (it.slot === sid);
        }
        if (!compat) continue;
        const sc = Number(scoreEquipStats(it.stats)) || 0;
        const delta = Math.round((sc - curScore) * 10) / 10;
        if (delta <= 0) continue;
        const rq = computeEquipRollQuality(it);
        const rollPct = (rq && Number.isFinite(rq.overallPct)) ? Math.round(rq.overallPct) : 50;
        candidates.push({ item: it, key, score: sc, delta, rollPct, infused: isInfused(it), imp: getImplicitId(it) });
      }
      candidates.sort((a, b) => b.delta - a.delta || b.rollPct - a.rollPct);

      for (let ci = 0; ci < candidates.length; ci++) {
        const cand = candidates[ci];
        const nextInfused = infusedCount - (curInfused ? 1 : 0) + (cand.infused ? 1 : 0);
        if (nextInfused > maxSoulInfused) continue;
        if (cand.imp) {
          const existingSame = (implicitCounts[cand.imp] || 0) - (curImp === cand.imp ? 1 : 0);
          if (existingSame > 0) continue;
        }
        usedUids[cand.key] = true;
        infusedCount = nextInfused;
        if (curImp && implicitCounts[curImp]) implicitCounts[curImp]--;
        if (cand.imp) implicitCounts[cand.imp] = (implicitCounts[cand.imp] || 0) + 1;
        working[sid] = cand.item;
        totalScoreDelta = Math.round((totalScoreDelta + cand.delta) * 10) / 10;
        recommendations.push({
          slot: sid,
          currentItemName: cur ? (cur.zh_name || cur.name || cur.id || '') : '',
          recommendedItemId: cand.item.id || '',
          recommendedItemName: cand.item.zh_name || cand.item.name || cand.item.id || '',
          rarity: cand.item.rarity || 'rare',
          rollPct: cand.rollPct,
          scoreDelta: cand.delta,
          soulInfused: cand.infused,
          bossImplicit: cand.imp || null
        });
        break;
      }
    }

    const activeImplicits = Object.keys(implicitCounts).filter((k) => implicitCounts[k] > 0);
    const hName = String(hero.zh_name || hero.name || hero.id || '英雄');
    const summaryText = recommendations.length
      ? (isEn
          ? `🛡️ ${hName} BiS Plan: ${recommendations.length} upgrade(s), +${totalScoreDelta} score (Infused ${infusedCount}/${maxSoulInfused})`
          : `🛡️ ${hName} 最优配装建议：可替换 ${recommendations.length} 件，总评分 +${totalScoreDelta}（魂注 ${infusedCount}/${maxSoulInfused}）`)
      : empty.summaryText;

    return {
      ok: true,
      heroId: hero.id || hero.uid || '',
      heroName: hName,
      upgradeCount: recommendations.length,
      totalScoreDelta,
      soulInfusedCount: infusedCount,
      activeImplicits,
      recommendations,
      summaryText
    };
  }


  function reforgeHighTierSubAffix(item, opts) {
    if (!item || typeof item !== 'object') return { error: '无效装备 / Invalid item' };
    const allowedRarities = { rare: 1, epic: 1, legendary: 1, mythic: 1 };
    if (!allowedRarities[item.rarity]) return { error: '仅限精良及以上品质装备 / Rare+ gear only' };
    const r = (opts && typeof opts.rng === 'function') ? opts.rng : Math.random;
    let inst = item;
    if (!item.isInstance) {
      try { inst = JSON.parse(JSON.stringify(item)); } catch (_) { inst = Object.assign({}, item); }
      inst.baseId = item.baseId || item.id;
      inst.isInstance = true;
      inst.id = 'rf_' + inst.baseId + '_' + Date.now().toString(36) + '_' + Math.floor(r() * 99999).toString(36);
      DD_EQUIP_BY_ID[inst.id] = inst;
    }
    if (!inst.stats || typeof inst.stats !== 'object') inst.stats = {};
    const stats = inst.stats;
    // Priority 1: Mitigate an overly harsh negative drawback stat (<= -3)
    const negKeys = Object.keys(stats).filter(k => typeof stats[k] === 'number' && stats[k] <= -3 && k !== 'stressTakenPct');
    if (negKeys.length) {
      negKeys.sort((a, b) => stats[a] - stats[b]); // most negative first
      const nk = negKeys[0];
      const beforeVal = stats[nk];
      const afterVal = Math.min(-1, Math.round(beforeVal * 0.55));
      stats[nk] = afterVal;
      inst.reforgeCount = (inst.reforgeCount || 0) + 1;
      inst.lastReforgeNote = { kind: 'mitigate_neg', statKey: nk, beforeVal, afterVal };
      DD_EQUIP_BY_ID[inst.id] = inst;
      return { ok: true, item: inst, kind: 'mitigate_neg', statKey: nk, beforeVal, afterVal };
    }
    // Priority 2: Reroll / upgrade a secondary positive stat or add a fresh sub-affix
    const subPool = [
      { key: 'crit', min: 3, max: 7 },
      { key: 'spd', min: 1, max: 3 },
      { key: 'acc', min: 4, max: 9 },
      { key: 'dodge', min: 4, max: 9 },
      { key: 'prot', min: 3, max: 7 },
      { key: 'reactDmgPct', min: 8, max: 16 },
      { key: 'stressResist', min: 6, max: 14 },
      { key: 'maxHp', min: 6, max: 14 },
      { key: 'dmgPct', min: 5, max: 11 }
    ];
    const posKeys = Object.keys(stats).filter(k => typeof stats[k] === 'number' && stats[k] > 0 && k !== 'stressTakenPct');
    const lockKey = opts && opts.lockStatKey ? opts.lockStatKey : null;
    const candKeys = posKeys.filter(k => k !== lockKey);
    if (candKeys.length >= 2 && r() < 0.65) {
      // Reroll one secondary stat into a fresh rolled sub-affix
      const oldKey = candKeys[Math.floor(r() * candKeys.length)];
      const oldVal = stats[oldKey];
      const pick = subPool[Math.floor(r() * subPool.length)];
      const rolled = pick.min + Math.floor(r() * (pick.max - pick.min + 1));
      if (pick.key === oldKey) {
        stats[oldKey] = Math.max(oldVal + 1, Math.round(oldVal * 1.18));
      } else {
        delete stats[oldKey];
        stats[pick.key] = (typeof stats[pick.key] === 'number' ? stats[pick.key] : 0) + rolled;
      }
      inst.reforgeCount = (inst.reforgeCount || 0) + 1;
      inst.lastReforgeNote = { kind: 'reroll_sub', oldKey, oldVal, statKey: pick.key, afterVal: stats[pick.key] };
      DD_EQUIP_BY_ID[inst.id] = inst;
      return { ok: true, item: inst, kind: 'reroll_sub', oldKey, oldVal, statKey: pick.key, afterVal: stats[pick.key] };
    }
    const pick = subPool[Math.floor(r() * subPool.length)];
    const beforeVal = typeof stats[pick.key] === 'number' ? stats[pick.key] : 0;
    const rolled = pick.min + Math.floor(r() * (pick.max - pick.min + 1));
    stats[pick.key] = Math.max(beforeVal + 1, Math.min(beforeVal + rolled, pick.max * 2));
    inst.reforgeCount = (inst.reforgeCount || 0) + 1;
    inst.lastReforgeNote = { kind: 'reroll_sub', statKey: pick.key, beforeVal, afterVal: stats[pick.key] };
    DD_EQUIP_BY_ID[inst.id] = inst;
    return { ok: true, item: inst, kind: 'reroll_sub', statKey: pick.key, beforeVal, afterVal: stats[pick.key] };
  }

  function transferBossAspect(donorItem, targetItem) {
    if (!donorItem || typeof donorItem !== 'object') return { error: '请选择含独特机制的源装备 / Select a source item with a Boss Aspect' };
    if (!targetItem || typeof targetItem !== 'object') return { error: '请选择目标装备 / Select a target item' };
    if (!donorItem.implicitId) return { error: '源装备不含首领独特机制 / Source item has no Boss Aspect' };
    if (donorItem.id === targetItem.id) return { error: '源装备与目标装备不能相同 / Source and target must differ' };
    if (targetItem.rarity !== 'legendary' && targetItem.rarity !== 'mythic') {
      return { error: '仅可转移至传说或神话品质装备 / Target must be Legendary or Mythic' };
    }
    const sameSlot = (donorItem.slot && targetItem.slot && donorItem.slot === targetItem.slot);
    if (!sameSlot) return { error: '仅支持同槽位装备转移独特机制 / Must be the same equipment slot' };
    let inst = targetItem;
    if (!targetItem.isInstance) {
      try { inst = JSON.parse(JSON.stringify(targetItem)); } catch (_) { inst = Object.assign({}, targetItem); }
      inst.baseId = targetItem.baseId || targetItem.id;
      inst.isInstance = true;
      inst.id = 'asp_' + inst.baseId + '_' + Date.now().toString(36) + '_' + Math.floor(Math.random() * 99999).toString(36);
      DD_EQUIP_BY_ID[inst.id] = inst;
    }
    inst.implicitId = donorItem.implicitId;
    if (donorItem.implicitZh) inst.implicitZh = donorItem.implicitZh;
    if (donorItem.implicitEn) inst.implicitEn = donorItem.implicitEn;
    if (donorItem.implicitDesc) inst.implicitDesc = donorItem.implicitDesc;
    if (donorItem.implicitDescEn) inst.implicitDescEn = donorItem.implicitDescEn;
    if (donorItem.implicitIcon) inst.implicitIcon = donorItem.implicitIcon;
    if (donorItem.bossId) inst.bossId = donorItem.bossId;
    inst.aspectTransferredFrom = donorItem.name || donorItem.id;
    DD_EQUIP_BY_ID[inst.id] = inst;
    return {
      ok: true,
      item: inst,
      implicitId: inst.implicitId,
      aspectZh: inst.implicitZh || inst.implicitId,
      aspectEn: inst.implicitEn || inst.implicitZh || inst.implicitId
    };
  }

  const api = {
    DD_EQUIP_SLOTS, DD_EQUIP_CATEGORIES, DD_SLOT_BY_ID,
    DD_SETS, DD_SET_BY_ID, DD_REGIONAL_SET_2P_PROCS, DD_EQUIPMENT, DD_EQUIP_BY_ID, DD_EQUIP_BY_REGION,
    DD_CLASS_RELIC_SETS, DD_CLASS_RELIC_BY_HERO, craftClassRelicEquipment,
    canEquipInSlot, getCompatibleSlots, migrateHeroEquipment,
    computeEquipmentBonuses, rollLootDrop, reforgeHighTierSubAffix, transferBossAspect, craftTownEquipment, registerCraftedItems,
    DD_BOSS_IMPLICITS, DD_MYTHIC_IMPLICITS, DD_IMPLICIT_BY_ID, DD_MYTHIC_IMPLICIT_BY_ID, lookupImplicitDef, resolveBossImplicit, DD_ABYSSAL_CORRUPTIONS, DD_CORRUPTION_BY_ID,
    cloneEquipInstance, infuseSetOnDrop, corruptEquipment,
    DD_HERO_SLOT_THEMES, getHeroSlotPlaceholder,
    DD_EQUIP_TRAITS, DD_TRAIT_BY_ID, resolveChibiEquipIcon, getEnhanceMilestoneBonus, getEnhanceMilestoneDesc,
    reforgeCraftedEquipment, enchantCraftedEquipment,
    getEquipDurabilityRatio, isLowDurability, renderLowDurabilityBadge, repairEquipment,
    renderChunkedVaultGrid,
    scoreEquipStats, getEquipRollBounds, rollDynamicEquipInstance, computeEquipRollQuality, formatStatWithRollPct, renderEquipRollBadgeHtml,
    formatItemRollQualityBadge, summarizeEquipPowerProfile,
    computeVaultSalvagePlan,
    auditEquipmentCatalogIntegrity,
    computeTargetFarmAdvisor,
    detectRosterUpgrades,
    computeBestInSlotLoadout
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (global) Object.assign(global, api);
})(typeof window !== 'undefined' ? window : globalThis);

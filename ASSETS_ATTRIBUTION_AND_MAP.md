# 无限超载 V1.04 · AI娘美术资源映射、SVG清单与构图来源说明

本文件随 `overload-v1.04-aichan-bundle.zip` 一并交付，记录全部 99 项外置资源的精确映射关系、所有 SVG 矢量素材清单及每张贴图的构图/素材来源。

---

## 〇、游戏归属

仓库内有两个游戏，美术各归各的目录，同仓同次同步：

| 游戏 | 入口 | 美术范围 |
| --- | --- | --- |
| 主模式《无限超载》 | `index.html` | 本文件所记的 99 项：`assets/{sprites,bg,ui,textures,vfx,obstacles}/`，清单为 `assets/manifest.json` |
| DD 模式 | `dd_mode.html` | `assets/{dd_bg,dd_equipment,dd_equipment_q,dd_eq_bg,dd_class_relics,dd_heroes,dd_hero_slots,dd_monsters,dd_props,dd_slot_icons,dd_vfx}/`；英雄角色与降级贴图见 `assets/dd_heroes/heroes_manifest.json` |

DD 模式素材不在本文件逐项登记；两个游戏不共用同名素材文件。

---

## 一、全员角色映射与四向三视图来源

| 游戏定位 | 代码实体 / Key | 角色名称 | 三视图文件（正 / 侧 / 背） | 专属攻击/弹道 | 构图与素材来源 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **主控玩家** | `player` | 03 · DeepSeek 鲸鱼娘 | `player_front` / `player_side` / `player_back.webp` | 四向直立行走 | 提取自 `lmy414/ai-chan-sheets` 官方 `03_DeepSeek娘_鲸鱼娘` 设定图 |
| **BOSS 1** | `omega_fan` / `char_boss_1` | 02 · GPT 白龙娘 | `char_boss_1_front` / `char_boss_1` / `char_boss_1_back.webp` | 扇形龙焰喷火 / 小白龙弹幕 / 龙尾小范围横扫 | 提取自 `aigengtu.com` 同系列 Q 版三视图（`2444.webp`），严格纯白防漏色抠图 |
| **BOSS 2** | `sigma_prism` / `char_boss_2` | 11 · Claude 向日葵娘 | `char_boss_2_front` / `char_boss_2` / `char_boss_2_back.webp` | 翻开魔法书页召唤地火柱 / 向日葵弹幕 | 提取自 `aigengtu.com` 同系列 Q 版三视图（`2443.webp`） |
| **BOSS 3** | `psi_gravity` / `char_elite_1` | 09 · Grok 吸血鬼娘 | `char_elite_1_front` / `char_elite_1` / `char_elite_1_back.webp` | 蝙蝠群瞬移 / 红黑 X 战斧 3 段挥砍（横劈/竖砍/斜斩） | 提取自 `aigengtu.com` 同系列 Q 版三视图（`2445.webp`） |
| **BOSS 4** | `delta_hive` / `char_elite_2` | 10 · Gemini 星辰猫娘 | `char_elite_2_front` / `char_elite_2` / `char_elite_2_back.webp` | 四角星芒弹飞向周边随机 360° 落点 → 留紫星猫玩偶幻影直线瞬移 | 提取自 `selinlee.github.io/ai-moe-atlas/zh/chibi/` 官方超萌 Q 版三视图 |
| **挑战 Boss** | `isChallenge` / `char_challenge_6` | 07 · 豆包 Seed 娘 | `char_challenge_6_front` / `char_challenge_6` / `char_challenge_6_back.webp` | 远程发射官方豆包玩偶（`proj_doubao_doll.webp`） | 参照 `ai-chan-sheets` `07_豆包Seed娘` 官方 JSON 与 2 头身画风重绘正/侧/背三视图 |
| **试炼 Boss** | 渡劫/融合试炼 / `char_minimax` | 08 · MiniMax 娘 | `char_minimax_front` / `char_minimax` / `char_minimax_back.webp` | 吹响海螺释放扩散声波范围伤害 | 提取自 `aigengtu.com` 同系列 Q 版三视图（`2447.webp`），纯白防漏色抠图 |
| **精英怪 1** | `isElite[0]` / `char_mob_7` | 06 · Kimi 月亮女仆 | `char_mob_7_front` / `char_mob_7` / `char_mob_7_back.webp` | 银月抱枕弹道（`proj_moon.svg`） | 提取自 `aigengtu.com` 同系列 Q 版三视图（`2446.webp`），纯白防漏色抠图 |
| **精英怪 2** | `isElite[1]` / `char_mob_8` | 01 · 智谱 GLM 狐娘 | `char_mob_8_front` / `char_mob_8` / `char_mob_8_back.webp` | 黑白小狐玩偶弹道（`proj_fox.svg`） | 提取自 `selinlee.github.io/ai-moe-atlas/zh/chibi/` 官方超萌 Q 版三视图 |
| **精英怪 3** | `isElite[2]` / `char_mob_9` | 05 · 通义千问 Qwen | `char_mob_9_front` / `char_mob_9` / `char_mob_9_back.webp` | 蓝紫云朵抱枕弹道（`proj_cloud.svg`） | 提取自 `selinlee.github.io/ai-moe-atlas/zh/chibi/` 官方超萌 Q 版三视图 |
| **小兵（自爆）** | `kamikaze` / `char_wenxin` | 04 · 文心轮椅少女 | `char_wenxin_front` / `char_wenxin` / `char_wenxin_back.webp` | 近战轮椅滚动撞击/自爆（无迈步、无多余手持武器） | 参照 `ai-chan-sheets` `04_文心一言娘` 官方 JSON 与 2 头身超萌比例重构正/侧/背三视图 |
| **小兵（近战）** | `swarmer` / `char_mistral` | 18 · Mistral 法棍猫猫 | `char_mistral_front` / `char_mistral` / `char_mistral_back.webp` | 近战挥舞官方高精法棍剑（`weapon_baguette_sword.webp`） | 参照 `ai-chan-sheets` `18_Mistral娘_法棍猫猫` 与 2 头身画风重绘正/侧/背三视图 |
| **小兵（远程）** | `splitter_mother` / `char_muse` | 19 · Muse Meta AI | `char_muse_front` / `char_muse` / `char_muse_back.webp` | 运动装高速奔跑 + 发射 Jolly 抱球玩偶（`proj_muse_jolly.webp`） | 参照 `ai-chan-sheets` `19_Muse娘_Meta_AI` 官方 JSON 重绘 2 头身三视图（羊驼耳无尾） |
| **小兵（远程）** | `shield_guard` / `char_longcat` | 17 · LongCat 现代外套 | `char_longcat_front` / `char_longcat` / `char_longcat_back.webp` | 远程发射美团袋鼠公仔（`proj_longcat_roo.webp`） | 参照 `ai-chan-sheets` `17_LongCat娘_美团龙猫_现代外套` 官方 JSON 重绘 2 头身三视图 |
| **小兵（远程）** | `sniper` / `char_mimo` | 15 · MiMo 机能外套 | `char_mimo_front` / `char_mimo` / `char_mimo_back.webp` | 远程发射官方白兔玩偶（`proj_mimo_bunny.webp`） | 参照 `ai-chan-sheets` `15_MiMo兔娘_甶丶_机能外套` 官方 JSON 重绘 2 头身三视图 |
| **小兵（远程）** | `healer_totem` / `char_mimo_maid` | 16 · MiMo 女仆装 | `char_mimo_maid_front` / `char_mimo_maid` / `char_mimo_maid_back.webp` | 远程发射红萝卜弹道（`proj_carrot.svg`） | 参照 `ai-chan-sheets` `16_MiMo兔娘_Immyxxr_女仆装` 官方 JSON 重绘 2 头身三视图 |
| **我方近战召唤** | `orbit_blade` / `char_ds_maid` | 03 · DeepSeek 女仆娘 | `char_ds_maid.webp` | 鲸鱼尾巴水蓝横扫 / 前冲水环撞击 | 提取自 `ai-chan-sheets` `03_DeepSeek娘_鲸鱼娘` |
| **我方冻结召唤** | 冻结限定炮台 / `char_ds_winter1/2` | 12A / 12B · 冬装小肥鱼 | `char_ds_winter1.webp` / `char_ds_winter2.webp` | 仅限定冻结相关召唤出场，发射官方雪花弹（`proj_ds_snowflake.webp`） | 提取自 `ai-chan-sheets` `12_DeepSeek娘_Q版冬装` |
| **我方远程召唤** | 其余远程召唤 / `char_ds_work` | 14 · Claude 工牌工作服 | `char_ds_work.webp` | 担任其余远程召唤，发射官方蓝鲸鱼弹（`proj_ds_whale.webp`） | 提取自 `ai-chan-sheets` `14_DeepSeek娘_Claude工牌工作服` |

---

## 二、官方武器、弹道与背景/UI贴图来源

| 文件路径 | 用途 | 构图与素材来源 |
| :--- | :--- | :--- |
| `assets/sprites/weapon_baguette_sword.webp` | 18 Mistral 法棍猫猫近战法棍剑 | 提取自 `ai-chan-sheets/设定图/18_Mistral娘_法棍猫猫/04_道具细节/D04_道具_法棍剑.png` |
| `assets/sprites/proj_muse_jolly.webp` | 19 Muse 远程 Jolly 抱球玩偶弹道 | 提取自 `ai-chan-sheets/设定图/19_Muse娘_Meta_AI/04_道具细节/D05_道具_Jolly玩偶.png` |
| `assets/sprites/proj_longcat_roo.webp` | 17 LongCat 远程美团袋鼠公仔弹道 | 提取自 `ai-chan-sheets/设定图/17_LongCat娘_美团龙猫_现代外套/04_道具细节/D05_道具_袋鼠公仔.png` |
| `assets/sprites/proj_mimo_bunny.webp` | 15 MiMo 机能外套专属白兔玩偶弹道 | 提取自 `ai-chan-sheets/设定图/15_MiMo兔娘_甶丶_机能外套/04_道具细节/D04_道具_白兔玩偶.png` |
| `assets/sprites/proj_doubao_doll.webp` | 07 豆包 Seed 娘远程豆包玩偶弹道 | 提取自用户提供的官方豆包玩偶道具图 |
| `assets/sprites/proj_gemini_star.webp` | 10 Gemini 星辰猫娘四角星芒弹道 | 提取自用户提供的官方 Gemini 四角星芒道具图 |
| `assets/sprites/proj_ds_snowflake.webp` | 12A/12B 冬装小肥鱼冻结召唤雪花弹道 | 提取自用户提供的官方冬装雪花道具图 |
| `assets/sprites/proj_ds_whale.webp` | 14 工牌工作服远程召唤蓝鲸鱼弹道 | 提取自用户提供的官方 DeepSeek 蓝鲸鱼道具图 |
| `assets/ui/title_hero.webp` | V1.04 启动页 03 鲸鱼娘主视觉横幅 | 基于 03 DeepSeek 鲸鱼娘设定定制生成的 V1.04 赛博萌系横幅 |
| `assets/bg/cyber_nebula.webp` | 竞技场极光星空背景 | 定制生成的 Q 版赛博极光星云背景 |

---

## 三、全部 SVG 矢量资源清单（共 36 项）

| 文件路径 | 游戏内用途 | 来源 |
| :--- | :--- | :--- |
| `assets/sprites/boss_delta_hive.svg` | BOSS4 德尔塔矢量兜底贴图（正常由 Gemini 星辰猫娘三视图接管） | 自绘 SVG 矢量素材 |
| `assets/sprites/boss_omega_fan.svg` | BOSS1 欧米茄矢量兜底贴图（正常由 GPT 白龙娘三视图接管） | 自绘 SVG 矢量素材 |
| `assets/sprites/boss_psi_gravity.svg` | BOSS3 普赛矢量兜底贴图（正常由 Grok 吸血鬼娘三视图接管） | 自绘 SVG 矢量素材 |
| `assets/sprites/boss_sigma_prism.svg` | BOSS2 西格玛矢量兜底贴图（正常由 Claude 向日葵娘三视图接管） | 自绘 SVG 矢量素材 |
| `assets/sprites/enemy_healer_totem.svg` | 小兵 healer_totem 矢量兜底贴图（正常由 16 MiMo 女仆装接管） | 自绘 SVG 矢量素材 |
| `assets/sprites/enemy_kamikaze.svg` | 小兵 kamikaze 矢量兜底贴图（正常由 04 文心轮椅少女接管） | 自绘 SVG 矢量素材 |
| `assets/sprites/enemy_shield_guard.svg` | 小兵 shield_guard 矢量兜底贴图（正常由 17 LongCat 现代外套接管） | 自绘 SVG 矢量素材 |
| `assets/sprites/enemy_sniper.svg` | 小兵 sniper 矢量兜底贴图（正常由 15 MiMo 机能外套接管） | 自绘 SVG 矢量素材 |
| `assets/sprites/enemy_splitter_mother.svg` | 小兵 splitter_mother 矢量兜底贴图（正常由 19 Muse Meta AI 接管） | 自绘 SVG 矢量素材 |
| `assets/sprites/enemy_swarmer.svg` | 小兵 swarmer 矢量兜底贴图（正常由 18 Mistral 法棍猫猫接管） | 自绘 SVG 矢量素材 |
| `assets/sprites/orbit_blade.svg` | 环绕光刃矢量兜底贴图（正常由近战 DeepSeek 女仆鲸鱼娘接管） | 自绘 SVG 矢量素材 |
| `assets/sprites/pickup_essence.svg` | 精华掉落物图标 | 自绘 SVG 矢量素材 |
| `assets/sprites/pickup_gear.svg` | 装备箱掉落物图标 | 自绘 SVG 矢量素材 |
| `assets/sprites/pickup_gold.svg` | 金币掉落物图标 | 自绘 SVG 矢量素材 |
| `assets/sprites/pickup_magnet.svg` | 全屏磁铁掉落物图标 | 自绘 SVG 矢量素材 |
| `assets/sprites/pickup_revive.svg` | 复活道具掉落物图标 | 自绘 SVG 矢量素材 |
| `assets/sprites/pickup_shield.svg` | 护盾/无敌道具掉落物图标 | 自绘 SVG 矢量素材 |
| `assets/sprites/pickup_xp.svg` | 经验晶体掉落物图标 | 自绘 SVG 矢量素材 |
| `assets/sprites/player.svg` | 主控战机矢量兜底贴图（正常由 player_front/side/back.webp 接管） | 自绘 SVG 矢量素材 |
| `assets/sprites/player_chrono.svg` | 主控时空超频态矢量兜底贴图 | 自绘 SVG 矢量素材 |
| `assets/sprites/player_overdrive.svg` | 主控超载态矢量兜底贴图 | 自绘 SVG 矢量素材 |
| `assets/sprites/prism_crystal.svg` | 全息棱镜折射水晶贴图 | 自绘 SVG 矢量素材 |
| `assets/sprites/proj_baguette.svg` | Mistral 备用小法棍弹道（近战已由官方 weapon_baguette_sword.webp 接管） | 自绘 SVG 矢量素材 |
| `assets/sprites/proj_bat.svg` | Grok 吸血鬼娘专属蝙蝠玩偶弹道（自绘矢量） | 自绘 SVG 矢量素材 |
| `assets/sprites/proj_bean.svg` | 豆包备用青色豆包玩偶弹道（现已由官方 proj_doubao_doll.webp 接管） | 自绘 SVG 矢量素材 |
| `assets/sprites/proj_carrot.svg` | 16 MiMo 女仆装专属红萝卜弹道（自绘矢量） | 自绘 SVG 矢量素材 |
| `assets/sprites/proj_cloud.svg` | 通义千问 Qwen 专属蓝紫云朵抱枕弹道（自绘矢量） | 自绘 SVG 矢量素材 |
| `assets/sprites/proj_conch.svg` | MiniMax 娘专属粉橙小海螺弹道（自绘矢量） | 自绘 SVG 矢量素材 |
| `assets/sprites/proj_dragon.svg` | GPT 白龙娘专属小白龙玩偶弹道（自绘矢量） | 自绘 SVG 矢量素材 |
| `assets/sprites/proj_fox.svg` | 智谱 GLM 狐娘专属黑白小狐玩偶弹道（自绘矢量） | 自绘 SVG 矢量素材 |
| `assets/sprites/proj_infinity.svg` | 文心/备用能量光环弹道（自绘矢量） | 自绘 SVG 矢量素材 |
| `assets/sprites/proj_moon.svg` | Kimi 月亮女仆专属银月抱枕弹道（自绘矢量） | 自绘 SVG 矢量素材 |
| `assets/sprites/proj_starcat.svg` | Gemini 星辰猫娘瞬移原位紫星猫玩偶幻影（自绘矢量） | 自绘 SVG 矢量素材 |
| `assets/sprites/proj_sunflower.svg` | Claude 向日葵娘专属向日葵抱枕弹道（自绘矢量） | 自绘 SVG 矢量素材 |
| `assets/sprites/turret.svg` | 友方浮游炮台矢量兜底贴图（正常由 12A/12B 冬装小肥鱼 & 14 工牌工作服接管） | 自绘 SVG 矢量素材 |
| `assets/textures/arena_floor.svg` | 无缝平铺赛博格栅竞技场地砖底纹 | 自绘 SVG 矢量素材 |

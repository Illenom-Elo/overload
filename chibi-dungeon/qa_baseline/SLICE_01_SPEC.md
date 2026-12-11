# Overload Chibi-Dungeon — SLICE_01_VERTICAL_GOLD 黄金样板切片硬规格

> 生效轮次：`H20`（专家委员会 6 席终审裁决 + 3 处代码级病灶根治）  
> 运行模式：**单切片硬规格驱动 + 清零即静默休眠**

## 一、冻结声明（FROZEN_UNTIL_SLICE_01_PASS）
在 `SLICE_01_VERTICAL_GOLD` 全部硬规格与全量双边门禁验收通过前，以下长尾大队列全部冻结：
- `HERO_SIG_REBUILD_B2`（中排/功能 5 英雄）— `FROZEN_UNTIL_SLICE_01_PASS`
- `HERO_SIG_REBUILD_B3`（后排/变奏 5 英雄）— `FROZEN_UNTIL_SLICE_01_PASS`
- `MYTHIC_IMPLICIT_SPLIT`（70 传说 vs 70 神话词条分层）— `FROZEN_UNTIL_SLICE_01_PASS`
- `RX_AND_BOSS_DEHOMO`（48 元素反应精简 + 其余 6 区 Boss 去复用）— `FROZEN_UNTIL_SLICE_01_PASS`
- 其余 11 名非首发英雄与第 2–7 区域内容重构 — `FROZEN_UNTIL_SLICE_01_PASS`

## 二、SLICE_01 黄金样板 5 项硬规格 + 3 处代码级病灶根治
1. **真中央对峙交锋舞台（全局生效，最高优先级）**
   - 改造 `chibi-dungeon/dd_rpg/dd_dd_rig_engine.js`，废除写死的 `66–78px` 原地小位移与移动端写死 `14px/8px` 覆盖。
   - 出手瞬间按攻击者与受击者实际 1–4 号位（或实时 DOM `getBoundingClientRect`）与视口宽度动态计算 `--dd-clash-tx` / `--dd-clash-tgt-tx`，将双方真正抽拉到画面正中黄金对峙位特写对撞；桌面端（1280px）与移动端（390px）均执行安全边界钳位，绝不截断角色，演出结束后平滑归位并清理自定义属性。
2. **首发 4 英雄底层专属机制做透 + 极简 1 秒读懂（根治病灶 1 & 2）**
   - 锁定首发 4 人铁三角：`ds_whale`（蓄潮）、`gpt_dragon`（过热）、`claude_flame`（圣焰）、`gemini_cat`（昼夜）。
   - **病灶 1 根治**：彻底清除 `【固定】` 等冗长修饰前缀，全部压缩为 `<= 4` 字直白短名（如 `鲸尾击/潮幕盾/龙息/焚书/星界影`），描述 `<= 18` 字（硬上限 20 字），被动 `<= 22` 字（硬上限 24 字）。
   - **病灶 2 根治**：彻底清除 `ds_whale` 5/5 技能泛滥 `buff` 堆砌（0 泛用 `buff`，聚焦蓄潮承伤转盾），彻底砍掉 `gemini_cat` 偷金/流血/感电大杂烩（聚焦昼夜双相穿甲/折射），单技能核心效果严格 `<= 2` 条。
   - 首发 4 英雄两两全口径最大 Jaccard `<= 22%`、纯效果标签 `<= 15%`，进化分化后重合度严格低于初始形态（`<= 15%`）。
3. **首发 4 英雄专属音画打击感与特效配套**
   - 4 名首发英雄各自绑定独立辨识度的特效色调与几何形态（`dd_vfx_perf_guard.js`，`maxSizePx <= 44`，0 `backdrop-filter`，移动端不遮挡）、HUD 专属状态徽标（`.u-sig-mech-row`）与 4 套差异化音效路由（`dd_audio_sfx.js` 订阅 `combat:sig_mechanic`）。
4. **第 1 区域（极北霜境）冠军/核心 Boss 真冰霜主题与阶段反制（根治病灶 3）**
   - **病灶 3 根治**：彻底重做 `nor_b01–nor_b05`（芬里尔/耶梦加得/海拉/苏尔特尔/尼德霍格）为真正冰霜/极北机制主题（寒霜 `freeze`/减速 `slow`/冥冰诅咒/霜火交界/霜蚀易伤），**0 个 `bleed` 流血错位**、**0 个 `【二阶段】XX灭世降临` 复读机**、**5/5 Boss 技能签名 100% 互异**。
   - 具备清晰蓄力预警（`bossTelegraph` + `蓄力神甲` + 战术条 `⚡ 蓄力预警` 实时预告）与眩晕/位移/双元素打断反制窗口，打断后立即触发破绽暴露（`-8%` 护甲、`-10` 闪避、2 回合 `vulnerable` 易伤、全队减压 `-6`）。
5. **全量硬门禁与元数据自洽**
   - 保持 5 维双边压力（W5 `>= 2.5R`、W12 `4.5–6.5R` 且折磨 `15%–45%`、W20 胜率 `60%–80%` 且 `5.5–8.0R` 且折磨 `>= 15%`）、0 死链、0 孤儿事件、0 失效 DOM 锚点、像素几何接地、21/21 JS 语法全绿。
   - 打包前原子落盘 `studio_state.json`，打包后开包反验 `last_round / contracts_total / latest_zip` 三元组一致；全流程禁止 `python3 - << 'EOF'` 内联 heredoc。

## 三、清零即静默休眠铁律
- `SLICE_01_VERTICAL_GOLD` 全部验收通过并产出唯一统一累积 ZIP 后，立即在 `studio_state.json` 标记 `SLICE_01_VERTICAL_GOLD: "done"` 与 `idle_when_clean: true`。
- 后续定时唤醒若无新激活切片且红队验真 0 缺陷，直接静默收束，绝不为了凑时长强行新开功能卡或空转刷契约。

## 四、极北霜境 `region.gimmick` 接入与 21:00 两段串行闸门
- **极北霜境环境机制 (`frostbite`)**：`dd_regions.js` 显式声明 `gimmick`，`dd_combat_engine.js` 真实接入低光（`< 50`）全队速度 `-2` 与每回合 35% 冻伤（`-2` 速 / `-8` 闪）+ 战斗日志 + `regionGimmickTriggers` 计数，`dd_combat_tooltip.js` 实时提示 `❄️ 极寒霜蚀`，纳入 `slice_01_vertical_gold_ok` 行为门禁。
- **两段严格串行闸门（21:00 统一验收）**：
  - 阶段一：`SLICE_01_VERTICAL_GOLD`（当前完成并等待半点红队验真 0 缺陷解锁阶段二）。
  - 阶段二：`SLICE_02_CORE_DEPTH`（`LOCKED_UNTIL_SLICE_01_REDTEAM_PASS`：70 传说/70 神话 `0` 重合分层、48 元素反应极简去模板化、僵尸数据表 `DD_HERO_PATHS / DD_AFFILIATIONS / DD_VIRTUES_EXP` 审定清理）。两段全部红队 0 缺陷通过后立即静默待命等待 21:00 验收。

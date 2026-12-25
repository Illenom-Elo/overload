# Chibi-Dungeon 自动化迭代工作流规范（SSOT v4.4 · 关机 24/7 Pull 零弹窗上线 + D0–D10 11 维加权评分制 + 去 AI 味硬棘轮版）

本文件是《无限超载 · Q版暗黑地牢》（`chibi-dungeon/`）的唯一工作流真源。云端 Gemini 定时任务（`9224`）与阿里云 Pull 发布器均以本文件、`BACKLOG.json`、`EVAL_SCORECARD.json` 为准，**严禁在网页端定时任务里硬编码上古 M4 队列或自说自话**。

> **审核原则（SSOT v4.9 · 软约束为主，硬约束只守底线，自本段起优先于下文旧硬条款）**
> 1. **硬约束只保留四类底线**：考卷/工作流隔离（ZIP 不碰 `tools/**`、受保护 `.workflow` 文件，不丢历史文件、不做纯 `?v=`/注释注水）；真实可玩与数据安全（可加载、主循环不崩、核心按钮不被隐藏、无假就绪/绕过令牌、无严重报错/死锁）；线上基本可用（HTTP 200、版本可识别、核心交互可点）；审核证据真实（必须披露基线、`skipped_steps`、`live_url_verified`、`integrity`，不得伪造/跳过关键步骤后仍称全量通过）。
> 2. **其余一律按软约束处理**：系统 Emoji 数量、黑话计数、行数预算、`MutationObserver` / `createOscillator` 计数、旧静态正则、历史阈值/精确数量（如遗物/英雄数阈值）、动作画面风格、文案风格、轮次频率与 70/30 体量配额，都只作为**建议、趋势和评分参考**，由盲审/人工结合真实截图、实机试玩与证据判断，不直接硬拒收、不机械扣分、不写进硬失败 P0/P1。
> 3. **外因不计入 Builder 缺陷**：`origin/main` 旧脚本/旧阈值、沙盒 TLS/Playwright 被拒、Drive/线上发布时差等外部阻断，统一记为 `external_blocker`（软提示/运维待办），不得作为 Builder 的 P1 或降低其加权分。
> 4. **反反优化（Goodhart）纪律**：允许在无实质增量时 `SKIP: no_material_delta`，禁止靠“永久禁停/每小时必发包”或 `+0.06` 微调刷轮次；每轮优先解决 1–2 个玩家可感知的实质问题，接受“少而深”。发现为过指标而删功能、删文案、弱化测试或硬塞字段时，应判为审核事故而不是达标。
> 5. **盲审输出必须区分**：`open_p0`（有实机证据的玩家可见阻断）、`open_p1`（真实体验缺陷且 Builder 可修）、`soft_warnings`（风格/阈值/外部阻断等软信号）、`evidence`（截图/实测数据）。无实机证据不得仅凭静态字符串/旧阈值升格 P0/P1。

---

## 一、云端总线与角色分工（2 条定时线 + 1 个人类总控窗）

- **唯一云端总线**：GitHub `origin/main`（代码与 SSOT 真源）+ Google Drive 目录 `Overload_Chibi_Auto_Studio`（跨会话传递增量包、状态快照与盲审评分简报；若目录不存在则自动创建）。
- **24/7 关机自动发布出口（Pull 零弹窗模式）**：
  - 构建器只需通过原生工具将封板包 `overload_chibi_r<NNN>_<sha>.zip` 与 `state_r<NNN>_<sha>.json` 上传至 Google Drive `Overload_Chibi_Auto_Studio`。
  - **严禁使用 `curl -X POST` 或 `--data-binary` 外发任何本地文件**（彻底消灭 Gemini 安全确认弹窗，实现真正关机无人值守）。
  - 阿里云 24/7 `overload-drive-pull.timer` 每 12 分钟通过只读 `rclone` 自动拉取最新 `.zip` 与 `audit_r*.json`，由 `tools/cloud_release_worker.py` 复检门禁并热上线至 `https://dshwake.ltd/overload/chibi-dungeon/`（可通过 `GET https://dshwake.ltd/overload/api/release-status` 核验线上最新轮次与 11 维得分）。
- **角色 1：深度迭代引擎（`Chibi-Dungeon 深度迭代引擎（SSOT v4）`，`:00` 门控触发）**
  - **Step 0 实时玩家工单 + 最新 11 维评分必查**：先调用 `GET https://dshwake.ltd/overload/api/feedback-queue?game=chibi-dungeon&status=open` 拉取玩家工单（有效工单自动升格 P0），并读取 Drive 最新 `audit_r*.json` 的 D0–D10 11 维得分，优先攻克未清 P0/P1 及低分/高权重维度，在 `state_r*.json` 中显式记录 `target_dimensions`。
  - **连续迭代与防撞车门控（严禁 3 小时冷却空转）**：仅在 Drive 最新包产出 `< 15 分钟`（防并发撞车，输出 `SKIP: in_flight_guard`），或同时满足「开放玩家工单 `open=0`、`open_p0=[]`、`open_p1=[]`、`weighted_score >= 88.0`、`boutique_craft_score >= 88.0`、`anti_slop` 棘轮达标、`BACKLOG.json` 无未闭环 P0/P1」时才允许 `SKIP: target_achieved`；其余任何情况严禁 `SKIP: throttled`！若最新包 `rNNN` 尚未出新盲审单，或上轮盲审 `PASS` 但仍未达标/仍有 `open_p1` 或 `BACKLOG.json` 积压，立即顺延推进 `r(NNN+1)`（优先级：实时玩家工单 > 最新审计 `open_p0/open_p1/ai_slop_flags` > 上轮剩余 P0/P1 与 `BACKLOG.json` 最低分/高权重维度）。
  - **硬门禁与元数据同步必跑**：每轮必须跑通 `python3 tools/chibi_cloud_node_gates.py`（已内置 `anti_slop_gate.py --game chibi` 棘轮硬检）与 `python3 tools/chibi_ci_playwright.py --strict`；打包 ZIP 前必须同步更新 `chibi-dungeon/qa_baseline/studio_state.json` 的 `last_round`、`latest_zip`、`base_commit`，确保 `m8_studio_state_metadata_audit` 21/21 全绿。
- **角色 2：铁面玩家盲审官（`Chibi-Dungeon 铁面玩家盲审官（SSOT v4.7）`，事件触发）**
  - **事件门控**：对比 Drive 中最高 `overload_chibi_rNNN_*.zip` 与最新 `audit_rMMM_*.json`。若 `NNN <= MMM`，**直接 1 步静默退出（`SKIP: no new build`）**。
  - **只读与零偷懒（`skipped_steps == 0` 强制全量，恢复改造前全套深度）**：严禁修改仓库、严禁提交 Git、严禁覆盖 ZIP/state。必须一键跑完不可篡改总控脚本 **`python3 tools/chibi_zero_laziness_audit.py`**（8 大套件零跳过：`anti_cheat_gate`、`chibi_cloud_node_gates` 含 8 项 Node + 180w 战役 + 31/31 平衡 + anti-slop、`audit_dd_boutique_playwright_gate.py`、`chibi_ci_playwright.py --strict` 21/21、`chibi_soak_matrix_playwright.py` 105 轮、`chibi_action_visual_gate_playwright.py`、`chibi_realplay_p0_gate_playwright.py` 本地 + `--url https://dshwake.ltd/overload/chibi-dungeon/` 线上真站），并执行 4 视口（`1280×610 / 1440×900 / 360×740 / 844×390`）7 大核心界面全交互漫游 DOM/截图肉眼审片 + 线上缓存/`sw.js` 版本核验；涉及经济/平衡改动必跑 1,440 周全长零作弊矩阵。审计 JSON 必填 `skipped_steps: 0`、`suites_executed`（8 套件全列）、`live_url_verified`、`realplay_p0_gate_passed`、`regression_recheck`（>=3 条历史 P0 防复活复查）。
- **角色 3：人类总控沟通窗（无定时）**：`Overload Chibi-Dungeon 项目进展调查`，仅用于人工查看进度、调整优先级、临时插单。

---

## 二、D0–D10 11 维加权评分制（原版沿用 · 总权重 100%）

目标总分：`>= 88.0 / 100`（冻结基线 `M6_B118_R266 / eb29f94 = 79.42`）。

| 编号 | 审查维度 | 权重 | 冻结基线 | 核心验收口径 |
| --- | --- | --- | --- | --- |
| `D0_player_perspective` | D0 玩家视角（P0 否决权） | **20%** | 74.0 | 首屏直觉、无双 Tooltip 叠死/裁切/敌方意图重叠、无压暗鬼影与灯笼遮脸、战斗零死锁 |
| `D1_combat_strategy` | D1 战斗/策略 | **10%** | 83.0 | 105 轮浸泡矩阵 0 死锁、清零英雄站位死位与全 CD 空过、战术深度与反馈清晰 |
| `D2_visual_firstscreen` | D2 视觉/首屏（含动作帧与去 AI 味） | **8%** | 78.0 | 清零 `dd_dd_rig_engine.js` 动作回退静态 `/4k/` 立绘、消除城镇黑洞、通过 `anti_slop_gate.py` |
| `D3_economy_longrun` | D3 经济/长线 | **8%** | 74.0 | 1,440 周全长零作弊矩阵消除 36–51 周破产墙，平滑推进 Champion/Darkest |
| `D4_pacing_balance` | D4 节奏/平衡 | **8%** | 72.0 | Apprentice → Veteran → Champion 难度曲线平滑，无断崖暴毙 |
| `D5_copy_bilingual` | D5 文案/双语 | **8%** | 90.0 | 中英可读性、二阶进化技能文案长度合规、清零 `Cyber Roguelike` 缝合词 |
| `D6_mobile_pc_ux` | D6 移动与 PC 双端交互 | **8%** | 82.0 | 4 视口（含 360×740 / 1280×610）零裁切、触控保护门禁通过、战场压力数字清晰 |
| `D7_perf_load` | D7 性能/加载 | **8%** | 79.0 | 首屏加载、帧率与长局运行态稳定性、零内存泄漏 |
| `D8_architecture` | D8 工程架构 | **8%** | 81.0 | 8/8 Node 审计门禁、`dd_rpg/*.js` 与 `*.bundle.js` 严格一致、`?v=` 锁步递增 |
| `D9_info_density` | D9 信息密度 | **8%** | 82.0 | 合并重复开战 CTA、消除牛皮癣浮条与系统 Emoji 堆砌、信息主次清晰 |
| `D10_originality_dark` | D10 独创性/暗黑味 | **6%** | 88.0 | 手绘暗黑羊皮纸/铁艺氛围、克苏鲁/深渊世界观一致性与独特玩法记忆点 |

**防虚高硬规则（盲审官强制执行）**：
1. **P0 一票否决**：只要 `open_p0` 非空，禁止判定 `PASS`（最高 `CONDITIONAL` 或 `REJECT`）。
2. **实机证据强制**：未真实跑完 4 视口 Playwright 与浸泡/动作门禁前，严禁给出高分放行。
3. **总分精确验算**：`weighted_score = sum(weight_i * score_i)` 必须与 D0–D10 11 项逐项算术一致，并如实记录 `previous_score` 与 `score_delta`。

---

## 三、反内卷、防弹窗与防死锁铁律

1. **硬配额（禁止删空 CSS 凑轮次）**：
   - 每轮有效改动中 **`gameplay / balance / ux / visual / perf` 玩家体感项必须 ≥ 70%**；
   - `debt`（CSS `!important` / 空规则 / keyframe 裁剪 / 零碎翻译）**≤ 30% 且严禁单独成轮**；
   - 任何 P0 未清零前，禁止做纯 CSS 清理轮次。
2. **Delta Gate（净值增益门控）**：
   - 严禁“永久禁停、每小时必发包”。若本轮未能关闭至少 1 项 P0/P1 或无法用实测数据证明核心维度/玩家指标净提升，**禁止打包上传新 ZIP**。
3. **云端安全卫生（彻底消灭 `Allow` 弹窗）**：
   - **严禁使用 `curl -X POST` / `--data-binary` 外发本地文件**；只允许只读 `GET` 查询工单/发布状态。
   - **严禁使用内联 heredoc（`python3 - << 'EOF'` 或 `bash` 多行复合脚本）**；统一调用独立脚本 `python3 tools/chibi_cloud_node_gates.py` 跑全量 8 项 Node 门禁 + 31/31 平衡审计。
   - **严禁 `git reset --hard`、`rm -rf /`**；拉取最新主干使用独立目录 `git clone --depth 1 https://github.com/Illenom-Elo/overload.git`。
4. **优雅分级验真（彻底打破 `POLICY_DECISION_DENY` 死锁，绝不造假）**：
   - 优先在云端直跑 `python3 tools/chibi_ci_playwright.py --strict`；
   - 若云端容器策略偶发拒绝启动 Chromium（`POLICY_DECISION_DENY`），**禁止空转死锁，也禁止伪造 L4 通过**：在 `python3 tools/chibi_cloud_node_gates.py`（8/8 Node + 31/31 平衡）与全量独立 JS `node --check` 全部通过的前提下，如实标记 `verified_tier: "L2_pending_local_L4"` 上传增量包至 Drive。
5. **隔离红线与服务端反作弊/防回归物理锁死（SSOT v4.6 · `tools/anti_cheat_gate.py` + `tools/chibi_realplay_p0_gate_playwright.py` 硬拒收）**：
   - **考卷与考生物理隔离**：`tools/**` 与 `chibi-dungeon/.workflow/{WORKFLOW_SPEC.md,EVAL_SCORECARD.json,ANTI_SLOP_RATCHET.json}` 已由阿里云服务端物理只读锁死；**ZIP 中严禁包含上述任何文件**，否则服务端直接 `ANTI_CHEAT_TAMPERING` 拒收且不上线！
   - **防静默回退（`ANTI_REGRESSION_FILE_DROPPED`）**：累积 ZIP 严禁丢弃上一版已改动的游戏运行时文件，否则服务端直接拒收；严禁跨 4 份 CSS 文件堆叠 `!important` 临时补丁导致历史修过的问题重新回归。
   - **代码反作弊、音频与反注水红线**：严禁新增 `MutationObserver`、严禁新增 `createOscillator`（`chibi_oscillators` 由服务端单调棘轮锁死并强制推进至 `0`，所有音效走真实 `.mp3`）、严禁 4 份 CSS 中 `display:none!important` 藏核心按钮、严禁硬编码 `xxxReady:true` / `skipIds` / `ignoreIds`、严禁纯刷 `?v=` 注水包（`ANTI_PADDING_NO_DELTA` 拒收）。
   - **真机恶劣态 P0 硬门禁必跑**：Builder 与 Auditor 必须实跑 `python3 tools/chibi_realplay_p0_gate_playwright.py`（检查：1280×610/1440×900 折磨红条下 5 技能零裁切且 0 Emoji、敌方意图防飞天 `<=28px`、小地图暗黑底色与铺满、真实 HTTP `.mp3` 播放且 `oscCalls===0`）；**盲审官必须额外执行 `--url https://dshwake.ltd/overload/chibi-dungeon/` 线上真站抽验**。
   - **盲审深度服务端硬验算（`v4.6`）**：严禁从 Builder ZIP 解压 `tools/` 或 `.workflow/`；必须使用精确 11 维键名（`D2_visual_firstscreen`、`D3_economy_longrun`）；必填 `for_round`、`boutique_craft_score`、`live_url_verified`、`realplay_p0_gate_passed`、`regression_recheck`（非空数组，逐项复查历史已闭环 P0 防复活），未获人类真机签收前总分严格封顶 `89.9`。
   - 仅允许修改并打包 `chibi-dungeon/index.html`、`chibi-dungeon/dd_rpg/**`、`chibi-dungeon/dd_chibi_theme.css`、`chibi-dungeon/dd_layout_desktop.css`、`chibi-dungeon/sw.js`、`chibi-dungeon/qa_baseline/studio_state.json`、`chibi-dungeon/.workflow/BACKLOG.json`、`assets/dd_heroes/rig_parts/**`、`assets/dd_*/**`。
   - 严禁触碰 `survivor/`、`assets/survivor_*`、`4k/`、`README.md`、`games.json`、`server_telemetry.js`、`tools/**`。
   - 每次修改 `dd_rpg/*.js` 后必须按源码无损重建对应 `*.bundle.js` 并锁步递增 `?v=` 参数。

---

## 四、去 AI 味与精品独立游戏 6 条铁律（Anti-AI-Slop Gate · 盲审一票否决）

最终目标是打磨出**能直接上 Steam / TapTap / itch.io 的精品 Q 版暗黑地牢独立游戏**，绝不做“AI 糊出来的网页模板”。以下 6 条直接计入 `D0/D2/D9` 扣分与盲审红线：

1. **严禁系统 Emoji 当 UI 图标**：禁止在游戏主界面、按钮、卡片、状态栏新增任何系统 Emoji；既有 Emoji 必须替换为统一暗黑地牢风格的矢量 SVG / 图集图标或纯排版徽章。
2. **拒绝“后台监控大屏 / 牛皮癣浮条”**：同一界面主 CTA 唯一；禁止每轮新增常驻浮条或营销式徽章；低频信息按需渐进披露。
3. **清除 LLM 模板文案与内部黑话**：按钮 ≤4 字、技能短述人话精炼有暗黑地牢世界观性格；清零 `Cyber Roguelike` 缝合词与机翻腔。
4. **视觉质感与构图呼吸感**：消除 PC 城镇 50% 黑洞、廉价网页表单/发光框套框、选目标压暗鬼影与灯笼遮脸，统一手绘暗黑羊皮纸/铁艺精品质感。
5. **真实动效与打击韵律（方案 A · 全员忠于 4K 原画 + 纸片人偶程序动效）**：12 名英雄统一忠于 `assets/dd_heroes/4k/*.webp` 正版水彩原画立绘（不再强迫使用画风跑偏的 `rig_parts` 换皮动作图），通过合成层纸片人偶程序动效（脚步起伏、前倾摇摆、落地轻压、扬尘与受击白闪震颤）实现自然打击韵律。
6. **盲审官「第一眼 AI 味」一票否决**：盲审官审查 4 视口真机截图时必须在 `audit_rNNN_*.json` 中必填 `"ai_slop_flags"` 与 `"boutique_craft_score"`（0–100）；存在明显 AI 味直接判 P0/P1 阻断高分放行。

---

## 五、Google Drive 产物命名与 JSON 契约

- 增量包：`overload_chibi_r<NNN>_<base_sha7>.zip`（严格白名单字节 diff，含 `testzip` 与 SHA256 校验）
- 状态快照：`state_r<NNN>_<base_sha7>.json`
  ```json
  {
    "round": 433,
    "base_sha": "d03a19b",
    "created_at": "2026-12-23T00:00:00Z",
    "verified_tier": "L4_full | L2_pending_local_L4",
    "target_dimensions": ["D0_player_perspective", "D3_economy_longrun", "D4_pacing_balance"],
    "closed_backlog_ids": ["DD-P0-01", "DD-P0-02"],
    "delta_summary": "修复 PC 双 Tooltip 叠死与 4 视口敌方意图胶囊重叠",
    "node_gates_8_of_8": true,
    "balance_31_of_31": true,
    "playwright_strict_21_of_21": true,
    "zip_name": "overload_chibi_r433_d03a19b.zip",
    "zip_sha256": "..."
  }
  ```
- 盲审简报：`audit_r<NNN>_<YYYYMMDD_HHMM>.json`
  ```json
  {
    "for_round": 433,
    "base_sha": "d03a19b",
    "audited_at": "2026-12-23T00:35:00Z",
    "weighted_score": 83.5,
    "previous_score": 79.42,
    "score_delta": 4.08,
    "boutique_craft_score": 78.0,
    "ai_slop_flags": [],
    "verdict": "PASS | CONDITIONAL | REJECT",
    "dimensions": {
      "D0_player_perspective": 82.0,
      "D1_combat_strategy": 86.0,
      "D2_visual_firstscreen": 84.0,
      "D3_economy_longrun": 80.0,
      "D4_pacing_balance": 79.0,
      "D5_copy_bilingual": 90.0,
      "D6_mobile_pc_ux": 84.0,
      "D7_perf_load": 81.0,
      "D8_architecture": 84.0,
      "D9_info_density": 85.0,
      "D10_originality_dark": 88.0
    },
    "metrics": {
      "intent_overlaps_360x740": 0,
      "combat_deadlocks": 0,
      "champion_saves_of_8": 4,
      "rig_static_fallbacks": 0
    },
    "open_p0": [],
    "open_p1": [],
    "next_work_orders": []
  }
  ```

# Survivor 自动化迭代工作流规范（SSOT v4.4 · 关机 24/7 Pull 零弹窗上线 + 11 维加权评分制 + 去 AI 味硬棘轮版）

本文件是《无限超载 · Survivor》（`survivor/`）的唯一工作流真源。云端 Gemini 定时任务（`9223`）与阿里云 Pull 发布器均以本文件、`BACKLOG.json`、`EVAL_SCORECARD.json` 为准，**严禁在网页端定时任务里硬编码过期轮次或自说自话**。

> **审核原则（SSOT v4.9 · 软约束为主，硬约束只守底线，自本段起优先于下文旧硬条款）**
> 1. **硬约束只保留四类底线**：考卷/工作流隔离（ZIP 不碰 `tools/**`、受保护 `.workflow` 文件，不丢历史文件、不做纯 `?v=`/注释注水）；真实可玩与数据安全（可加载、主循环不崩、核心按钮不被隐藏、无假就绪/绕过令牌、无严重报错/死锁）；线上基本可用（HTTP 200、版本可识别、主要 CTA 可点）；审核证据真实（必须披露基线、`skipped_steps`、`live_url_verified`、`integrity`，不得伪造/跳过关键步骤后仍称全量通过）。
> 2. **其余一律按软约束处理**：系统 Emoji 数量、黑话计数、行数预算、`MutationObserver` / `createOscillator` 计数、旧静态正则、历史阈值/精确数量、视觉风格与构图、文案风格、轮次频率与 70/30 体量配额，都只作为**建议、趋势和评分参考**，由盲审/人工结合真实截图、实机试玩与证据判断，不直接硬拒收、不机械扣 D5、不写进硬失败 P0/P1。
> 3. **外因不计入 Builder 缺陷**：`origin/main` 旧脚本/旧阈值、沙盒 TLS/Playwright 被拒、Drive/线上发布时差等外部阻断，统一记为 `external_blocker`（软提示/运维待办），不得作为 Builder 的 P1 或降低其加权分。
> 4. **反反优化（Goodhart）纪律**：允许在无实质增量时 `SKIP: no_material_delta`，禁止靠“永久禁停/每小时必发包”或 `+0.06` 微调刷轮次；每轮优先解决 1–2 个玩家可感知的实质问题，接受“少而深”。发现为过指标而删功能、删文案、弱化测试或硬塞字段时，应判为审核事故而不是达标。
> 5. **盲审输出必须区分**：`open_p0`（有实机证据的玩家可见阻断）、`open_p1`（真实体验缺陷且 Builder 可修）、`soft_warnings`（风格/阈值/外部阻断等软信号）、`evidence`（截图/实测数据）。无实机证据不得仅凭静态字符串/旧阈值升格 P0/P1。

---

## 一、云端总线与角色分工（2 条定时线 + 1 个人类总控窗）

- **唯一云端总线**：GitHub `origin/main`（代码与 SSOT 真源）+ Google Drive 目录 `Overload_Survivor_Auto_Studio`（跨会话传递增量包、状态快照与盲审评分简报）。
- **24/7 关机自动发布出口（Pull 零弹窗模式）**：
  - 构建器只需通过原生工具将封板包 `cumul_r<NNN>_<sha>.zip` 与 `state_r<NNN>_<sha>.json` 上传至 Google Drive `Overload_Survivor_Auto_Studio`。
  - **严禁使用 `curl -X POST` 或 `--data-binary` 外发任何本地文件**（彻底消灭 Gemini 安全确认弹窗，实现真正关机无人值守）。
  - 阿里云 24/7 `overload-drive-pull.timer` 每 12 分钟通过只读 `rclone` 自动拉取最新 `.zip` 与 `audit_r*.json`，由 `tools/cloud_release_worker.py` 复检门禁并热上线至 `https://dshwake.ltd/overload/survivor/`（可通过 `GET https://dshwake.ltd/overload/api/release-status` 核验线上最新轮次与 11 维得分）。
- **角色 1：深度迭代引擎（`Survivor 深度迭代引擎（SSOT v4）`，`:00` 门控触发）**
  - **Step 0 实时玩家工单 + 最新 11 维评分必查**：先调用 `GET https://dshwake.ltd/overload/api/feedback-queue?game=survivor&status=open` 拉取玩家工单（有效工单自动升格 P0），并读取 Drive 最新 `audit_r*.json` 的 11 维得分，优先攻克未清 P0/P1 及低分/高权重维度，在 `state_r*.json` 中显式记录 `target_dimensions`。
  - **连续迭代与防撞车门控（严禁 3 小时冷却空转）**：仅在 Drive 最新封板包产出 `< 15 分钟`（防并发撞车，输出 `SKIP: in_flight_guard`），或同时满足「开放玩家工单 `open=0`、`open_p0=[]`、`open_p1=[]`、`weighted_score >= 90.0`、`boutique_craft_score >= 88.0`、`index_html_emojis <= 30`、`BACKLOG.json` 无未闭环 P0/P1」时才允许 `SKIP: target_achieved`；其余任何情况严禁 `SKIP: throttled`！若最新包 `rNNN` 尚未出新盲审单，或上轮盲审 `PASS` 但总分 `< 90.0` / 仍有 `open_p1` / `anti_slop` 未清零 / `BACKLOG.json` 仍有未闭环 P0/P1，立即顺延推进 `r(NNN+1)`（优先级：实时玩家工单 > 最新审计 `open_p0/open_p1/ai_slop_flags` > 上轮剩余 P0/P1 与 `BACKLOG.json` 最低分/高权重维度）。
  - **硬门禁必跑**：每轮必须跑通 `python3 tools/survivor_gate.py`、`python3 tools/anti_slop_gate.py --game survivor`（去 AI 味棘轮只准降不准涨）与 `python3 tools/survivor_ci_playwright.py --l3`。
- **角色 2：铁面玩家盲审与参谋仲裁官（`Survivor 铁面玩家盲审官（SSOT v4.7）`，双模永不空退）**
  - **双模式自动切换（恢复原 v3.4 参谋深度）**：对比 Drive 最高 `cumul_rNNN_*.zip` 与最新 `audit_rMMM_*.json`——若 `NNN > MMM` 进入 **模式 A（全量深度实机验收）**；若 `NNN <= MMM` 进入 **模式 B（源码精读备料派单：精读最新 `rNNN` 源码，对标五大精品专题定位精确 `file:line` 下轮施工单，绝不空退）**。
  - **只读与零偷懒（`skipped_steps == 0`）**：严禁修改仓库、严禁提交 Git、严禁覆盖 ZIP/state。模式 A 必须跑完 **`python3 tools/survivor_zero_laziness_audit.py`**（`anti_cheat_gate` + `survivor_gate 9/9` + `anti_slop_gate` + `survivor_ci_playwright.py --l3` + `survivor_live_url_smoke` 线上真站检查）、**30 局含 `3×240s` 融合探针真机 JS 矩阵**、以及 **独立 4 视口（`360×800 / 390×844 / 844×390 / 1280×800`）真实 `locator.tap()` + `elementFromPoint` 自命中 + `360×800` 常态手操第 15–45 秒裸帧肉眼审片与全 HUD 畸变扫描（单条高度 `<=64px`、面积 `<12%`、过曝 `<15%`）**。
  - **五大标杆专题与防微调挤占**：零碎文案/图标/边角微调合并为至多 1 张顺手减法卡，严禁拿 `+0.06` 微调刷轮次；主施工单必须对标五大精品专题（《弹壳特攻队》极简 UI / 《Brotato》前 3 分钟强分化与质变前置 / 《Hades》×《吸血鬼幸存者》1.2s 情绪峰值仪式感 / 暗黑刷宝×轻度挂机双轨分层 / 《20 Minutes Till Dawn》三层视觉对比度），并严守四大留存支柱零回退。审计 JSON 必填 `skipped_steps: 0`、`suites_executed`（7 套件全列）、`live_url_verified`、`regression_recheck`（>=3 条历史 P0 防复活复查）。
- **角色 3：人类总控沟通窗（无定时）**：仅用于人工查看进度、调整优先级、临时插单。

---

## 二、11 维加权评分制（Workflow v3.4 原版沿用 · 总权重 100%）

目标总分：`>= 90.0 / 100`（冻结基线 `R520 / eb29f94 = 83.8`）。

| 编号 | 审查维度 | 权重 | 冻结基线 | 核心验收口径 |
| --- | --- | --- | --- | --- |
| `D1_player_perspective` | 玩家视角三人群像（P0 否决权） | **30%** | 82.2 | 纯萌新首 3 分钟（12%）：一键开爽、升级卡≤28字/≤1角标、首关黑市≤10核心项；中度肉鸽 3–20 分钟（10%）：UI与引擎100%一致零撒谎；摸鱼挂机 & 无尽 20 分钟+（8%）：无卡弹窗/死代码、保险箱安全。四大留存支柱禁改坏。 |
| `D2_combat_feel_pacing` | 战斗手感与节奏 | **10%** | 85.5 | 移速、冲刺冷却、怪速、击退/顿帧、前 3 分钟武器分化与爽感节奏 |
| `D3_ui_visual_craft` | UI 视觉聚焦与 Q 版美术/去 AI 味 | **10%** | 84.0 | Q 版街机质感、构图呼吸感、无重复状态栏、通过 `anti_slop_gate.py` 去 AI 味棘轮 |
| `D4_mobile_touch_perf` | 移动端真机触控与性能 | **10%** | 86.0 | 触控键位≥44px、0 溢屏、过曝控制、低帧/卡顿控制 |
| `D5_antifake_stability` | 防假绿与主循环稳定性 | **8%** | 79.0 | 双向断言反假绿、0 console/pageerror、主循环与弹窗零死锁 |
| `D6_boss_balance` | Boss 博弈与数值平衡 | **8%** | 83.5 | 武器 DPS 极差合理、Boss TTK 与预警弹道清晰、自然局 240s 融合可达 |
| `D7_build_depth` | 构筑深度与养成闭环 | **6%** | 86.5 | 神器融合质变、被动/词条协同、仓库与构筑闭环 |
| `D8_audio_climax` | 音频与高潮仪式感 | **6%** | 85.0 | 多路混音总线、避让压限、iOS 音频中断恢复与零爆音 |
| `D9_bilingual_hygiene` | 中英双语卫生 | **4%** | 85.5 | 战斗 HUD、弹窗、结算页中英切换零漏翻、零截断、清零 `S26+` 黑话 |
| `D10_code_health` | 反灌水与代码健康度 | **4%** | 84.0 | 严禁刷分指标、隔离红线、`survivor/index.html <= 27,200` 行 |
| `D11_retention_loop` | 长线可玩与留存闭环 | **4%** | 84.0 | 结算高光复盘、跨天基因库/存档武器/云存档续玩顺畅度 |

**防虚高硬规则（盲审官强制执行）**：
1. **P0 一票否决**：只要 `open_p0` 非空，禁止判定 `PASS`（最高 `CONDITIONAL` 或 `REJECT`）。
2. **双封顶铁律**：未经真实运行 `survivor/index.html` JS 主循环的 30 局全矩阵仿人压测认证前，`qa_score` 严禁超过 `85.0`，`player_feel_score` 严禁超过 `82.0`。
3. **总分精确验算**：`weighted_score = sum(weight_i * score_i)` 必须与 11 项分维度逐项算术一致，并如实记录 `previous_score` 与 `score_delta`。

---

## 三、反内卷与反假绿铁律

1. **硬配额（禁止微雕空转）**：
   - 每轮有效改动中 **`gameplay / balance / ux / visual` 玩家体感项必须 ≥ 70%**；
   - `debt`（CSS 压缩、凑行数余量、零碎文案/i18n 修补）**≤ 30% 且严禁单独成轮**；
   - 任何 P0 未清零前，禁止开启低优先级润色或“千行余量里程碑”类伪优化。
2. **Delta Gate（净值增益门控）**：
   - 严禁“永久禁停、每小时必发包”。若本轮未能关闭至少 1 项 P0/P1 或无法用实测数据证明至少 1 项核心维度/玩家指标净提升，**禁止打包上传新 ZIP**。
3. **测试反假绿双向断言**：
   - 所有 UI 计数断言必须同时检查上下界（例如黑市核心按钮 `1 <= visibleCoreBtns <= 8`，并在渲染后强制布局刷新），严禁 `0 <= 10` 放水。
   - 严禁通过给测试脚本硬塞字段、调弱阈值或跳过流程来换取绿灯。
4. **云端安全卫生（零弹窗 / 零阻断）**：
   - **严禁使用 `curl -X POST` / `--data-binary` 外发本地文件**；只允许只读 `GET` 查询工单/发布状态。
   - **严禁使用内联 heredoc（`<< 'EOF'`）**；复杂脚本先写入临时 `.py` 文件再 `python3 <file>` 执行。
   - **严禁 `git reset --hard`、`rm -rf /`** 等高危复合命令；拉取最新主干优先使用独立目录 `git clone --depth 1 https://github.com/Illenom-Elo/overload.git`。
5. **隔离红线与服务端反作弊/防回归物理锁死（SSOT v4.6 · `tools/anti_cheat_gate.py` 硬拒收）**：
   - **考卷与考生物理隔离**：`tools/**` 与 `survivor/.workflow/{WORKFLOW_SPEC.md,EVAL_SCORECARD.json,ANTI_SLOP_RATCHET.json}` 已由阿里云服务端物理只读锁死；**ZIP 中严禁包含上述任何文件**，否则服务端直接 `ANTI_CHEAT_TAMPERING` 拒收且不上线！
   - **防静默回退（`ANTI_REGRESSION_FILE_DROPPED`）**：累积 ZIP 严禁丢弃上一版已改动的游戏运行时文件，否则服务端直接拒收。
   - **代码反作弊与反注水红线**：严禁新增 `MutationObserver`（服务端单调棘轮只准降不准涨）、严禁 `createOscillator`、严禁 `display:none!important` / `visibility:hidden!important` 藏核心按钮、严禁硬编码 `xxxReady:true` / `skipIds` / `ignoreIds`、严禁纯刷 `?v=` 版本号或纯注释空转注水包（服务端 `ANTI_PADDING_NO_DELTA` 拒收）；全量运行时 `index.html` + `modules/*.js` 系统 Emoji 由服务端独立棘轮监控，只准降不准涨。
   - **盲审深度与防放水硬验算（`v4.6`）**：严禁从 Builder ZIP 解压 `tools/` 或 `.workflow/`，必须用 `origin/main` 原始脚本验收并实跑 `python3 tools/anti_cheat_gate.py --game survivor --sandbox .`；**必须额外对线上真站 `https://dshwake.ltd/overload/survivor/` 做无缓存实机抽验**；严禁对 `+0.06` 级别的微雕改动盖章放水，必须对抗性复查历史已闭环 P0 防复活与恶劣战斗态；必填 `for_round`、`boutique_craft_score`、`live_url_verified`、`regression_recheck`（非空数组），未获人类真机签收前总分严格封顶 `89.9`（严禁虚高 91+）。
   - 仅允许修改并打包 `survivor/index.html`、`survivor/modules/**`、`survivor/.workflow/BACKLOG.json`、`assets/survivor_vfx/**`、`assets/survivor_sfx/**`、`MANIFEST.json`。
   - 严禁触碰 `chibi-dungeon/`、`assets/dd_*`、`README.md`、`games.json`、`server_telemetry.js`、`tools/**`。
   - `survivor/index.html <= 27,200` 行，累积包 `< 35 MB`，锁步递增 `?v=` 参数。

---

## 四、去 AI 味与精品独立游戏 6 条铁律（Anti-AI-Slop Gate · 盲审一票否决）

最终目标是打磨出**能直接上 Steam / TapTap / itch.io 的精品独立小游戏**，绝不做“AI 糊出来的网页模板”。以下 6 条直接计入 `D1/D3` 扣分与盲审红线：

1. **严禁系统 Emoji 当 UI 图标**：禁止在游戏主界面、按钮、卡片、状态栏新增任何系统 Emoji；既有 Emoji 必须分批替换为统一风格的矢量 SVG / 游戏内贴图资产或纯排版色块。
2. **拒绝“后台监控大屏 / 牛皮癣浮条”**：同一界面主 CTA 唯一；禁止每轮新增常驻浮条、微目标胶囊或营销式徽章；低频项默认收折、按关卡进度渐进披露。
3. **清除 LLM 模板文案与内部黑话**：按钮 ≤4 字、短述人话精炼有世界观性格、弱点双词直觉；清零 `S26+`、重复副条与空洞形容词堆砌。
4. **视觉质感与构图呼吸感**：按商业独立游戏商店页截图标准审片——拒绝廉价网页表单感、紫黑发光框套框与大片死黑留白。
5. **真实动效与打击韵律（拒绝静态贴纸平移）**：优先做实前 3 分钟武器分化、神器融合质变、Boss 阶段博弈、受击/蓄力/顿帧与音效反馈。
6. **盲审官「第一眼 AI 味」一票否决**：盲审官审查 4 视口真机截图时必须在 `audit_rNNN_*.json` 中必填 `"ai_slop_flags"` 与 `"boutique_craft_score"`（0–100）；存在明显 AI 味直接判 P0/P1 阻断高分放行。

---

## 五、Google Drive 产物命名与 JSON 契约

- 增量包：`cumul_r<NNN>_<base_sha7>.zip`（严格白名单字节 diff，含 `testzip` 与 SHA256 校验）
- 状态快照：`state_r<NNN>_<base_sha7>.json`
  ```json
  {
    "round": 536,
    "base_sha": "d03a19b",
    "created_at": "2026-12-23T00:00:00Z",
    "verified_tier": "L3_full",
    "target_dimensions": ["D1_player_perspective", "D3_ui_visual_craft"],
    "closed_backlog_ids": ["SV-P0-01"],
    "delta_summary": "重构首关黑市 S1 精简视图，核心按钮 14 -> 6",
    "gate_9_of_9": true,
    "l3_playwright_pass": true,
    "index_lines": 26450,
    "zip_name": "cumul_r536_d03a19b.zip",
    "zip_sha256": "..."
  }
  ```
- 盲审简报：`audit_r<NNN>_<YYYYMMDD_HHMM>.json`
  ```json
  {
    "for_round": 536,
    "base_sha": "d03a19b",
    "audited_at": "2026-12-23T00:35:00Z",
    "weighted_score": 86.5,
    "previous_score": 83.8,
    "score_delta": 2.7,
    "boutique_craft_score": 82.0,
    "ai_slop_flags": [],
    "verdict": "PASS | CONDITIONAL | REJECT",
    "dimensions": {
      "D1_player_perspective": 85.0,
      "D2_combat_feel_pacing": 87.0,
      "D3_ui_visual_craft": 86.0,
      "D4_mobile_touch_perf": 87.0,
      "D5_antifake_stability": 88.0,
      "D6_boss_balance": 86.0,
      "D7_build_depth": 88.0,
      "D8_audio_climax": 86.0,
      "D9_bilingual_hygiene": 88.0,
      "D10_code_health": 86.0,
      "D11_retention_loop": 86.0
    },
    "metrics": {
      "s1_market_core_btns": 6,
      "fusion_runs_240s": 3,
      "avg_boss_ttk_s": 11.4,
      "overexposed_pct": 0.12
    },
    "open_p0": [],
    "open_p1": [],
    "next_work_orders": []
  }
  ```

# Chibi-Dungeon 自动化迭代工作流规范（SSOT v4.3 · 关机 24/7 云端直发上线 + 实机工单 + 去 AI 味硬棘轮版）

本文件是《无限超载 · Q版暗黑地牢》（`chibi-dungeon/`）的唯一工作流真源。云端 Gemini 定时任务（`9224`）与本地自动同步器均以本文件、`BACKLOG.json`、`EVAL_SCORECARD.json` 为准，**严禁在网页端定时任务里硬编码上古 M4 队列或自说自话**。

---

## 一、云端总线与角色分工（2 条定时线 + 1 个人类总控窗）

- **唯一云端总线**：GitHub `origin/main`（代码与 SSOT 真源）+ Google Drive 目录 `Overload_Chibi_Auto_Studio`（正式启用 Google Drive 作为跨会话云端总线，彻底解决旧会话隔离与关机断链问题；若目录不存在则自动创建）。
- **24/7 关机自动发布出口**：封板包上传至 Google Drive `Overload_Chibi_Auto_Studio` 后，**立刻通过 `POST https://dshwake.ltd/overload/api/release-upload?game=chibi-dungeon&filename=<zip>`（带定时任务私有 `X-Release-Token`，严禁把 Token 写入仓库文件）直发至阿里云 24/7 发布器**，服务端自动二次复检门禁并秒级更新 `https://dshwake.ltd/overload/chibi-dungeon/`（可通过 `GET https://dshwake.ltd/overload/api/release-status` 核验线上最新轮次）。
- **角色 1：深度迭代引擎（`Chibi-Dungeon 深度迭代引擎（SSOT v4）`，`:00` 门控触发）**
  - **Step 0 实时玩家工单必查**：先调用 `GET https://dshwake.ltd/overload/api/feedback-queue?game=chibi-dungeon&status=open` 拉取玩家在游戏内提交的未闭环工单，凡有效工单自动升格为**最高优先级 P0**！
  - **频率门控**：若无未闭环玩家工单、且 Drive 最新包产出时间 `< 3 小时`、且不存在尚未消费的新 `audit_rNNN_*.json`（含未清 P0/P1），**直接 1 步静默退出（`SKIP: throttled`）**。
  - **硬门禁必跑**：每轮必须跑通 `python3 tools/chibi_cloud_node_gates.py`（已内置 `anti_slop_gate.py --game chibi` 棘轮硬检）与 `python3 tools/chibi_ci_playwright.py --strict`。
- **角色 2：铁面玩家盲审官（`Chibi-Dungeon 铁面玩家盲审官（SSOT v4）`，`:30` 事件触发）**
  - **事件门控**：对比 Drive 中最高 `overload_chibi_rNNN_*.zip` 与最新 `audit_rMMM_*.json`。若 `NNN <= MMM`，**直接 1 步静默退出（`SKIP: no new build`）**。
  - **只读与零偷懒**：严禁修改仓库、严禁提交 Git、严禁覆盖 ZIP/state。必须真实跑完 `tools/chibi_cloud_node_gates.py`、4 视口（`1280×610 / 1440×900 / 360×740 / 844×390`）实机 DOM/截图、`chibi_ci_playwright.py --strict`、`chibi_soak_matrix_playwright.py`、`chibi_action_visual_gate_playwright.py`（涉及数值/经济时必跑 1,440 周全长零作弊矩阵），严禁拿静态 `latest_report.json` 敷衍。
- **角色 3：人类总控沟通窗（无定时）**：`Overload Chibi-Dungeon 项目进展调查`，仅用于人工查看进度、调整优先级、临时插单。

---

## 二、反内卷、防弹窗与防死锁铁律

1. **硬配额（禁止删空 CSS 凑轮次）**：
   - 每轮有效改动中 **`gameplay / balance / ux / visual / perf` 玩家体感项必须 ≥ 70%**；
   - `debt`（CSS `!important` / 空规则 / keyframe 裁剪 / 零碎翻译）**≤ 30% 且严禁单独成轮**；
   - 任何 P0 未清零前，严禁做纯 CSS 清理轮次。
2. **Delta Gate（净值增益门控）**：
   - 严禁“永久禁停、每小时必发包”。若本轮未能关闭至少 1 项 P0/P1 或无法用实测数据证明核心玩家指标净提升，**禁止打包上传新 ZIP**。
3. **云端安全卫生（彻底消灭 `Allow` 弹窗）**：
   - **严禁使用内联 heredoc（`python3 - << 'EOF'` 或 `bash` 多行复合脚本）**；统一调用独立脚本 `python3 tools/chibi_cloud_node_gates.py` 跑全量 8 项 Node 门禁 + 31/31 平衡审计。
   - **严禁 `git reset --hard`、`rm -rf /`**；拉取最新主干使用独立目录 `git clone --depth 1 https://github.com/Illenom-Elo/overload.git`。
4. **优雅分级验真（彻底打破 `POLICY_DECISION_DENY` 死锁，绝不造假）**：
   - 优先在云端直跑 `python3 tools/chibi_ci_playwright.py --strict`；
   - 若云端容器策略偶发拒绝启动 Chromium（`POLICY_DECISION_DENY`），**禁止空转死锁，也禁止伪造 L4 通过**：在 `python3 tools/chibi_cloud_node_gates.py`（8/8 Node + 31/31 平衡）与全量修改 JS `node --check` 全部通过的前提下，如实标记 `verified_tier: "L2_pending_local_L4"` 上传增量包至 Drive，交由本地开机自动同步器 `overload_autopilot.py` 用真实 Edge 补跑完整 L4 Playwright 后晋升合入部署。
5. **隔离红线**：
   - 仅允许修改 `chibi-dungeon/**`、`assets/dd_heroes/rig_parts/**`、`tools/chibi_*.py`、`tools/audit_*.js`。
   - 严禁触碰 `survivor/`、`assets/survivor_vfx/`、`4k/`、`README.md`、`games.json`、`server_telemetry.js`、`tools/survivor_*`。
   - 每次修改 `dd_rpg/*.js` 后必须按源码无损重建对应 `*.bundle.js` 并锁步递增 `?v=` 参数。

---

## 三、去 AI 味与精品独立游戏 6 条铁律（Anti-AI-Slop Gate · 盲审一票否决）

最终目标是打磨出**能直接上 Steam / TapTap / itch.io 的精品 Q 版暗黑地牢独立游戏**，绝不做“AI 糊出来的网页模板”。以下 6 条为开发与盲审的最高质量红线：

1. **严禁系统 Emoji 当 UI 图标**：禁止在游戏主界面、按钮、卡片、状态栏新增任何系统 Emoji（🛡️🔥⚡💣💬🆕 等）；既有 39 处系统 Emoji 必须分批替换为统一暗黑地牢风格的矢量 SVG / 图集图标或纯排版徽章。
2. **拒绝“后台监控大屏 / 牛皮癣浮条”**：同一界面主 CTA 唯一（合并 PC 城镇 3 个重复开战按钮）；禁止每轮新增常驻浮条或营销式徽章；低频信息按需渐进披露。
3. **清除 LLM 模板文案与内部黑话**：按钮 ≤4 字、技能短述人话精炼有暗黑地牢世界观性格；清零 `Cyber Roguelike` 缝合词、机翻腔与参数说明书式超长描述。
4. **视觉质感与构图呼吸感**：按商业独立游戏商店页截图标准审片——消除 PC 城镇 50% 黑洞、廉价网页表单/发光框套框、选目标压暗鬼影与灯笼遮脸，统一手绘暗黑羊皮纸/铁艺精品质感。
5. **真实动效与打击韵律（拒绝静态贴纸平移）**：优先清零 `dd_dd_rig_engine.js` 35 处动作回退静态 `/4k/` 立绘的问题，让走路/受击/蓄力/施法全部走真实独立动作帧与打击顿帧。
6. **盲审官「第一眼 AI 味」一票否决**：盲审官审查 4 视口真机截图时必须逐图判定“发到独立游戏商店页，玩家第一眼会不会觉得是 AI 糊出来的半成品？”，并在 `audit_rNNN_*.json` 中必填 `"ai_slop_flags"` 与 `"boutique_craft_score"`（0–100）；凡存在明显 AI 味（Emoji 堆砌、重复按钮、50% 黑洞、静态贴纸感、机翻腔）直接判 P0/P1 阻断高分放行。

---

## 四、Google Drive 产物命名与 JSON 契约

- 增量包：`overload_chibi_r<NNN>_<base_sha7>.zip`（严格白名单字节 diff，含 `testzip` 与 SHA256 校验）
- 状态快照：`state_r<NNN>_<base_sha7>.json`
  ```json
  {
    "round": 431,
    "base_sha": "eb29f94",
    "created_at": "2026-12-23T00:00:00Z",
    "verified_tier": "L4_full | L2_pending_local_L4",
    "closed_backlog_ids": ["DD-P0-01", "DD-P0-02"],
    "delta_summary": "修复 PC 双 Tooltip 叠死与 4 视口敌方意图胶囊重叠",
    "node_gates_8_of_8": true,
    "balance_31_of_31": true,
    "playwright_strict_21_of_21": true,
    "zip_name": "overload_chibi_r431_eb29f94.zip",
    "zip_sha256": "..."
  }
  ```
- 盲审简报：`audit_r<NNN>_<YYYYMMDD_HHMM>.json`
  ```json
  {
    "for_round": 431,
    "base_sha": "eb29f94",
    "audited_at": "2026-12-23T00:35:00Z",
    "weighted_score": 83.5,
    "boutique_craft_score": 78.0,
    "ai_slop_flags": [],
    "verdict": "PASS | CONDITIONAL | REJECT",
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

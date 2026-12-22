# Survivor 自动化迭代工作流规范（SSOT v4.3 · 关机 24/7 云端直发上线 + 实机工单 + 去 AI 味硬棘轮版）

本文件是《无限超载 · Survivor》（`survivor/`）的唯一工作流真源。云端 Gemini 定时任务（`9223`）与本地自动同步器均以本文件、`BACKLOG.json`、`EVAL_SCORECARD.json` 为准，**严禁在网页端定时任务里硬编码过期轮次或自说自话**。

---

## 一、云端总线与角色分工（2 条定时线 + 1 个人类总控窗）

- **唯一云端总线**：GitHub `origin/main`（代码与 SSOT 真源）+ Google Drive 目录 `Overload_Survivor_Auto_Studio`（跨会话传递增量包、状态快照与盲审简报）。
- **24/7 关机自动发布出口**：封板包上传至 Google Drive `Overload_Survivor_Auto_Studio` 后，**立刻通过 `POST https://dshwake.ltd/overload/api/release-upload?game=survivor&filename=<zip>`（带定时任务私有 `X-Release-Token`，严禁把 Token 写入仓库文件）直发至阿里云 24/7 发布器**，服务端自动二次复检门禁并秒级更新 `https://dshwake.ltd/overload/survivor/`（可通过 `GET https://dshwake.ltd/overload/api/release-status` 核验线上最新轮次）。
- **角色 1：深度迭代引擎（`Survivor 深度迭代引擎（SSOT v4）`，`:00` 门控触发）**
  - **Step 0 实时玩家工单必查**：先调用 `GET https://dshwake.ltd/overload/api/feedback-queue?game=survivor&status=open` 拉取玩家在游戏内提交的未闭环工单，凡有效工单自动升格为**最高优先级 P0**！
  - **频率门控**：若无未闭环玩家工单、且 Drive 最新封板包产出时间 `< 3 小时`、且不存在尚未消费的新 `audit_rNNN_*.json`（含未清 P0/P1），**直接 1 步静默退出（`SKIP: throttled`）**。
  - **硬门禁必跑**：每轮必须跑通 `python3 tools/survivor_gate.py`、`python3 tools/anti_slop_gate.py --game survivor`（去 AI 味棘轮只准降不准涨）与 `python3 tools/survivor_ci_playwright.py --l3`。
- **角色 2：铁面玩家盲审官（`Survivor 铁面玩家盲审官（SSOT v4）`，`:30` 事件触发）**
  - **事件门控**：对比 Drive 中最高 `cumul_rNNN_*.zip` 与最新 `audit_rMMM_*.json`。若 `NNN <= MMM`，**直接 1 步静默退出（`SKIP: no new build`）**。
  - **只读与铁面**：严禁修改仓库、严禁提交 Git、严禁覆盖 ZIP/state。必须真实跑完 `survivor_gate.py`、`survivor_ci_playwright.py --l3`、4 视口（`360×800 / 390×844 / 844×390 / 1280×800`）真机 DOM 探针与截图肉眼审片、以及 30 局真实循环矩阵；按 30% 玩家视角最高权重（P0 一票否决）客观打分，绝不虚高护短。
- **角色 3：人类总控沟通窗（无定时）**：仅用于人工查看进度、调整优先级、临时插单。

---

## 二、反内卷与反假绿铁律

1. **硬配额（禁止微雕空转）**：
   - 每轮有效改动中 **`gameplay / balance / ux / visual` 玩家体感项必须 ≥ 70%**；
   - `debt`（CSS 压缩、凑行数余量、零碎文案/i18n 修补）**≤ 30% 且严禁单独成轮**；
   - 任何 P0 未清零前，禁止开启低优先级润色或“千行余量里程碑”类伪优化。
2. **Delta Gate（净值增益门控）**：
   - 严禁“永久禁停、每小时必发包”。若本轮未能关闭至少 1 项 P0/P1 或无法用实测数据证明至少 1 项核心玩家指标净提升，**禁止打包上传新 ZIP**。
3. **测试反假绿双向断言**：
   - 所有 UI 计数断言必须同时检查上下界（例如黑市核心按钮 `1 <= visibleCoreBtns <= 8`，并在渲染后强制布局刷新），严禁 `0 <= 10` 放水。
   - 严禁通过给测试脚本硬塞字段、调弱阈值或跳过流程来换取绿灯。
4. **云端安全卫生（零弹窗 / 零阻断）**：
   - **严禁使用内联 heredoc（`<< 'EOF'`）**；复杂脚本先写入临时 `.py` 文件再 `python3 <file>` 执行。
   - **严禁 `git reset --hard`、`rm -rf /`** 等高危复合命令；拉取最新主干优先使用独立目录 `git clone --depth 1 https://github.com/Illenom-Elo/overload.git`。
5. **隔离红线**：
   - 仅允许修改 `survivor/**`、`assets/survivor_vfx/**`、`tools/survivor_*.py`。
   - 严禁触碰 `chibi-dungeon/`、`assets/dd_*`、`README.md`、`games.json`、`server_telemetry.js`、`tools/chibi_*`、`tools/gate.py`。
   - `survivor/index.html <= 27,200` 行，累积包 `< 35 MB`，锁步递增 `?v=` 参数。

---

## 三、去 AI 味与精品独立游戏 6 条铁律（Anti-AI-Slop Gate · 盲审一票否决）

最终目标是打磨出**能直接上 Steam / TapTap / itch.io 的精品独立小游戏**，绝不做“AI 糊出来的网页模板”。以下 6 条为开发与盲审的最高质量红线：

1. **严禁系统 Emoji 当 UI 图标**：禁止在游戏主界面、按钮、卡片、状态栏新增任何系统 Emoji（🛡️🔥⚡💬🆕✦ 等）；既有 Emoji 必须分批替换为统一风格的矢量 SVG / 游戏内贴图资产或纯排版色块。
2. **拒绝“后台监控大屏 / 牛皮癣浮条”**：同一界面主 CTA 唯一（严禁并存 2 个以上功能重复的开战/确认按钮）；禁止每轮新增常驻浮条、微目标胶囊或营销式徽章；低频项默认收折、按关卡进度渐进披露。
3. **清除 LLM 模板文案与内部黑话**：按钮 ≤4 字、短述人话精炼有世界观性格、弱点双词直觉；清零 `S26+`、重复副条与空洞形容词堆砌（如“毁天灭地”“高风险高回报”“神装保护”式自吹文案）。
4. **视觉质感与构图呼吸感**：按商业独立游戏商店页截图标准审片——拒绝廉价网页表单感、紫黑发光框套框与大片死黑留白，保持角色主体清晰、视觉主次焦点唯一。
5. **真实动效与打击韵律（拒绝静态贴纸平移）**：优先做实前 3 分钟武器分化、神器融合质变、Boss 阶段博弈、受击/蓄力/顿帧与音效反馈，绝不靠堆砌静态数值条伪装爽感。
6. **盲审官「第一眼 AI 味」一票否决**：盲审官审查 4 视口真机截图时必须逐图判定“发到独立游戏商店页，玩家第一眼会不会觉得是 AI 糊出来的半成品？”，并在 `audit_rNNN_*.json` 中必填 `"ai_slop_flags"` 与 `"boutique_craft_score"`（0–100）；凡存在明显 AI 味（Emoji 堆砌、重复按钮、牛皮癣浮条、框套框、机翻腔、纸片感）直接判 P0/P1 阻断高分放行。

---

## 四、Google Drive 产物命名与 JSON 契约

- 增量包：`cumul_r<NNN>_<base_sha7>.zip`（严格白名单字节 diff，含 `testzip` 与 SHA256 校验）
- 状态快照：`state_r<NNN>_<base_sha7>.json`
  ```json
  {
    "round": 535,
    "base_sha": "eb29f94",
    "created_at": "2026-12-23T00:00:00Z",
    "verified_tier": "L3_full",
    "closed_backlog_ids": ["SV-P0-01"],
    "delta_summary": "重构首关黑市 S1 精简视图，核心按钮 14 -> 6",
    "gate_9_of_9": true,
    "l3_playwright_pass": true,
    "index_lines": 26450,
    "zip_name": "cumul_r535_eb29f94.zip",
    "zip_sha256": "..."
  }
  ```
- 盲审简报：`audit_r<NNN>_<YYYYMMDD_HHMM>.json`
  ```json
  {
    "for_round": 535,
    "base_sha": "eb29f94",
    "audited_at": "2026-12-23T00:35:00Z",
    "weighted_score": 86.5,
    "boutique_craft_score": 82.0,
    "ai_slop_flags": [],
    "verdict": "PASS | CONDITIONAL | REJECT",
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

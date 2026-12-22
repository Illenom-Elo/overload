# Survivor 自动化迭代工作流规范（SSOT v4.0 · 云端 24/7 自治版）

本文件是《无限超载 · Survivor》（`survivor/`）的唯一工作流真源。云端 Gemini 定时任务（`9223`）与本地自动同步器均以本文件、`BACKLOG.json`、`EVAL_SCORECARD.json` 为准，**严禁在网页端定时任务里硬编码过期轮次或自说自话**。

---

## 一、云端总线与角色分工（2 条定时线 + 1 个人类总控窗）

- **唯一云端总线**：GitHub `origin/main`（代码与 SSOT 真源）+ Google Drive 目录 `Overload_Survivor_Auto_Studio`（跨会话传递增量包、状态快照与盲审简报）。
- **角色 1：深度迭代引擎（`Survivor 深度迭代引擎（SSOT v4）`，`:00` 门控触发）**
  - **频率门控**：若 Drive 最新封板包产出时间 `< 3 小时` 且不存在尚未消费的新 `audit_rNNN_*.json`（含未清 P0/P1），**直接 1 步静默退出（`SKIP: throttled`）**，严禁空转刷轮次。
  - **开发原则**：优先消费最新 `audit_rNNN_*.json` 中的 `open_p0 / open_p1` 与本仓库 `BACKLOG.json` Top 1–2 硬骨头。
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

## 三、Google Drive 产物命名与 JSON 契约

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

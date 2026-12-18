# 无限超载 · Overload

Q 版 AI 娘赛博肉鸽合集：同一仓库承载两款纯静态 HTML5 游戏和一个零依赖 Node 数据回传服务，无需构建、无框架依赖，静态托管即可游玩。

- **在线演示**：<https://dshwake.ltd/overload/>
- **美术映射与来源**：主模式素材见 [`ASSETS_ATTRIBUTION_AND_MAP.md`](./ASSETS_ATTRIBUTION_AND_MAP.md)；DD 模式素材由 `assets/dd_heroes/heroes_manifest.json`、`assets/dd_monsters/monsters_manifest.json` 等清单管理。

---

## 游戏入口

仓库根目录的 [`index.html`](./index.html) 是**游戏大厅**，进入两个子目录游戏：

| 游戏 | 入口 | 简介 |
| --- | --- | --- |
| 无限超载（Survivor） | [`survivor/index.html`](./survivor/index.html) | Q 版 AI 娘俯视角割草肉鸽：走位、构筑、武器融合、局外成长与无尽试炼 |
| Q版暗黑地牢（Chibi Dungeon） | [`chibi-dungeon/index.html`](./chibi-dungeon/index.html) | Q 版硬核策略肉鸽地下城 RPG：远征、回合制战斗、锻造、觉醒与双语支持 |

- [`dd_mode.html`](./dd_mode.html)：旧入口，自动跳转到 `chibi-dungeon/`。
- [`games.json`](./games.json)：模式注册表（入口目录、部署路径、staging 与自动晋升参数）。

## 无限超载（Survivor）

- **形态**：单页 HTML5（`survivor/index.html`，约 2.7 万行）＋ 21 个外置模块（`survivor/modules/sv_*.js`），无构建步骤。
- **玩法**：俯视角自动射击肉鸽。移动躲避，武器自动索敌；升级三选一，构建流派并融合神器；逐关推进，每关 Boss；局外基因永久成长；支持手动/自动瞄准与移动端触控。
- **页面自述内容规模**：24 武器 · 48 融合神器 · 16 套装；另含暗金装备、图鉴、黑市、无尽试炼、元素反应等系统。
- **辅助体验**：自动暂停（切屏/失焦）、战斗反馈、流派推荐、战后复盘、新手引导、玩家反馈与遥测上报。

## Q版暗黑地牢（Chibi Dungeon）

- **形态**：`chibi-dungeon/index.html`（约 440 行外壳）＋ `chibi-dungeon/dd_rpg/` 下 110 个脚本/样式文件，由 4 个 bundle（`dd_core_data`、`dd_combat_systems`、`dd_ui_polish`、`dd_app_main`）与单模块脚本组成；支持离线 PWA（`sw.js`、`manifest.json`）。
- **内容规模**：12 位英雄（`dd_heroes_db.js`）、500 种神话怪物（`dd_monsters_db.js`）、7 大区域（`dd_regions.js`）、100 套 Boss 专属机制（P1+P2）、60 个 Stage-2 觉醒节点（`dd_evo_stage2_b1/b2/b3.js`，25+15+20）。
- **核心系统**：远征主城、回合制战斗与技能/姿态/元素机制、装备锻造与洗练、遗物与套装、灰烬声望、图鉴、存档守卫、中英双语切换。
- **质量基线**：`chibi-dungeon/qa_baseline/studio_state.json` 记录当前轮次（`M6_B17_R165_PRIMITIVES_HUD_AUDIO_GAIN_AND_RUNTIME_EN_SYNC`，base `adb56fc`）；`latest_report.json` 记录 21 个浏览器 QA 用例；契约合计 274 项（238 静态 + 36 运行时），像素几何检查 87 项。

## 操作

| 输入 | 动作 |
| --- | --- |
| `WASD` / 方向键 | 移动 |
| `Space` | 冲刺 / 闪避 |
| `V` | 视野切换 |
| 鼠标 / 自动 | 默认自动瞄准，可切换手动 |
| 触控 | 移动端：虚拟摇杆 + 触控按钮 |

（Chibi Dungeon 以点击/触控操作为主，桌面端与移动端自适应。）

## 目录结构

```
index.html                         # 游戏大厅（链接 survivor/ 与 chibi-dungeon/）
games.json                         # 模式注册表与 staging/promote 配置
dd_mode.html                       # 旧入口，重定向到 chibi-dungeon/
server_telemetry.js                # 零依赖 Node 数据回传/统计/云存档服务
survivor/                          # 无限超载
  index.html                       #   单页本体
  modules/sv_*.js                  #   21 个功能模块
chibi-dungeon/                     # Q版暗黑地牢
  index.html                       #   外壳页面
  manifest.json  sw.js             #   PWA 清单与 Service Worker
  dd_rpg/                          #   110 个脚本/样式（含 4 个 bundle）
  qa_baseline/                     #   QA 基线：studio_state.json、latest_report.json、截图
assets/                            # 外置美术包（共 1184 个文件）
  manifest.json                    #   无限超载美术 key → 路径清单
  survivor_vfx/  sprites/  bg/  ui/  textures/  vfx/  obstacles/
  dd_atlases/  dd_bg/  dd_eq_bg/  dd_heroes/  dd_hero_slots/
  dd_monsters/  dd_props/  dd_vfx/
  dd_heroes/heroes_manifest.json   #   英雄贴图清单
  dd_monsters/monsters_manifest.json
tools/                             # QA 与门禁脚本（44 个文件）
  ci_modules/                      #   chibi 审计模块（static_contracts / pixel_grounding / dead_logic / balance / studio_state）
  chibi_ci_playwright.py           #   Chibi L4 浏览器 QA
  chibi_soak_matrix_playwright.py  #   Chibi 浸泡矩阵
  survivor_gate.py                 #   Survivor L1 静态与隔离门禁
  survivor_ci_playwright.py        #   Survivor L4 浏览器 QA
  survivor_balance_sim.py  survivor_fuzz_l2.py  survivor_pacing_audit.py  survivor_copy_audit.py
  verify_*.py  audit_*.js          #   各轮专项回归/审计
.github/workflows/                 # GitHub Actions：chibi-qa / survivor-qa / survivor-issue-triage
MANIFEST.json                      # Survivor 累计包清单（当前 round 335，base adb56fc，19 文件）
MANIFEST.txt                       # 早期 Survivor 累计包清单（r132）
soak_matrix_report.json            # Chibi 浸泡矩阵报告（根目录副本）
chibi-dungeon/qa_baseline/
ASSETS_ATTRIBUTION_AND_MAP.md      # 主模式素材映射、SVG 清单与构图来源
```

## 本地运行

- **游玩**：用任意静态服务器托管仓库根目录，例如 `python -m http.server 8000`，访问 `http://127.0.0.1:8000/`（大厅）、`/survivor/`、`/chibi-dungeon/`。直接打开各 `index.html` 也可运行（部分浏览器功能如 Service Worker 需要 HTTP）。
- **回传服务（可选）**：`node server_telemetry.js`，默认监听 `127.0.0.1:3880`。

### 环境变量

所有部署路径与凭据均通过环境变量注入，不写入仓库。

| 环境变量 | 默认 | 作用 |
| --- | --- | --- |
| `PORT` | `3880` | 监听端口 |
| `DATA_DIR` | `./overload_data` | 数据落盘目录 |
| `ALLOWED_ORIGIN` | `https://dshwake.ltd` | 写接口的 Origin / Referer 白名单 |
| `ADMIN_TOKEN` | 空 | 管理口令；设置后统计接口需认证 |
| `ENABLE_CLOUD_SAVE` | `true` | 云存档与 6 位设备配对码读写开关（设为 `false` 关闭） |
| `MAX_DAILY_BYTES` | 内部上限 | 单日日志上限 |
| `TRUST_PROXY` | `false` | 反向代理后取真实客户端 IP |

### 接口（前缀 `/overload/api/`）

- `POST /overload/api/telemetry` — 事件上报。
- `POST /overload/api/feedback` — 玩家反馈上报。
- `GET  /overload/api/balance-board` — 数值/平衡数据面板。
- `GET  /overload/api/stats` — 统计查询；设置 `ADMIN_TOKEN` 后需认证。
- `GET/POST /overload/api/save`、`GET /overload/api/save/<uid>` — 云存档读写。
- `POST /overload/api/save/pair-create`、`POST /overload/api/save/pair-claim` — 6 位设备配对码。

### 安全说明

- `ADMIN_TOKEN` 仅通过环境变量或部署密钥注入，不提交到仓库。
- 云存档使用 `uid + saveSecret` 校验并支持配对码，可用 `ENABLE_CLOUD_SAVE=false` 整体关闭。
- 上报接口仅接受白名单事件并限制单日数据量；维护令牌、备份与部署脚本不入库。

## 质量门禁

| 范围 | 本地命令 | CI |
| --- | --- | --- |
| Chibi 静态契约/像素/死代码/平衡审计 | `python tools/chibi_ci_playwright.py` | `.github/workflows/chibi-qa.yml` |
| Chibi 浸泡矩阵 | `python tools/chibi_soak_matrix_playwright.py` | — |
| Survivor L1 静态与隔离 | `python tools/survivor_gate.py` | `.github/workflows/survivor-qa.yml` |
| Survivor L4 浏览器 QA | `python tools/survivor_ci_playwright.py` | `.github/workflows/survivor-qa.yml` |
| Survivor 平衡/模糊/节奏/文案审计 | `tools/survivor_balance_sim.py`、`survivor_fuzz_l2.py`、`survivor_pacing_audit.py`、`survivor_copy_audit.py` | — |

- Playwright 相关脚本需先安装 `playwright` 及 Chromium。
- 状态真源：`chibi-dungeon/qa_baseline/studio_state.json`（当前轮次、契约数与历史）、`latest_report.json`（QA 用例结果）；Survivor 累计交付清单见根目录 `MANIFEST.json`。

## 更新与同步流程

上游交付方（自动出包）每次交付**仅变更文件**的增量 zip，由维护方合入仓库：

1. **基线**：以远端 `main` 当前 HEAD / 最近一次 `sync-*` tag 为基线；包内注明 `base_sha`。
2. **内容核对**：逐文件与远端 blob 比对，确认仅新增/修改预期文件；不覆盖 `README.md`（仓库维护方文档），包内不得包含令牌、备份或部署脚本。
3. **门禁**：变更 JS 过 `node --check`，Python 过 `py_compile`，图片校验魔数，并按需跑静态契约与 QA 审计（当前基线：静态契约 238 项 + 运行时 36 项通过、rig 像素 87 项通过）。
4. **提交与双端同步**：用私有索引提交（不写工作区），中文提交信息 `[同步] ...`，打轻量标签 `sync-<7位短哈希>`。
5. **推送与核验**：同时推送 Gitee `DSH-Elo/overload` 与 GitHub `Illenom-Elo/overload` 的 `main` 与标签，核验两端 `main` / tag SHA 一致（`git ls-remote` + `gh api`）。当前仓库处于双远端同 SHA 状态。
6. **清单**：Survivor 累计包在根目录 `MANIFEST.json` 记录 `round`、`base_sha`、`created_at`、`engine`、`file_count`、`files`；Chibi 包元数据记录在 `studio_state.json`。

> 历史说明：早期交付规范曾要求 `git format-patch` + `assets_delta_*.zip`，当前实际流程为「按基线的增量 zip 直接合入」，不再依赖补丁文件。

## 许可与素材

游戏美术来自公开 AI 娘设定集（`ai-chan-sheets`、`ai-moe-atlas` 等）的二次 Q 版化处理，具体来源与版权归属见 [`ASSETS_ATTRIBUTION_AND_MAP.md`](./ASSETS_ATTRIBUTION_AND_MAP.md)。

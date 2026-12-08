# 无限超载 · Overload

本仓现在是一个多游戏静态站：`survivor/`＝无限超载（AI 娘赛博肉鸽割草），`chibi-dungeon/`＝Q 版暗黑地牢；两游戏共用 `shared/assets/` 美术包与一支零依赖 Node 数据回传服务（`server_telemetry.js`）。根 `index.html` 是游戏大厅，`games.json` 是唯一注册表。无需构建、无框架依赖，静态托管即可游玩。

- **在线大厅**：<https://dshwake.ltd/overload/>
- **无限超载**：<https://dshwake.ltd/overload/survivor/>
- **Q版暗黑地牢**：<https://dshwake.ltd/overload/chibi-dungeon/>
- **美术资源映射与来源**：[`ASSETS_ATTRIBUTION_AND_MAP.md`](./ASSETS_ATTRIBUTION_AND_MAP.md)（2026-12-08 起素材目录为 `shared/assets/`，文中 `assets/` 前缀对应此目录）

---

## 玩法

俯视角自动射击的肉鸽幸存者（roguelite survivor）：

- 移动躲避、走位拉扯，武器自动索敌开火；升级时三选一，逐步构筑流派。
- **8 种核心异常**：灼烧 / 感电 / 冻结 / 破甲 / 剧毒 / 流血 / 虚空 / 衰变，各自叠层并触发独立效果。
- **元素反应**：任意两种异常叠满触发 24 种双元素反应，三种同时触发 24 种三元素反应（合计 48 种，越级爆发）。
- 逐关推进，每关设有 Boss；杂兵、精英词缀、掉落与黑市随机化。
- 每局结算获得基因碎片，投入局外「基因」永久变强（18 类科技），形成长线成长。
- 内置自动／手动瞄准、自动强化等辅助，兼顾手残与硬核。

## 操作

| 输入 | 动作 |
| --- | --- |
| `WASD` | 移动（方向键随时接管） |
| `Space` | 冲刺 / 闪避 |
| `V` | 视野切换 |
| 鼠标 / 自动 | 默认自动瞄准，可切换手动 |
| 触控 | 移动端：虚拟摇杆 + 触控按钮 |

## 内容规模

| 系统 | 数量 |
| --- | --- |
| 基础武器（每把 3 / 6 / 9 级三阶进化） | 24 把 · 216 条进化分支 |
| 武器组合技 | 48 |
| 被动升级 | 48 |
| 装备套装（含神话件） | 16 套 |
| 遗物升级 ＋ 遗物组合 | 36 ＋ 48 |
| 核心异常状态 | 8 |
| 双 / 三元素反应 | 24 / 24 |
| 局外基因科技 | 18 类 |
| Boss | 4（白龙娘 / 克劳德 / 吸血鬼 / 哈基米…） |
| 杂兵 ＋ 精英词缀 | 6 ＋ 8 |

## 本地运行

```bash
python tools/serve.py --port 3880
# 大厅       http://127.0.0.1:3880/
# 无限超载   http://127.0.0.1:3880/survivor/
# 暗黑地牢   http://127.0.0.1:3880/chibi-dungeon/
```

- `tools/serve.py` 一个进程服务全部游戏（读 `games.json`），并给 `/api/*` 提供本地占位响应。
- 生产回传服务仍是 `node server_telemetry.js`（可选，默认 3880）。

## 目录结构

```
index.html                     # 游戏大厅（读 games.json 渲染入口）
games.json                     # 唯一注册表：目录 / 地址 / 端口 / 车道
survivor/index.html            # 无限超载（单页：引擎 / 数据 / UI）
chibi-dungeon/index.html       # Q版暗黑地牢
chibi-dungeon/dd_rpg/          # 地牢的 10 个数据/引擎模块
shared/assets/                 # 两游戏共用美术包（99 项 + manifest）
  manifest.json                #   key → 路径清单，供人工 / 工具核对
  sprites/  bg/  ui/  textures/
server_telemetry.js            # 数据回传 + 统计 + 可选云存档（零依赖 Node）
tools/serve.py                 # 本地统一静态服务
tools/smoke_test.py            # 两游戏冒烟测试（Playwright）
ASSETS_ATTRIBUTION_AND_MAP.md  # 素材映射与构图来源
```

## 外置美术包

美术包 v1.04-aichan「AI-Chan Full Chibi Edition」共 **99 项**，页面启动时由内置加载器并发拉取。

- 加载器真源是 `survivor/index.html` 里的 `ASSET_PATHS`（99 项）——**加素材须同时改 `ASSET_PATHS` 与 `shared/assets/manifest.json`**。
- 游戏页内素材引用统一为 `../shared/assets/...`（相对页面），挂在 `/overload/<game>/` 下可正确解析到 `/overload/shared/assets/`。
- 任一图 `onerror` 计入失败数；全部失败时自动回落到内置 `procedural_canvas2d` 程序化画法，不会白屏。
- 强制内置美术：`localStorage.setItem('overload_art_fallback','1')` 后刷新；清除该键恢复外置。
- 首页横幅右下角有美术状态角标（`Q版动漫美术 (n/99)` 或兜底提示）。

## 数据回传服务

`server_telemetry.js` 提供事件上报、统计查询与可选云存档。所有部署相关路径与凭据均通过环境变量注入，不写入仓库。

| 环境变量 | 示例 | 作用 |
| --- | --- | --- |
| `PORT` | `3880` | 监听端口 |
| `DATA_DIR` | `./overload_data` | 数据落盘目录 |
| `ALLOWED_ORIGIN` | `https://example.com` | 写接口的 Origin / Referer 白名单 |
| `ADMIN_TOKEN` | 自行生成 | 管理接口口令；设置后统计接口需认证 |
| `ENABLE_CLOUD_SAVE` | `false` | 云存档读写开关 |
| `MAX_DAILY_BYTES` | `50MB` | 单日日志上限 |
| `TRUST_PROXY` | `false` | 反向代理后取真实客户端 IP |

接口：

- `POST /overload/api/telemetry` — 单条或批量事件上报。
- `GET  /overload/api/stats` — 统计查询；设置 `ADMIN_TOKEN` 后需认证。
- `POST /overload/api/save` — 云存档写入；需 `ENABLE_CLOUD_SAVE=true`。
- `GET  /overload/api/save/<uid>` — 云存档读取；需 `ENABLE_CLOUD_SAVE=true`。

### 安全说明

- `ADMIN_TOKEN` 仅通过环境变量或部署密钥管理注入，不要提交到仓库。
- 云存档使用 `uid + saveSecret` 双重校验，默认关闭。
- 上报接口仅接受白名单事件，并限制单日数据量。

## 玩家反馈与持续迭代

- 游戏内按 `F2`（或右下角「报问题 F2」）提交问题：自动附带截图、FPS、控制台报错与游戏状态；服务不可达时先存本地，联网自动补投。
- 复盘页：`/feedback.html`（本地 `python tools/serve.py` 后访问 `http://127.0.0.1:3880/feedback.html`）；可标记「已验证 / 待验 / 不修」，并复制未解决清单。
- 生产反馈账本：`python tools/pull_feedback.py` 拉到本地 `feedback/inbox.jsonl`（按 id 去重）。
- 单轮迭代：`python tools/iterate_loop.py --lane a`（干跑）或 `--lane a --send`（发 Gemini→应用补丁→冒烟→提交 lane 分支）。
- 定时：Windows 计划任务 `OverloadLaneA` / `OverloadLaneB` 每 30 分钟错峰执行；`--only-if-items` 保证账本为空时不打扰 Gemini。

## 更新流程

1. 修改对应游戏目录（`survivor/` 或 `chibi-dungeon/`）或 `shared/assets/`、`server_telemetry.js`。
2. `python tools/serve.py` 本地验证，`python tools/smoke_test.py` 冒烟。
3. 提交到分支；推送/部署按需执行，部署环境同步后重启回传服务。

## 新增游戏

1. 建目录 `new-game/`（入口 `index.html`，素材放 `shared/assets/`）。
2. 在 `games.json` 加一条注册项（`dir`、`url`、`devPort`、`lane`、`lanePort`、`files`）。
3. 大厅、`tools/serve.py`、`tools/smoke_test.py` 会自动枚举，无需新增脚本。

## 许可与素材

游戏美术来自公开 AI 娘设定集（`ai-chan-sheets` 等）的二次 Q 版化处理，具体来源与版权归属见 [`ASSETS_ATTRIBUTION_AND_MAP.md`](./ASSETS_ATTRIBUTION_AND_MAP.md)。

# 无限超载 · Overload

Q 版 AI 娘赛博肉鸽割草。单页 HTML5 游戏（`index.html`）＋ 外置美术包（`assets/`）＋ 一支零依赖 Node 数据回传服务（`server_telemetry.js`）。无需构建、无框架依赖，静态托管即可游玩。

- **在线演示**：<https://dshwake.ltd/overload/>
- **美术资源映射与来源**：[`ASSETS_ATTRIBUTION_AND_MAP.md`](./ASSETS_ATTRIBUTION_AND_MAP.md)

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

- **页面**：用任意静态服务器托管本目录即可（或直接双击打开 `index.html`）。
- **回传服务（可选）**：`node server_telemetry.js`，默认监听 `127.0.0.1:3880`。

## 目录结构

```
index.html                     # 主模式本体（单页：引擎 / 数据 / UI）
dd_mode.html                   # DD 模式本体（第二个游戏入口）
dd_rpg/                        # DD 模式脚本（战斗引擎 / 装备库 / 英雄库 / 区域等）
server_telemetry.js            # 数据回传 + 统计 + 可选云存档（零依赖 Node）
tools/balance_audit.py         # 数值审计脚本
assets/                        # 外置美术包（主模式 99 项 + DD 模式 dd_* 子目录）
  manifest.json                #   主模式 key → 路径清单，供人工 / 工具核对
  sprites/  bg/  ui/  textures/  vfx/  obstacles/
  dd_bg/  dd_equipment/  dd_equipment_q/  dd_eq_bg/  dd_class_relics/
  dd_heroes/  dd_monsters/  dd_props/  dd_slot_icons/  dd_vfx/
ASSETS_ATTRIBUTION_AND_MAP.md  # 素材映射与构图来源
```

## 游戏归属

本仓库同时承载两个游戏，**同一次 `git pull` 即两游戏一起更新**；归属按下表划分，互不覆盖。

| 归属 | 入口 | 代码 | 资源 |
| --- | --- | --- | --- |
| 主模式《无限超载》 | `index.html` | `server_telemetry.js`、`tools/balance_audit.py` | `assets/manifest.json`、`assets/{bg,sprites,ui,textures,vfx,obstacles}/` |
| DD 模式 | `dd_mode.html` | `dd_rpg/*.js` | `assets/{dd_bg,dd_equipment,dd_equipment_q,dd_eq_bg,dd_class_relics,dd_heroes,dd_hero_slots,dd_monsters,dd_props,dd_slot_icons,dd_vfx}/`；英雄降级贴图清单见 `assets/dd_heroes/heroes_manifest.json` |
| 共用 | — | — | `README.md`、`ASSETS_ATTRIBUTION_AND_MAP.md`、`assets/` 根目录 |

- 两游戏均为纯静态页面，共用同一站点根路径部署；主模式回传接口前缀为 `/overload/api/`。
- 新增素材时只改所属游戏的目录与清单，不要跨游戏复用同名文件；主模式素材须同时改 `ASSET_PATHS` 与 `assets/manifest.json`。

## 外置美术包

美术包 v1.04-aichan「AI-Chan Full Chibi Edition」共 **99 项**，页面启动时由内置加载器并发拉取。

- 加载器真源是 `index.html` 里的 `ASSET_PATHS`（99 项）——**加素材须同时改 `ASSET_PATHS` 与 `assets/manifest.json`**。
- 路径全为相对路径，挂在任意子路径（如 `/overload/`）下可直接使用。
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

## 更新流程

1. 修改 `index.html`、`assets/` 或 `server_telemetry.js`。
2. 本地验证后提交到 `main`。
3. 推送代码；部署环境按需同步并重启回传服务。

### 上游交付规范（避免全量包）

素材占 100MB 以上且多数不变，上游（Gemini 等生成方）每次应交付「补丁 + 增量素材」，不要发全量快照：

1. **基线**：以仓库最近一次 `sync-*` tag 指向的提交为基线（如 `sync-c6e4910`）；每次同步后由维护方打新 tag。
2. **代码补丁**：`git format-patch --binary --stdout <基线>..HEAD > update_<新HEAD短哈希>.patch`（`--binary` 必须加，否则 webp 变更带不进补丁）。
3. **增量素材**：只把新增/修改的 webp 等二进制文件按仓库相对路径打成 `assets_delta_<哈希>.zip`，未变化的素材不要重发。
4. **删除清单**：本次删除的文件路径写入 `deleted.txt`。
5. **说明**：包内注明基线提交、新 HEAD、改动摘要。
6. **不带 README**：包内不要包含 `README.md`（仓库维护方文档，如资产地图等），避免每次覆盖仓库版；文档更新由维护方单独提交。

维护方接收流程：`git am --3way` 应用补丁 → 解压增量素材覆盖 → 按 `deleted.txt` 删除 → 逐文件哈希校验 → 两个远端推送同一 SHA。无法产出补丁时，退而交付「仅变更文件的增量 zip + 变更清单 + 删除清单」。

## 许可与素材

游戏美术来自公开 AI 娘设定集（`ai-chan-sheets` 等）的二次 Q 版化处理，具体来源与版权归属见 [`ASSETS_ATTRIBUTION_AND_MAP.md`](./ASSETS_ATTRIBUTION_AND_MAP.md)。

# 无限超载

Q版 AI 娘肉鸽割草页（`index.html` 单页 + `assets/` 外置素材），外加一支零依赖的数据回传服务 `server_telemetry.js`。

## 在线演示

- 页面：https://dshwake.ltd/overload/

## 本地运行

- 页面：直接用静态服务器托管本目录，或打开 `index.html`。
- 回传服务：`node server_telemetry.js`，默认监听 `127.0.0.1:3880`。

## 更新流程

1. 修改 `index.html`、`assets/` 或 `server_telemetry.js`。
2. 本地验证后提交到 `main`。
3. 推送代码；部署环境按需同步并重启回传服务。

## 外置素材

美术资源走 `assets/` 目录，页面启动时由内置加载器并发拉取（美术包 v1.04-aichan / AI-Chan Full Chibi Edition，共 61 项）：

```
assets/
  manifest.json          # 键 → 路径清单，供人工/工具核对
  ui/title_hero.webp     # 首页英雄横幅（CSS background）
  bg/cyber_nebula.webp   # 背景星云
  textures/arena_floor.svg
  sprites/char_*.webp    # Q版角色立绘 21 张：玩家三向、6 杂兵、2 精英、2 Boss、
                         #   召唤/挑战位，以及 AI 娘彩蛋位（mimo/长猫/文心/缪斯/风信…）
  sprites/proj_*.svg     # 12 种主题弹道（龙/向日葵/蝙蝠/星猫/豆子/月/狐/云…）
  sprites/*.svg          # 玩家 3 形态、6 杂兵、4 Boss、8 拾取物、炮塔/棱晶/环刃（Q版扁平描边）
```

- 加载器真源是 `index.html` 里的 `ASSET_PATHS`（61 项），**加素材要同时改 `ASSET_PATHS` 和 `manifest.json`**
- 路径全为相对路径，页面挂在 `/overload/` 子路径下可直接用
- 任一图 `onerror` 会计入失败数；全部失败时自动回落到 `procedural_canvas2d` 内置画法，页面不会白屏
- 手动切回内置美术：`localStorage.setItem('overload_art_fallback','1')` 后刷新；清除该键即恢复外置
- 首页横幅右下角有美术状态角标，显示 `Q版动漫美术 (n/61)` 或兜底提示

## 数据回传服务

`server_telemetry.js` 提供事件上报、统计和可选云存档接口。所有部署相关路径与凭据均通过环境变量注入，不写入仓库。

| 变量 | 示例 | 作用 |
| --- | --- | --- |
| `PORT` | `3880` | 监听端口 |
| `DATA_DIR` | `./overload_data` | 数据落盘目录 |
| `ALLOWED_ORIGIN` | `https://example.com` | 写接口的 Origin/Referer 白名单 |
| `ADMIN_TOKEN` | 自行生成 | 管理接口口令；设置后统计接口需要认证 |
| `ENABLE_CLOUD_SAVE` | `false` | 云存档读写开关 |
| `MAX_DAILY_BYTES` | `50MB` | 单日日志上限 |

接口：

- `POST /overload/api/telemetry`：单条或批量事件上报。
- `GET /overload/api/stats`：统计查询，设置 `ADMIN_TOKEN` 后需要认证。
- `POST /overload/api/save`：云存档写入，需要 `ENABLE_CLOUD_SAVE=true`。
- `GET /overload/api/save/<uid>`：云存档读取，需要 `ENABLE_CLOUD_SAVE=true`。

### 安全说明

- `ADMIN_TOKEN` 只通过环境变量或部署密钥管理注入，不要提交到仓库。
- 云存档使用 `uid + saveSecret` 双重校验，默认关闭。
- 上报接口仅接受白名单事件，并限制单日数据量。

# 无限超载

Q版 AI 娘肉鸽割草页（`index.html` 单页 + `assets/` 外置素材），外加一支零依赖的数据回传服务 `server_telemetry.js`。

## 线上

- 页面：https://dshwake.ltd/overload/
- 服务器每 12 分钟从本仓 `main` 分支拉取并发布（systemd timer `site-mirror-overload.timer`）
- 同步方式是**硬同步**（`git fetch` + `git checkout -B main origin/main`），不是 ff-only 校验；远端历史被重写也能跟上
- 服务器不持有写权限，代码方向固定为：本仓 → 服务器
- 发布目录：`/srv/taskshop/_sites/www/overload/`，`.mirrored-at` 记录同步时间与 commit

## 更新流程

1. 改 `index.html`、`assets/` 或 `server_telemetry.js`，提交到 `main`
2. 推送到本仓
3. 12 分钟内服务器自动同步
4. **改了 `server_telemetry.js` 必须重启服务**（镜像只换文件，Node 进程仍是旧代码）：

   ```bash
   sudo systemctl restart overload-telemetry
   systemctl is-active overload-telemetry
   tail -2 /var/lib/overload-data/server.log   # 应出现 listening 行与新配置回显
   ```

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

| 项 | 值 |
| --- | --- |
| 服务 | `overload-telemetry.service`（User=admin，Restart=always，开机自启） |
| 监听 | `127.0.0.1:3880`，只经 nginx 反代对外 |
| 代码 | 直接跑本目录的 `server_telemetry.js`（`WorkingDirectory` 指向发布目录） |
| 数据 | `/var/lib/overload-data/`：`telemetry_YYYY-MM-DD.jsonl`、`saves/`、`server.log` |
| 反代 | nginx `taskshop.conf` 里 `location /overload/api/` → `127.0.0.1:3880` |

环境变量（默认值）运行在 systemd 单元里，改单元后 `daemon-reload` + `restart`：

| 变量 | 默认 | 作用 |
| --- | --- | --- |
| `PORT` | 3880 | 监听端口 |
| `DATA_DIR` | `/var/lib/overload-data` | 数据落盘目录（放在仓库目录之外，避免被同步波及） |
| `ALLOWED_ORIGIN` | `https://dshwake.ltd` | 写接口的 Origin/Referer 白名单 |
| `ADMIN_TOKEN` | 已设（随机 48 位十六进制） | 设了以后 `GET /api/stats` 要带 `?token=` 或 `Authorization: Bearer`。口令存 `/etc/overload-telemetry.env`（root:root 600），单元用 `EnvironmentFile` 读，不写进 unit 文件本体 |
| `ENABLE_CLOUD_SAVE` | `false` | 云存档读写开关（开时 uid + saveSecret 双校验） |
| `MAX_DAILY_BYTES` | 50MB | 单日日志上限，超了拒写 |

接口：`POST /overload/api/telemetry`（单条或 `{event:"batch",items:[...]}`，事件白名单 `run_start`／`stage_clear`／`run_end`／`client_error`）、`GET /overload/api/stats`、`POST /overload/api/save`、`GET /overload/api/save/<uid>`（后两个需 `ENABLE_CLOUD_SAVE=true`）。

### 已实测的守卫行为

| 场景 | 读数 |
| --- | --- |
| 合法事件带正确 `Origin` | `{"ok":true,"count":1}` |
| 事件名不在白名单 | `{"ok":false,"error":"invalid_event"}` |
| 上报无 `Origin`／`Referer` | 403 |
| `GET /api/stats` 不带口令 | 401 |
| `GET /api/stats?token=<口令>` 或 `Authorization: Bearer <口令>` | 200 |
| 云存档关闭时访问 `/api/save/<uid>` | 403 |

口令轮换（服务器上，改完自动重载重启并自验）：

```bash
bash site_telemetry_admin_token.sh          # 生成新口令
bash site_telemetry_admin_token.sh --show   # 只看现有口令（做书签用）
bash site_telemetry_admin_token.sh --off    # 关掉鉴权
```

脚本本体在服务器 `/home/admin/site_telemetry_admin_token.sh`，工作区副本 `tools/site_telemetry_admin_token.sh`。口令**不入库**。

## 踩坑记录

1. `conf.d` 按字典序装载：新片段不能引用 `taskshop.conf` 里定义的 `log_format`／`map`，否则 `nginx -t` 直接 emerg。
2. 同域名不能再立第二个 `listen 443` server：会被 `conflicting server name` 静默丢弃，请求落到别的 server 返回 403/404。注入必须并进现役 server 块内部。
3. 服务器上的 `git://9418` daemon 只说 git 协议，把 HTTP 反代到 9418 必 502；本方案不做服务器侧 git 只读面。
4. 服务器 `admin` 用 `systemctl` 起停服务会被 polkit 挡（`Interactive authentication required`），必须 `sudo -n systemctl ...`。
5. 单元里 `StandardOutput=append:` 生成的文件属主是 root（systemd 以 root 打开），需要时可 `chown admin:admin server.log`。

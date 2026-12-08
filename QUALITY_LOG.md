# 质量迭代日志

每轮自动迭代记录：改了什么、前后评分、证据、提交。生产定义见 `QUALITY.md`。

## 2026-12-08 第 1 轮

- A / survivor：`57e6fe1` 受击闪屏与无敌帧反馈（`_hitFlash`）；lane 冒烟 0 错误、30s 试玩 60fps。
- B / chibi-dungeon：`ef71cab`（叠加旧 `edccc8c`）技能目标可达性与移动边界校验（`btnHudMoveFwd`/`canMoveFwd`）；冒烟 0 错误、30s 试玩 60fps。
- 合并 `ac9e65d` 已上线。
- 下一轮自审重点：A 开局引导/升级三选一防误触；B 信息层级与误触确认。不要重复以上改动。

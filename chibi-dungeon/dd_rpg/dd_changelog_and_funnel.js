/* M5_R43: Version Changelog Modal & 100% Local Anonymous Funnel Stats Panel */
(function (global) {
  'use strict';

  const CURRENT_VERSION = 'v5.43';
  const LS_SEEN_VER = 'dd_last_seen_ver_v1';
  const LS_FUNNEL = 'dd_local_funnel_v1';
  const SESSION_BOOT_TS = Date.now();

  const CHANGELOG_ENTRIES = [
    {
      version: 'v5.43',
      tag: '最新',
      titleZh: '版本更新日志 & 本地匿名漏斗统计 + 三端视觉复检',
      itemsZh: [
        '新增版本更新日志弹窗与新版本未读提示，方便随时查阅迭代内容。',
        '新增 100% 本地离线匿名漏斗统计面板（零网络上报），记录首战耗时与 5 步转化里程碑，支持一键清空。',
        '完成竖屏手机（390×844）、横屏手机（844×390）与桌面端（1280×800）三端全流程实机视觉复检。',
      ],
    },
    {
      version: 'v5.42',
      tag: '终局循环',
      titleZh: '深渊熔炉无上限消耗 & 冠军 3 通荣耀软重置',
      itemsZh: [
        '冒险者工会新增 4 项无上限深渊熔炉强化（深渊锋刃/血契/疾影/聚宝），指数消耗冗余金币、精铁与传家宝。',
        '击败冠军/暗黑首领满 3 次可触发荣耀软重置，永久保留并解锁 5 项先祖传承天赋。',
      ],
    },
    {
      version: 'v5.41',
      tag: '性能架构',
      titleZh: '零 GC 浮字/粒子对象池 & 主入口模块解耦',
      itemsZh: [
        '24 节点预分配 DOM 浮字池与 180 槽位扁平 Canvas 粒子池上线，切后台/空闲自动暂停。',
        '主入口 index.html 从 7,172 行精简至 442 行，核心状态、地牢地图与战斗 HUD 彻底解耦。',
      ],
    },
    {
      version: 'v5.40',
      tag: '加载提速',
      titleZh: '脚本打包、背景图重压缩与 WebP 图标图集合并',
      itemsZh: [
        '首屏同步脚本合并至 5 个以内请求，5 张超大图压缩至 220KB 以内，446 张散碎图标合并为 10 张 WebP 图集。',
      ],
    },
    {
      version: 'v5.39',
      tag: '每日挑战',
      titleZh: '确定性每日种子、8 套战术词缀与战报长图分享',
      itemsZh: [
        '接入 Mulberry32 确定性随机数驱动同日同图同遭遇，8 套每日词缀全部接入真实战斗结算。',
        '支持 OCD1 构筑分享码与 540×960 战报长图导出。',
      ],
    },
    {
      version: 'v5.38',
      tag: '离线安全',
      titleZh: 'PWA 离线缓存、IndexedDB 三槽位快照与 LZ77 存档码',
      itemsZh: [
        'Service Worker 完整预缓存启动资源与图集，支持断网游玩与三槽位历史快照回滚。',
      ],
    },
    {
      version: 'v5.37',
      tag: '首屏体验',
      titleZh: '新档渐进解锁、1 键 3 秒进首战与长按详情抽屉',
      itemsZh: [
        '首屏按钮精简至 12 个以内，新增 1 键直达首战与 350ms 长按悬浮详情抽屉。',
      ],
    },
    {
      version: 'v5.36',
      tag: '触控手感',
      titleZh: '移动端 44px 实体热区、防误触保护与 120Hz 帧率适配',
      itemsZh: [
        '全界面按钮物理热区不小于 44×44px 且零重叠，切后台自动静音暂停，修复高刷屏动画倍速问题。',
      ],
    },
  ];

  function defaultFunnel() {
    return {
      sessions: 0,
      firstBattleSessions: 0,
      firstBattleTotalMs: 0,
      battlesStarted: 0,
      battlesWon: 0,
      bossesSlain: 0,
      expeditionsSettled: 0,
      prestigeResets: 0,
      lastUpdatedAt: 0,
    };
  }

  let _memStore = Object.create(null);
  let _sessionFirstBattleRecorded = false;

  function safeGet(key) {
    try {
      if (global.localStorage) return global.localStorage.getItem(key);
    } catch (_) {}
    return _memStore[key] || null;
  }

  function safeSet(key, val) {
    _memStore[key] = String(val);
    try {
      if (global.localStorage) global.localStorage.setItem(key, String(val));
    } catch (_) {}
  }

  function loadFunnel() {
    const base = defaultFunnel();
    try {
      const raw = safeGet(LS_FUNNEL);
      if (!raw) return base;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return base;
      Object.keys(base).forEach(function (k) {
        if (Number.isFinite(Number(parsed[k])) && Number(parsed[k]) >= 0) {
          base[k] = Number(parsed[k]);
        }
      });
    } catch (_) {}
    return base;
  }

  function saveFunnel(data) {
    data.lastUpdatedAt = Date.now();
    safeSet(LS_FUNNEL, JSON.stringify(data));
    return data;
  }

  function recordEvent(eventName, meta) {
    const f = loadFunnel();
    if (eventName === 'session_start') {
      f.sessions += 1;
    } else if (eventName === 'battle_start') {
      f.battlesStarted += 1;
      if (!_sessionFirstBattleRecorded) {
        _sessionFirstBattleRecorded = true;
        f.firstBattleSessions += 1;
        const elapsed = Math.max(100, Math.min(300000, (meta && Number(meta.elapsedMs)) || (Date.now() - SESSION_BOOT_TS)));
        f.firstBattleTotalMs += elapsed;
      }
    } else if (eventName === 'battle_win') {
      f.battlesWon += 1;
      if (meta && meta.isBoss) f.bossesSlain += 1;
    } else if (eventName === 'expedition_settled') {
      f.expeditionsSettled += 1;
    } else if (eventName === 'prestige_reset') {
      f.prestigeResets += 1;
    }
    return saveFunnel(f);
  }

  function resetFunnel() {
    _sessionFirstBattleRecorded = false;
    return saveFunnel(defaultFunnel());
  }

  function getFunnelSummary() {
    const f = loadFunnel();
    const denom = Math.max(1, f.sessions);
    const avgFirstBattleMs = f.firstBattleSessions > 0
      ? Math.round(f.firstBattleTotalMs / f.firstBattleSessions)
      : 0;
    const pct = function (num) {
      return Math.min(100, Math.round((num / denom) * 100));
    };
    return {
      raw: f,
      avgFirstBattleMs: avgFirstBattleMs,
      steps: [
        { id: 'sessions', labelZh: '启动会话', count: f.sessions, ratePct: f.sessions > 0 ? 100 : 0 },
        { id: 'first_battle', labelZh: '首战开打', count: f.firstBattleSessions, ratePct: pct(f.firstBattleSessions) },
        { id: 'battle_win', labelZh: '战斗获胜', count: f.battlesWon, ratePct: pct(Math.min(f.sessions, f.battlesWon)) },
        { id: 'boss_slain', labelZh: '斩杀首领', count: f.bossesSlain, ratePct: pct(Math.min(f.sessions, f.bossesSlain)) },
        { id: 'prestige', labelZh: '荣耀转生', count: f.prestigeResets, ratePct: pct(Math.min(f.sessions, f.prestigeResets)) },
      ],
    };
  }

  function hasUnreadChangelog() {
    return safeGet(LS_SEEN_VER) !== CURRENT_VERSION;
  }

  function markChangelogSeen() {
    safeSet(LS_SEEN_VER, CURRENT_VERSION);
    updateBadgeVisual();
  }

  function updateBadgeVisual() {
    if (typeof document === 'undefined') return;
    const btn = document.getElementById('btnOpenChangelogFunnel');
    if (!btn) return;
    const unread = hasUnreadChangelog();
    btn.innerHTML = unread
      ? '📜 日志/统计 <span style="display:inline-block;padding:1px 5px;border-radius:99px;background:#f43f5e;color:#fff;font-size:10px;font-weight:900;margin-left:3px;">NEW</span>'
      : '📜 日志/统计 (' + CURRENT_VERSION + ')';
  }

  let _activeTab = 'changelog';

  function renderModalContent() {
    if (typeof document === 'undefined') return;
    const body = document.getElementById('ddChangelogFunnelBody');
    const tabLog = document.getElementById('ddTabChangelog');
    const tabFun = document.getElementById('ddTabFunnel');
    if (!body) return;

    if (tabLog) tabLog.className = 'q-btn ' + (_activeTab === 'changelog' ? 'q-btn-gold' : '');
    if (tabFun) tabFun.className = 'q-btn ' + (_activeTab === 'funnel' ? 'q-btn-gold' : '');

    if (_activeTab === 'changelog') {
      body.innerHTML = CHANGELOG_ENTRIES.map(function (entry) {
        const lis = entry.itemsZh.map(function (t) {
          return '<li style="margin:4px 0;line-height:1.45;color:#e2e8f0;">' + t + '</li>';
        }).join('');
        return (
          '<div style="padding:11px 12px;margin-bottom:10px;border-radius:12px;background:rgba(255,255,255,0.05);border:1px solid rgba(168,85,247,0.34);">' +
            '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px;">' +
              '<span style="padding:2px 8px;border-radius:99px;background:#7c3aed;color:#fff;font-weight:900;font-size:11.5px;">' + entry.version + '</span>' +
              '<span style="padding:2px 7px;border-radius:99px;background:rgba(250,204,21,0.18);color:#fde047;font-weight:800;font-size:11px;">' + entry.tag + '</span>' +
              '<strong style="font-size:13.5px;color:#fff;">' + entry.titleZh + '</strong>' +
            '</div>' +
            '<ul style="margin:0;padding-left:18px;font-size:12px;">' + lis + '</ul>' +
          '</div>'
        );
      }).join('');
    } else {
      const sum = getFunnelSummary();
      const f = sum.raw;
      const avgSec = sum.avgFirstBattleMs > 0 ? (sum.avgFirstBattleMs / 1000).toFixed(1) + 's' : '暂无';
      const bars = sum.steps.map(function (st) {
        return (
          '<div style="margin-bottom:9px;">' +
            '<div style="display:flex;justify-content:space-between;font-size:12px;color:#e2e8f0;margin-bottom:4px;">' +
              '<span>' + st.labelZh + '</span>' +
              '<span style="font-weight:800;color:#fde68a;">' + st.count + ' 次 (' + st.ratePct + '%)</span>' +
            '</div>' +
            '<div style="height:10px;border-radius:99px;background:rgba(255,255,255,0.10);overflow:hidden;">' +
              '<div style="height:100%;width:' + st.ratePct + '%;background:linear-gradient(90deg,#8b5cf6,#ec4899);border-radius:99px;"></div>' +
            '</div>' +
          '</div>'
        );
      }).join('');
      body.innerHTML =
        '<div style="padding:10px 12px;border-radius:12px;background:rgba(16,185,129,0.12);border:1px solid rgba(52,211,153,0.35);font-size:12px;color:#a7f3d0;margin-bottom:12px;">' +
          '🔒 100% 本地匿名统计：仅保存在当前浏览器 localStorage，零网络请求、零隐私上报。' +
        '</div>' +
        '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px;margin-bottom:12px;">' +
          '<div style="padding:9px;border-radius:10px;background:rgba(255,255,255,0.05);text-align:center;"><div style="font-size:11px;color:#cbd5e1;">平均进首战耗时</div><div style="font-size:16px;font-weight:900;color:#fde047;">' + avgSec + '</div></div>' +
          '<div style="padding:9px;border-radius:10px;background:rgba(255,255,255,0.05);text-align:center;"><div style="font-size:11px;color:#cbd5e1;">累计战斗场次</div><div style="font-size:16px;font-weight:900;color:#93c5fd;">' + f.battlesStarted + '</div></div>' +
          '<div style="padding:9px;border-radius:10px;background:rgba(255,255,255,0.05);text-align:center;"><div style="font-size:11px;color:#cbd5e1;">远征结算次数</div><div style="font-size:16px;font-weight:900;color:#86efac;">' + f.expeditionsSettled + '</div></div>' +
        '</div>' +
        '<div style="padding:11px 12px;border-radius:12px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.10);margin-bottom:12px;">' +
          '<div style="font-weight:900;font-size:13px;color:#f5f0ff;margin-bottom:8px;">📊 5 步核心转化漏斗</div>' +
          bars +
        '</div>' +
        '<div style="display:flex;justify-content:flex-end;">' +
          '<button type="button" id="btnResetLocalFunnel" class="q-btn q-btn-coral" style="min-height:44px;min-width:136px;font-size:12.5px;">🗑️ 清空本地统计</button>' +
        '</div>';

      const resetBtn = document.getElementById('btnResetLocalFunnel');
      if (resetBtn) {
        resetBtn.addEventListener('click', function () {
          resetFunnel();
          renderModalContent();
        });
      }
    }
  }

  function ensureModalDom() {
    if (typeof document === 'undefined') return null;
    let modal = document.getElementById('ddChangelogFunnelModal');
    if (modal) return modal;

    modal = document.createElement('div');
    modal.id = 'ddChangelogFunnelModal';
    modal.className = 'modal-backdrop hidden';
    modal.style.cssText = 'position:fixed;inset:0;z-index:9990;background:rgba(8,6,18,0.82);display:flex;align-items:center;justify-content:center;padding:12px;';
    modal.innerHTML =
      '<div style="width:min(560px,96vw);max-height:86vh;display:flex;flex-direction:column;border-radius:16px;background:linear-gradient(160deg,#1a1233 0%,#100b22 100%);border:1.5px solid rgba(168,85,247,0.55);color:#f8fafc;overflow:hidden;">' +
        '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:11px 14px;border-bottom:1px solid rgba(255,255,255,0.12);">' +
          '<strong style="font-size:15px;color:#fde68a;">📜 版本日志 & 本地漏斗 (' + CURRENT_VERSION + ')</strong>' +
          '<button type="button" id="btnCloseChangelogFunnel" class="q-btn q-btn-coral" style="min-height:44px;min-width:44px;padding:0 12px;">✕</button>' +
        '</div>' +
        '<div style="display:flex;gap:8px;padding:10px 14px 6px;">' +
          '<button type="button" id="ddTabChangelog" class="q-btn q-btn-gold" style="min-height:44px;flex:1;font-size:12.5px;">📜 更新日志</button>' +
          '<button type="button" id="ddTabFunnel" class="q-btn" style="min-height:44px;flex:1;font-size:12.5px;">📊 本地漏斗统计</button>' +
        '</div>' +
        '<div id="ddChangelogFunnelBody" style="padding:10px 14px 14px;overflow-y:auto;flex:1;"></div>' +
      '</div>';
    document.body.appendChild(modal);

    document.getElementById('btnCloseChangelogFunnel').addEventListener('click', closeModal);
    document.getElementById('ddTabChangelog').addEventListener('click', function () {
      _activeTab = 'changelog';
      renderModalContent();
    });
    document.getElementById('ddTabFunnel').addEventListener('click', function () {
      _activeTab = 'funnel';
      renderModalContent();
    });
    modal.addEventListener('click', function (ev) {
      if (ev.target === modal) closeModal();
    });
    return modal;
  }

  function openModal(tab) {
    if (tab === 'changelog' || tab === 'funnel') _activeTab = tab;
    const modal = ensureModalDom();
    if (!modal) return;
    markChangelogSeen();
    modal.classList.remove('hidden');
    modal.style.display = 'flex';
    renderModalContent();
  }

  function closeModal() {
    if (typeof document === 'undefined') return;
    const modal = document.getElementById('ddChangelogFunnelModal');
    if (modal) {
      modal.classList.add('hidden');
      modal.style.display = 'none';
    }
  }

  function mountSettingsEntryButton() {
    if (typeof document === 'undefined') return;
    const bar = document.getElementById('settingsSaveActions');
    if (!bar || document.getElementById('btnOpenChangelogFunnel')) return;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'btnOpenChangelogFunnel';
    btn.className = 'q-btn q-btn-gold';
    btn.style.cssText = 'min-height:44px;min-width:124px;font-size:12px;';
    btn.addEventListener('click', function () { openModal('changelog'); });
    bar.appendChild(btn);
    updateBadgeVisual();
  }

  function boot() {
    recordEvent('session_start');
    if (typeof document !== 'undefined') {
      mountSettingsEntryButton();
    }
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', boot, { once: true });
    } else {
      boot();
    }
  }

  const api = {
    CURRENT_VERSION: CURRENT_VERSION,
    CHANGELOG_ENTRIES: CHANGELOG_ENTRIES,
    loadFunnel: loadFunnel,
    recordEvent: recordEvent,
    resetFunnel: resetFunnel,
    getFunnelSummary: getFunnelSummary,
    hasUnreadChangelog: hasUnreadChangelog,
    markChangelogSeen: markChangelogSeen,
    openModal: openModal,
    closeModal: closeModal,
  };

  global.DDChangelogFunnel = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);

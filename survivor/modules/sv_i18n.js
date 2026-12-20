/* Overload Survivor — Lightweight CN<->EN Bilingual Switcher (single shared observer) */
(function () {
  if (window.__svI18n && window.__svI18n.ready) return;
  const _i18nElC = Object.create(null);
  function _i18nGetEl(id) { const c = _i18nElC[id]; if (c && c.isConnected) return c; const e = document.getElementById(id); return (e && e.isConnected) ? (_i18nElC[id] = e) : e; }
  const _i18nQsC = Object.create(null);
  function _i18nQsa(sel) { return document.querySelectorAll(sel); }
  function _i18nQs(sel) { const c = _i18nQsC[sel]; if (c && c.isConnected) return c; const e = document.querySelector(sel); return (e && e.isConnected) ? (_i18nQsC[sel] = e) : e; }

  const STORAGE_KEY = 'sv_lang_v1';
  let currentLang = 'zh';
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'en' || saved === 'zh') currentLang = saved;
  } catch (_) {}

  // Exact ID -> English text map (original Chinese is snapshotted in dataset.svI18nZh on first switch)
  const ID_TEXT_EN = {
    btnStartReplayTut: '🎓 Tutorial',
    btnRerollStartW: 'Reroll Weapons',
    btnResumeRun: '▶ Resume Run',
    btnStartGame: 'Start Overload',
    btnCloudSaveOpen: '☁ Cloud Save',
    btnExportSave: 'Export Code',
    btnExportSaveFile: 'Download File',
    btnImportSave: 'Import Code',
    btnImportSaveFile: 'Import File',
    btnCloseCloudSave: 'Close',
    btnPause: 'Pause',
    btnEco: 'Eco',
    btnFuseHud: '★ Fuse',
    bossWarnTxt: '⚠ ALERT: Stage Boss arriving (2.0s)',
    stageClearTxt: 'BOSS DEFEATED! Market in 15s',
    btnBannerMarket: 'Market →',
    bossPhase: 'Phase I',
    btnHudMore: 'More▾',
    btnChallenge: 'Trials',
    btnBuild: 'Build',
    btnCodexHud: 'Codex',
    btnMarket: 'Market',
    pcDmgTitle: '📊 DPS Meter',
    btnDmgTab: 'Out',
    btnDmgCat: 'Detail',
    btnDmgMode: '5s DPS',
    btnResume: 'Resume',
    btnPauseBuild: 'Build & Gear',
    btnPauseAutoRules: 'Auto Rules',
    btnPauseArchive: '⚔ Armory',
    btnRestartFromPause: 'Restart Run',
    btnPauseReplayTut: '🎓 Replay Tutorial',
    btnBuildTabGear: 'Gear & Stats',
    btnBuildTabCodex: 'Fusion Codex',
    btnCloseBuild: 'Back to Battle',
    btnCloseAutoRules: 'Done',
    btnCloseArchive: 'Close',
    btnCloseMeta: 'Back',
    btnRestartOver: 'Play Again',
    svRecapMetaJumpBtn: '🧬 Gene Lab',
    btnCancelAutoRestart: 'Cancel Auto-Restart',
    btnCopyRunShare: '📋 Copy Summary',
    btnSaveRunCard: '🖼 Save Share Card (PNG)',
    btnCancelAutoRestart: 'Cancel Auto-Restart',
    btnCurseSelectAll: 'Select All (Gamble Bonus)',
    btnCurseConfirm: 'Confirm & Depart →',
    btnSkipRelic: 'Skip Relic',
    btnCloseChallenge: 'Back to Battle',
    btnBuildTabGear: 'Gear & Stats',
    btnBuildTabCodex: 'Fusion Codex',
    svQuickPickWeaponBtn: 'Weapons',
    btnNextStage: 'Next Stage (Curses) →',
    btnCloudUpload: '☁ Upload Progress',
    btnCloudDownload: '⬇ Pull Cloud Save',
    btnCopyRecoveryKey: '🔑 Recovery Key',
    btnImportRecoveryKey: '📥 Restore Key',
    btnGenPairCode: 'Generate 6-Digit Code',
    btnClaimPairCode: '🔗 Bind & Sync',
    overTitle: 'Overload Terminated · Summary',
  };

  // Buttons that preserve an inner counter <span> (prefix before span)
  const PREFIX_EN = {
    btnOpenMeta: 'Gene Lab (',
    btnOpenArchive: '⚔ Armory (',
  };

  // Selector -> English text map
  const SEL_TEXT_EN = [
    ['#startOverlay .start-hero-sub', 'Roguelite Bullet Heaven · 24 Weapons · 48 Fusions · 16 Sets'],
    ['#startOverlay .ui-compact-only', 'Roguelite Bullet Heaven · 24 Weapons · 48 Fusions · 16 Sets'],
    ['#startHeroBanner [data-hero-tag="sets"]', '16 Sets · 64 Uniques'],
    ['#startHeroBanner [data-hero-tag="idle"]', 'Light Idle · Auto-Pilot'],
    ['#startHeroBanner [data-hero-tag="save"]', 'Auto-Save Resume'],
    ['#startOverlay .ui-compact-only', 'Roguelite Bullet Heaven · 24 Weapons · 48 Fusions · 16 Sets'],
    ['#pauseOverlay .panel-title', 'Paused · Build & Settings'],
    ['#buildOverlay .panel-title', 'Active Build & Equipment'],
    ['#autoRulesOverlay .panel-title', '⚙ Smart Gear Filter & Auto Relics'],
    ['#archiveOverlay .panel-title', '⚔ Permanent Armory & Synthesis'],
    ['#marketOverlay .panel-title', 'Black Market · Underground Armory'],
    ['#metaOverlay .panel-title', 'Gene Lab · Permanent Tech'],
    ['#cloudSaveOverlay h2', '☁ Cloud Save Sync · 6-Digit Pairing'],
    ['#overShareBar > span', '📣 Share Run Summary & Challenge Friends'],
    ['#marketTabs [data-tab="shop"]', 'Skill Shop'],
    ['#marketTabs [data-tab="forge"]', 'Forge & Reroll'],
    ['#marketTabs [data-tab="mods"]', 'Mod Transfer'],
    ['#marketTabs [data-tab="gamble"]', 'Mythic Box'],
    ['#startOverlay .start-save-fold > summary', '☁ Save / Sync ▾'],
  ];

  function swapTextNode(el, enText, toEn) {
    if (!el) return;
    if (toEn) {
      if (el.dataset.svI18nZh == null) el.dataset.svI18nZh = el.textContent || '';
      if (el.textContent !== enText) el.textContent = enText;
    } else if (el.dataset.svI18nZh != null) {
      if (el.textContent !== el.dataset.svI18nZh) el.textContent = el.dataset.svI18nZh;
    }
  }

  function swapPrefixBeforeSpan(el, enPrefix, toEn) {
    if (!el || !el.firstChild || el.firstChild.nodeType !== 3) return;
    if (toEn) {
      if (el.dataset.svI18nPrefixZh == null) el.dataset.svI18nPrefixZh = el.firstChild.nodeValue || '';
      if (el.firstChild.nodeValue !== enPrefix) el.firstChild.nodeValue = enPrefix;
    } else if (el.dataset.svI18nPrefixZh != null) {
      if (el.firstChild.nodeValue !== el.dataset.svI18nPrefixZh) el.firstChild.nodeValue = el.dataset.svI18nPrefixZh;
    }
  }

  function updateToggleButtons() {
    const label = currentLang === 'en' ? '🌐 中文' : '🌐 EN';
    const title = currentLang === 'en' ? 'Switch to Chinese (中文)' : 'Switch to English';
    ['svLangToggleStart', 'svLangTogglePause'].forEach(function (id) {
      const btn = _i18nGetEl(id);
      if (!btn) return;
      if (btn.textContent !== label) btn.textContent = label;
      btn.title = title;
      btn.setAttribute('aria-label', title);
      btn.dataset.lang = currentLang;
    });
  }

  let _applyingLang = false;
  function applyLang(lang, opts) {
    if (_applyingLang) return currentLang;
    _applyingLang = true;
    try {
    const target = lang === 'en' ? 'en' : 'zh';
    const toEn = target === 'en';
    currentLang = target;
    try { document.documentElement.lang = toEn ? 'en' : 'zh-CN'; } catch (_) {}
    try { window.__svLang = target; } catch (_) {}
    try { if (typeof window.__svRefreshStarterBuildsI18n === 'function') window.__svRefreshStarterBuildsI18n(); } catch (_) {}
    try { if (typeof window.__svRefreshFeedbackI18n === 'function') window.__svRefreshFeedbackI18n(); } catch (_) {}
    try { if (typeof window.__svRefreshFunnelI18n === 'function') window.__svRefreshFunnelI18n(); } catch (_) {}
    // R432 BP-R432-P2 (P2-1): Zero residual CJK in EN #hud (#pcDmgEta, #pcDmgList, #pcDmgFoot, hidden #svGrazePill)
    try {
      const _eta = _i18nGetEl('pcDmgEta');
      if (_eta && toEn && /[一-鿿]/.test(_eta.textContent || '')) {
        _eta.textContent = (_eta.textContent || '').replace(/^峰值/, 'Peak').replace(/^峰值单击/, 'Max Hit').replace(/Boss 估算中/, 'Boss Estimating').replace(/预计/, 'Est');
      }
      const _lst = _i18nGetEl('pcDmgList');
      if (_lst && toEn) {
        if (/等待造成伤害/.test(_lst.textContent || '')) {
          const _d0 = _lst.firstElementChild;
          if (_d0) _d0.textContent = 'Waiting for damage...';
        }
        _lst.querySelectorAll('.dmg-p-name').forEach(function (ne) {
          const raw = ne.textContent || '';
          if (/[\u4e00-\u9fff]/.test(raw)) ne.textContent = _translateOverlayText(raw);
        });
      }
      const _ft = _i18nGetEl('pcDmgFoot');
      if (_ft && toEn && /[一-鿿]/.test(_ft.textContent || '')) {
        const _sp = _ft.querySelectorAll('span');
        if (_sp[0]) _sp[0].textContent = (_sp[0].textContent || '').replace(/减伤/g, 'DR').replace(/闪避/g, 'Dodge').replace(/减(\d+%)/g, 'DR $1').replace(/闪(\d+%)/g, 'Dodge $1').replace(/基因/g, 'Gene ');
        if (_sp[1]) _sp[1].textContent = (_sp[1].textContent || '').replace(/暴率/g, 'Crit').replace(/暴(\d+%)/g, 'Crit $1').replace(/穿(\d+%)/g, 'Pen $1').replace(/共鸣/g, 'Res ');
      }
      window.__svHudForceRefresh = true;
      if (typeof window.__svUpdateHud === 'function') window.__svUpdateHud();
      if (typeof window.__svRenderPcDmgPanel === 'function') window.__svRenderPcDmgPanel(true);
      if (window.__svGraze && typeof window.__svGraze.refreshUi === 'function') window.__svGraze.refreshUi();
      if (!(opts && opts.skipOnboardingRender) && window.__svOnboardingGuide && window.__svOnboardingGuide.active && typeof window.__svOnboardingGuide.render === 'function') window.__svOnboardingGuide.render();
    } catch (_) {}
    try { document.documentElement.dataset.svLang = target; } catch (_) {}

    Object.keys(ID_TEXT_EN).forEach(function (id) {
      swapTextNode(_i18nGetEl(id), ID_TEXT_EN[id], toEn);
    });

    Object.keys(PREFIX_EN).forEach(function (id) {
      swapPrefixBeforeSpan(_i18nGetEl(id), PREFIX_EN[id], toEn);
    });

    SEL_TEXT_EN.forEach(function (pair) {
      const el = _i18nQs(pair[0]);
      if (el) swapTextNode(el, pair[1], toEn);
    });

    _i18nQsa('.ui-detail-toggle').forEach(function (el) {
      swapTextNode(el, 'Compact ⇄ Full', toEn);
    });

    // Dynamic quick-start & feedback buttons
    const qs = _i18nGetEl('svQuickStartBtn');
    if (qs) {
      if (toEn) {
        if (qs.dataset.svI18nZh == null) qs.dataset.svI18nZh = qs.textContent || '';
        const diffMatch = (qs.dataset.svI18nZh || '').match(/\(N\d+\)/);
        qs.textContent = '⚡ Quick Start ' + (diffMatch ? diffMatch[0] : '(N1)');
      } else if (qs.dataset.svI18nZh != null) {
        qs.textContent = qs.dataset.svI18nZh;
      }
    }

    const fb = _i18nGetEl('svFeedbackBtn');
    if (fb) {
      const sp = fb.querySelector('span:last-child') || fb;
      swapTextNode(sp, 'Feedback', toEn);
    }
    const bn = _i18nGetEl('bossName');
    if (bn && bn.textContent) {
      if (toEn) {
        if (/[\u4e00-\u9fff]/.test(bn.textContent)) bn.dataset.svI18nZh = bn.textContent;
        bn.textContent = _translateOverlayText(bn.dataset.svI18nZh || bn.textContent);
      } else if (bn.dataset.svI18nZh) {
        bn.textContent = bn.dataset.svI18nZh;
      }
    }

    // Dynamic HUD toggle buttons (View / Aim / Auto-Pause)
    const hudView = _i18nGetEl('btnView');
    if (hudView) {
      if (toEn) {
        if (hudView.dataset.svI18nZh == null) hudView.dataset.svI18nZh = hudView.textContent || '';
        const src = hudView.dataset.svI18nZh || '';
        hudView.textContent = src.indexOf('上帝') >= 0 ? 'View:God' : (src.indexOf('标准') >= 0 ? 'View:Std' : 'View:Wide');
      } else if (hudView.dataset.svI18nZh != null) { hudView.textContent = hudView.dataset.svI18nZh; }
    }
    const hudAim = _i18nGetEl('btnAim');
    if (hudAim) {
      if (toEn) {
        if (hudAim.dataset.svI18nZh == null) hudAim.dataset.svI18nZh = hudAim.textContent || '';
        hudAim.textContent = (hudAim.dataset.svI18nZh || '').indexOf('关') >= 0 ? 'Aim:OFF' : 'Aim:ON';
      } else if (hudAim.dataset.svI18nZh != null) { hudAim.textContent = hudAim.dataset.svI18nZh; }
    }
    const hudAp = _i18nGetEl('btnAutoPause');
    if (hudAp) {
      if (toEn) {
        if (hudAp.dataset.svI18nZh == null) hudAp.dataset.svI18nZh = hudAp.textContent || '';
        hudAp.textContent = (hudAp.dataset.svI18nZh || '').indexOf('关') >= 0 ? 'Auto-Pause:OFF' : 'Auto-Pause:ON';
      } else if (hudAp.dataset.svI18nZh != null) { hudAp.textContent = hudAp.dataset.svI18nZh; }
    }

    const apBtn = _i18nGetEl('svPauseAutoPauseBtn');
    if (apBtn) {
      if (toEn) {
        if (apBtn.dataset.svI18nZh == null) apBtn.dataset.svI18nZh = apBtn.textContent || '';
        const isOff = (apBtn.dataset.svI18nZh || '').indexOf('关') >= 0;
        apBtn.textContent = isOff ? '⏸ Auto-Pause: OFF' : '⏸ Auto-Pause: ON';
      } else if (apBtn.dataset.svI18nZh != null) {
        apBtn.textContent = apBtn.dataset.svI18nZh;
      }
    }

    // R358 BP-R358-1: Close remaining 12 EN buttons on #startOverlay & #pauseOverlay (0 CJK leaks on 360x800)
    const autoCurses = _i18nGetEl('btnAutoAllCurses');
    if (autoCurses) {
      if (toEn) {
        if (autoCurses.dataset.svI18nZh == null) autoCurses.dataset.svI18nZh = autoCurses.textContent || '';
        const isOn = (autoCurses.dataset.svI18nZh || '').indexOf('开') >= 0;
        autoCurses.textContent = isOn ? 'Auto-Curses: ON' : 'Auto-Curses: OFF';
      } else if (autoCurses.dataset.svI18nZh != null) {
        autoCurses.textContent = autoCurses.dataset.svI18nZh;
      }
    }
    const moreDiffs = _i18nGetEl('btnShowMoreDiffs');
    if (moreDiffs) {
      if (toEn) {
        if (moreDiffs.dataset.svI18nZh == null) moreDiffs.dataset.svI18nZh = moreDiffs.textContent || '';
        const isHide = (moreDiffs.dataset.svI18nZh || '').indexOf('收起') >= 0;
        moreDiffs.textContent = isHide ? 'Hide N4–N6 ▴' : 'More N4–N6 ▾';
      } else if (moreDiffs.dataset.svI18nZh != null) {
        moreDiffs.textContent = moreDiffs.dataset.svI18nZh;
      }
    }
    const turboBtn = _i18nGetEl('svTurboModeBtn');
    if (turboBtn) {
      if (toEn) {
        if (turboBtn.dataset.svI18nZh == null) turboBtn.dataset.svI18nZh = turboBtn.textContent || '';
        const isOn = (turboBtn.dataset.svI18nZh || '').indexOf('开') >= 0;
        turboBtn.textContent = isOn ? '⏱ 10m Turbo: ON' : '⏱ 10m Turbo: OFF';
      } else if (turboBtn.dataset.svI18nZh != null) {
        turboBtn.textContent = turboBtn.dataset.svI18nZh;
      }
    }
    const bgmBtn = _i18nGetEl('svPauseBgmToggleBtn');
    if (bgmBtn) {
      if (toEn) {
        if (bgmBtn.dataset.svI18nZh == null) bgmBtn.dataset.svI18nZh = bgmBtn.textContent || '';
        const isOff = (bgmBtn.dataset.svI18nZh || '').indexOf('关') >= 0;
        bgmBtn.textContent = isOff ? '🎵 BGM: OFF' : '🎵 BGM: ON';
      } else if (bgmBtn.dataset.svI18nZh != null) {
        bgmBtn.textContent = bgmBtn.dataset.svI18nZh;
      }
    }
    // R360 BP-R360-1: Skip #svTurboModeBtn in starter-pill loop (prevents '10Build:Build') & translate sticky bar + section headers
    _i18nQsa('#startOverlay .sv-starter-pill').forEach(function (pill) {
      if (pill.id === 'svTurboModeBtn') return;
      if (toEn) {
        if (pill.dataset.svI18nZh == null) pill.dataset.svI18nZh = pill.textContent || '';
        const src = pill.dataset.svI18nZh || '';
        const readyTag = src.indexOf('即刻成核') >= 0 ? ' ★Ready' : '';
        if (src.indexOf('磁轨雷暴') >= 0) pill.textContent = '⚡ Railstorm · Pulse+Arc' + readyTag;
        else if (src.indexOf('熔火蜂刃') >= 0) pill.textContent = '🔥 Magma Swarm · Blade+Bees' + readyTag;
        else if (src.indexOf('极寒碎冰') >= 0) pill.textContent = '❄ Frost Nova · Beam+Core' + readyTag;
      } else if (pill.dataset.svI18nZh != null) {
        pill.textContent = pill.dataset.svI18nZh;
      }
    });
    // R360 BP-R360-1+: Translate remaining 4 combat HUD buttons (btnDash, svBuildHudBtn, svClarityBtn, btnBossSkillDrawer)
    const dashBtn = _i18nGetEl('btnDash');
    if (dashBtn) {
      if (toEn) {
        if (dashBtn.dataset.svI18nZh == null) dashBtn.dataset.svI18nZh = dashBtn.innerHTML || '';
        dashBtn.innerHTML = (dashBtn.dataset.svI18nZh || '').replace(/冲刺/g, 'DASH');
      } else if (dashBtn.dataset.svI18nZh != null) {
        dashBtn.innerHTML = dashBtn.dataset.svI18nZh;
      }
    }
    const buildHudBtn = _i18nGetEl('svBuildHudBtn');
    if (buildHudBtn) {
      if (toEn) {
        if (buildHudBtn.dataset.svI18nZh == null) buildHudBtn.dataset.svI18nZh = buildHudBtn.textContent || '';
        buildHudBtn.textContent = (buildHudBtn.dataset.svI18nZh || '').replace(/构筑/g, 'Build');
      } else if (buildHudBtn.dataset.svI18nZh != null) {
        buildHudBtn.textContent = buildHudBtn.dataset.svI18nZh;
      }
    }
    const clarityBtn = _i18nGetEl('svClarityBtn');
    if (clarityBtn) {
      if (toEn) {
        if (clarityBtn.dataset.svI18nZh == null) clarityBtn.dataset.svI18nZh = clarityBtn.textContent || '';
        const srcC = clarityBtn.dataset.svI18nZh || '';
        clarityBtn.textContent = srcC.indexOf('开') >= 0 ? '👁 Clarity: ON' : '👁 Clarity: OFF';
      } else if (clarityBtn.dataset.svI18nZh != null) {
        clarityBtn.textContent = clarityBtn.dataset.svI18nZh;
      }
    }
    const bossSkillBtn = _i18nGetEl('btnBossSkillDrawer');
    if (bossSkillBtn) {
      if (toEn) {
        if (bossSkillBtn.dataset.svI18nZh == null) bossSkillBtn.dataset.svI18nZh = bossSkillBtn.textContent || '';
        bossSkillBtn.textContent = (bossSkillBtn.dataset.svI18nZh || '')
          .replace(/技能/g, 'Skills').replace(/生命/g, 'HP').replace(/伤害/g, 'DMG').replace(/护甲/g, 'ARM').replace(/速度/g, 'SPD').replace(/主/g, 'A').replace(/反/g, 'C').replace(/被/g, 'P');
      } else if (bossSkillBtn.dataset.svI18nZh != null) {
        bossSkillBtn.textContent = bossSkillBtn.dataset.svI18nZh;
      }
    }
    const fbBtn = _i18nGetEl('svFeedbackBtn');
    if (fbBtn) {
      if (toEn) {
        if (fbBtn.dataset.svI18nZh == null) fbBtn.dataset.svI18nZh = fbBtn.textContent || '';
        fbBtn.textContent = '💬 Feedback';
      } else if (fbBtn.dataset.svI18nZh != null) {
        fbBtn.textContent = fbBtn.dataset.svI18nZh;
      }
    }
    const quickScroll = _i18nGetEl('svQuickScrollBtn');
    if (quickScroll) {
      if (toEn) {
        if (quickScroll.dataset.svI18nZh == null) quickScroll.dataset.svI18nZh = quickScroll.textContent || '';
        quickScroll.textContent = 'Weapons';
      } else if (quickScroll.dataset.svI18nZh != null) {
        quickScroll.textContent = quickScroll.dataset.svI18nZh;
      }
    }
    const quickStart = _i18nGetEl('svQuickStartBtn');
    if (quickStart) {
      if (toEn) {
        if (quickStart.dataset.svI18nZh == null) quickStart.dataset.svI18nZh = quickStart.textContent || '';
        const dm = (quickStart.dataset.svI18nZh || '').match(/\(N\d+\)/);
        const dTag = dm ? ' ' + dm[0] : '';
        const isWide = (quickStart.dataset.svI18nZh || '').indexOf('启动超载') >= 0;
        quickStart.textContent = isWide ? ('⚡ Quick Play' + dTag + ' · Start') : ('⚡ Quick Play' + dTag);
      } else if (quickStart.dataset.svI18nZh != null) {
        quickStart.textContent = quickStart.dataset.svI18nZh;
      }
    }
    const headerSwaps = [
      ['1. 选择难度系数', '1. Select Difficulty (Enemy Scaling & Loot):'],
      ['2. 选择初始核心武器', '2. Starter Weapon (4 Random, Up to 6 In-Run):'],
      ['热门融合流派', 'Popular Fusions:'],
      ['生涯进度', 'Career Progress'],
    ];
    _i18nQsa('#startOverlay .sec-title, #startOverlay .starter-builds-label, #startOverlay #svStartCareerChip').forEach(function (el) {
      if (toEn) {
        if (el.dataset.svI18nZh == null) el.dataset.svI18nZh = el.textContent || '';
        const src = el.dataset.svI18nZh || '';
        for (let hi = 0; hi < headerSwaps.length; hi++) {
          if (src.indexOf(headerSwaps[hi][0]) >= 0) {
            if (headerSwaps[hi][0] === '生涯进度') {
              const m = src.match(/(\d+\/\d+)/);
              el.textContent = '🏅 Career ' + (m ? m[1] : '');
              el.style.maxWidth = '100%';
              el.style.overflow = 'hidden';
              el.style.textOverflow = 'ellipsis';
            } else {
              el.textContent = headerSwaps[hi][1];
            }
            break;
          }
        }
      } else if (el.dataset.svI18nZh != null) {
        el.textContent = el.dataset.svI18nZh;
      }
    });
    const pauseStatPairs = [
      [/击杀/g, 'Kills'], [/武器/g, 'Weapons'], [/超武/g, 'Fusions'],
      [/火力/g, 'PWR'], [/迅捷/g, 'AGI'], [/异能/g, 'ARC'], [/套装共鸣/g, 'Set Bonus'],
    ];
    _i18nQsa('#pauseOverlay .stat-lbl, #pauseOverlay .sec-title, #pauseOverlay h3, #pauseOverlay .pause-stat-label').forEach(function (el) {
      if (el.children && el.children.length > 0) return;
      if (toEn) {
        if (el.dataset.svI18nZh == null) el.dataset.svI18nZh = el.textContent || '';
        let t = el.dataset.svI18nZh || '';
        for (let pi = 0; pi < pauseStatPairs.length; pi++) t = t.replace(pauseStatPairs[pi][0], pauseStatPairs[pi][1]);
        if (t !== el.textContent) el.textContent = t;
      } else if (el.dataset.svI18nZh != null) {
        el.textContent = el.dataset.svI18nZh;
      }
    });
    const exactPauseMap = {
      '关闭': 'Off',
      '全部分解': 'Salvage All',
      '低战力': 'Low PWR',
      '暗金以下全分': 'Sub-Mythic',
      '手动': 'Manual',
      '自动': 'Auto',
      '关闭自动': 'Auto Off',
    };
    _i18nQsa('#pauseOverlay button').forEach(function (btn) {
      if (btn.id === 'svLangTogglePause') return;
      if (toEn) {
        const curTxt = (btn.textContent || '').trim();
        if (!/[\u4e00-\u9fff]/.test(curTxt)) return;
        if (btn.dataset.svI18nZh == null) btn.dataset.svI18nZh = btn.textContent || '';
        const src = (btn.dataset.svI18nZh || '').trim();
        if (exactPauseMap[src]) {
          btn.textContent = exactPauseMap[src];
        } else if (/Lv\.\d+/.test(src)) {
          const lvM = src.match(/Lv\.\d+/);
          const iconM = src.match(/^[^\u4e00-\u9fffA-Za-z0-9]+/);
          const wNames = {
            '脉冲主炮': 'Pulse Cannon', '连锁电弧': 'Chain Arc', '环绕光刃': 'Orbit Blade',
            '追踪蜂群': 'Homing Swarm', '极寒冻光束': 'Cryo Beam', '高爆破甲弹': 'Ap Blast', '重装散射阵列': 'Scatter Arc', '极寒穿甲弹': 'Cryo Slug', '超载贯穿射线': 'Overdrive Beam', '无限弹幕风暴': 'Bullet Storm', '磁轨重炮弹': 'Rail Overload', 'Ω 终极弹幕矩阵': 'Omega Barrage', '离子解离炮': 'Ion Disruptor', '超维磁轨炮': 'Hyper Rail', '巨刃反伤流': 'Titan Reflect', '命中分裂飞刃流': 'Split Daggers', '相位瞬影刃': 'Phase Shift', '熔火破甲锯轮': 'Molten Saw', '万刃潮汐风暴': 'Blade Tempest', '猩红吸血环': 'Blood Ring', '星环双层刃阵': 'Stellar Blades', '绝对防御刃幕': 'Aegis Vortex', '死神收割轮': 'Reaper Wheel', '高压过载流': 'High Volt', '雷网扩散流': 'Arc Web', '霜雷交织链': 'Frost Arc', '天罚破甲落雷': 'Sky Smite', '永动磁暴链': 'Perma Storm', '超频高压网': 'Arc Overclock', '宙斯雷域觉醒': 'Zeus Domain', '超导共振链': 'Superconductor', '等离子磁网': 'Plasma Web', '熔毁蜂群': 'Thermite Hive', '极速猎杀蜂': 'Hunter Killer', '电磁干扰蜂': 'Shock Swarm', '母巢分裂流': 'Brood Split', '零度冰蜂潮': 'Cryo Swarm', '蜂王重装母舰': 'Swarm King', '纳米蚀骨蜂云': 'Nanite Cloud', '时停冰蜂群': 'Chrono Bees', '主宰自爆母巢': 'Overlord Hive', '坍缩黑洞': 'Void Hole', '聚怪斩杀流': 'Execute Pull', '冰冻领域流': 'Frost Domain', '重力破甲碾压': 'Gravity Crush', '超新星坍缩': 'Supernova', '双星射线奇点': 'Twin Singularity', '深渊虚空裂隙': 'Abyss Rift', '视界吞噬奇点': 'Event Horizon', '类星体双极喷流': 'Quasar Burst', '熵寂绝灭领域': 'Entropy Collapse', '棱镜折射阵': 'Prism Refract', '重炮护盾堡垒': 'Bastion Beam', '极寒聚焦炮': 'Cryo Turret', '轨道激光电网': 'Orbital Grid', '自爆子机母舰': 'Drone Carrier', '超能天基炮塔': 'Hyper Laser', '星舰护卫矩阵': 'Aegis Fleet', '全息折射舰队': 'Prism Fleet', '轨道歼星阵列': 'Siege Orbit', '献祭血刃': 'Blood Reaver', '猩红死契流': 'Crimson Pact', '血浪狂潮流': 'Blood Wave', '幻影双连血斩': 'Phantom Slash', '深渊残血收割': 'Abyss Reap', '血盾超载流': 'Sanguine Aegis', '血爆异常引燃': 'Crimson Nova', '猩红战神觉醒': 'Blood God', '裂魂双弧斩': 'Soul Cleave', '血海弹幕风暴': 'Crimson Storm', '光谱三棱分束': 'Chromatic Split', '聚光熔毁流': 'Focus Burn', '灼热熔晶光束': 'Thermal Prism', '全息棱镜炮阵': 'Crystal Matrix', '伽马射线过载': 'Gamma Nova', '全屏折射风暴': 'Orbital Prism', '全光谱灾变': 'Rainbow Cataclysm', '镜像棱镜编队': 'Mirror Labyrinth', '恒星湮灭主束': 'Solar Annihilate', '冰川壁垒': 'Glacier Shield', '寒冰晶刺': 'Ice Shards', '永冻领域': 'Permafrost', '绝对零度脉冲': 'Absolute Zero', '暴风雪双环': 'Blizzard Ring', '寒晶反射甲': 'Cryo Aegis', '极地灾变星': 'Arctic Nova', '冰霜君主冠': 'Frost Monarch', '碎冰连锁风暴': 'Shatter Storm', '强酸腐蚀池': 'Acid Pool', '三联毒液弹': 'Venom Fan', '剧毒爆裂弹': 'Toxic Burst', '瘟疫孢子云': 'Plague Cloud', '分子溶甲酸': 'Melt Armor', '神经麻痹毒': 'Neuro Toxin', '生化末日潮': 'Bio Cataclysm', '剧毒蛇王炮': 'Viper King', '腐蚀生命虹吸': 'Corrosive Leech', '量子光矛': 'Chrono Lance', '双联光矛': 'Twin Lance', '破甲穿星': 'Sunder Lance', '相位充能矛': 'Chrono Aegis', '虚空贯通': 'Void Pierce', '雷霆长矛': 'Shock Spear', '极寒穿刺矛': 'Frost Lance', 'Ω 弑神星矛': 'Omega Lance', '光矛齐射阵': 'Lance Rain', '时空断罪矛': 'Time Reap Lance', '集束炮弹': 'Cluster Shell', '铝热重弹': 'Thermite Shell', '引力弹坑': 'Gravity Well', '震荡地裂': 'Quake Mortar', '急速火力覆盖': 'Rapid Barrage', '电离迫击弹': 'Plasma Mortar', 'Ω 天基核爆': 'Orbital Nuke', '苍穹洗地': 'Skyfall Salvo', '壁垒护航炮': 'Bastion Barrage', '相位星轮': 'Phantom Chakram', '三星连环': 'Tri Chakram', '锯齿相位刃': 'Bleed Edge', '淬毒星轮': 'Venom Chakram', '雷暴星环': 'Storm Chakram', '无限折射': 'Hyper Bounce', '寒霜回旋轮': 'Frost Chakram', 'Ω 银河星轮狱': 'Omega Chakram', '相位收割阵': 'Phase Vortex', '星盾环流': 'Aegis Chakram', '聚变霰弹炮': 'Nova Shotgun', '重型独头弹': 'Heavy Buckshot', '广域风暴筒': 'Wide Barrage', '急冻霰弹': 'Cryo Buckshot', '龙息聚变弹': 'Dragon Breath', '自动装填机': 'Auto Loader', '电离霰弹': 'Shock Buckshot', 'Ω 炼狱十二联': 'Omega Hellfire', '震荡冲击炮': 'Shatter Blast', '嗜血聚变筒': 'Vamp Buckshot', '双膛磁轨': 'Twin Rail', '弱点锁定芯': 'Headshot Core', '超导冻弹': 'Cryo Rail', '磁暴穿心': 'Rail Shock', '超频弹匣': 'Overclock Mag', '战术狙击盾': 'Sniper Aegis', 'Ω 弑神轨炮': 'Omega Sniper', '三联狙击阵': 'Triple Rail', '奇点狙击炮': 'Singularity Rail', '炼狱喷火器': 'Flame Thrower', '凝固汽油喷口': 'Napalm Jet', '广角烈焰扇': 'Wide Flame', '毒焰喷口': 'Toxic Flame', '蓝焰融甲': 'Blue Flame', '烈焰回环': 'Inferno Ring', '炎盾护体': 'Flame Aegis', 'Ω 地狱焚天火': 'Omega Inferno', '火龙风暴': 'Dragon Storm', '日冕爆裂焰': 'Solar Flare', '特斯拉雷塔': 'Tesla Coil', '双极线圈': 'Dual Coil', '静电力场': 'Static Field', '破甲电塔': 'Sunder Coil', '超导蓄能': 'Super Cond', 'EMP清弹塔': 'Emp Coil', '超冷雷塔': 'Frost Coil', 'Ω 雷神矩阵塔': 'Omega Tesla', '雷电圣盾塔': 'Storm Aegis', '超载磁暴核': 'Overdrive Coil', '双束冻光': 'Twin Cryo', '深度急冻': 'Deep Freeze', '冰晶护盾束': 'Cryo Shield Beam', '冰晶折射': 'Prism Ice', '绝对超导': 'Zero Cd', '冰雷共振束': 'Cryo Arc Beam', 'Ω 冰川纪射线': 'Omega Glacier', '永冬光环': 'Frost Halo', '极地三联束': 'Glacier Nova Beam', '双月连斩': 'Double Scythe', '死神裂伤': 'Reaper Bleed', '瘟疫死神镰': 'Venom Scythe', '虚空勾魂': 'Void Pull', '噬魂吸血': 'Soul Leech', '寒冬死神镰': 'Frost Scythe', 'Ω 终末死神镰': 'Omega Reaper', '日蚀月牙阵': 'Eclipse Slash', '虚空风暴镰': 'Void Storm Scythe', '纳米蚀云器': 'Nanite Cloud', '强酸蚀雾': 'Acid Cloud', '双生毒云': 'Twin Cloud', '电磁毒云': 'Shock Cloud', '纳米殉爆': 'Bio Explode', '全域腐化': 'Corrode Aura', '蜂群孢子云': 'Swarm Cloud', 'Ω 灰蛊灭世云': 'Omega Plague', '纳米反哺雾': 'Nano Repair', '灾厄三联云': 'Cataclysm Cloud', '离子轨道炮': 'Ion Cannon', '聚能光柱': 'Ion Focus', '连锁离子爆': 'Ion Spread', '极寒离子柱': 'Cryo Ion', '快速充能核': 'Fast Charge', '离子清场波': 'Emp Blast', '双轨离子打击': 'Twin Ion', 'Ω 太阳风暴炮': 'Omega Ion', '天基圣盾柱': 'Orbital Aegis', '奇点天基炮': 'Ion Singularity', '等离子星环炮': 'Plasma Nova', '四联星环齐射': 'Nova Fan', '超新星震爆弹': 'Nova Blast', '磁暴电离环': 'Nova Spark', '全周星环脉冲': 'Nova Ring', '蓝巨星冻爆': 'Nova Cryo', '聚变护盾充能': 'Nova Siphon', '恒星灾变齐射': 'Solar Cataclysm', '脉冲星磁暴阵': 'Pulsar Storm', '类星体坍缩弹': 'Quasar Core', '圣盾脉冲锤': 'Aegis Hammer', '荆棘反震波': 'Ah Thorns', '圣盾清弹环': 'Ah Ward', '感电震地': 'Ah Shock Slam', '血盾转换': 'Ah Blood Shield', '全向弹反波': 'Ah Reflect Nova', '聚怪重锤': 'Ah Gravity Slam', 'Ω 圣盾神域': 'Ah Omega Aegis', 'Ω 血狱重锤': 'Ah Omega Blood', 'Ω 终极弹反': 'Ah Omega Counter', '衰变裂核': 'Sc Curse Core', '贯甲重射线': 'Sc Ap Beam', '零度奇点': 'Sc Cryo Well', '双生奇点': 'Sc Twin Rift', '裂变二爆': 'Sc Fission Burst', '重炮架设': 'Sc Siege Lock', 'Ω 终焉奇点炮': 'Sc Omega Collapse', 'Ω 虚空折射炮': 'Sc Omega Prism', 'Ω 熵增寂灭炮': 'Sc Omega Annihilate', '棱镜折射激光': 'Prism Laser', '极寒冰核': 'Frost Core',
    '广角': 'Wide',
    '破甲超导液': 'Oil Sunder',
    '纳米充能液': 'Oil Shield',
    '元素增效液': 'Oil Status',
    '冰火催化液': 'Oil Wet Oil',
    '虚空衰变液': 'Oil Void Curse',
    '巨构穿刺液': 'Oil Boss',
    '极寒凝结液': 'Oil Frost',
    '超频冷却液': 'Oil Haste',
    '相位护盾波': 'Wt Shield',
    '重甲龟壳波': 'Wt Armor',
    '再生潮汐波': 'Wt Regen',
    '极速突袭波': 'Wt Haste',
    '高能自爆波': 'Wt Volatile',
    '重甲堡垒': 'Fortified',
    '奥术魔免': 'Arcane',
    '虚灵相位': 'Ethereal',
    '机械抗控': 'Mechanical',
    '异虫狂潮': 'Swarm',
    '超载等离子爆': 'Rx2 Burn Shock',
    '极温融化爆': 'Rx2 Burn Freeze',
    '熔甲穿刺': 'Rx2 Burn Sunder',
    '毒气轰燃': 'Rx2 Burn Poison',
    '焦血沸腾': 'Rx2 Burn Bleed',
    '恒星坍缩': 'Rx2 Burn Void',
    '诅咒冥火': 'Rx2 Burn Curse',
    '极寒超导': 'Rx2 Shock Freeze',
    '电磁穿甲雷': 'Rx2 Shock Sunder',
    '猩红电刑': 'Rx2 Shock Bleed',
    '奇点磁暴': 'Rx2 Shock Void',
    '相位消弹雷': 'Rx2 Shock Curse',
    '脆裂碎甲': 'Rx2 Freeze Sunder',
    '冻瘴瘟疫': 'Rx2 Freeze Poison',
    '血晶穿刺': 'Rx2 Freeze Bleed',
    '绝对零域': 'Rx2 Freeze Void',
    '断骨重创': 'Rx2 Sunder Bleed',
    '重力崩甲': 'Rx2 Sunder Void',
    '剧毒坏疽': 'Rx2 Poison Bleed',
    '深渊毒巢': 'Rx2 Poison Void',
    '瘟疫蚀魂': 'Rx2 Poison Curse',
    '暗血虹吸': 'Rx2 Bleed Void',
    '鲜血献祭': 'Rx2 Bleed Curse',
    '终焉坍缩': 'Rx2 Void Curse',
    '绝对超导崩甲': 'Rx3 Superconduct Shatter',
    '零度奇点雷暴': 'Rx3 Cryo Singularity Arc',
    '极寒熵增雷狱': 'Rx3 Storm Entropy',
    '寂灭超新星': 'Rx3 Supernova Collapse',
    '相位寂灭清屏': 'Rx3 Phase Annihilation',
    '零维终焉冻结': 'Rx3 Zero Dimension',
    '猩红瘟疫大祭': 'Rx3 Plague Sacrifice',
    '深渊腐血吞噬': 'Rx3 Abyssal Necrosis',
    '凋零冥火毒爆': 'Rx3 Blight Hellfire',
    '等离子穿甲核爆': 'Rx3 Plasma Overload',
    '三相元素超新星': 'Rx3 Tri Element Nova',
    '剧毒恒星轰燃': 'Rx3 Toxic Starfall',
    '业火血祭狂爆': 'Rx3 Blood Hellfire',
    '断骨献祭处决': 'Rx3 Execution Ritual',
    '猩红磁暴血涡': 'Rx3 Crimson Singularity',
    '异常·': 'Status·',
            '轨道重炮': 'Orbital Cannon', '浮游炮台': 'Hover Turret', '电磁狙击枪': 'Rail Sniper',
            '腐蚀毒炮': 'Acid Mortar', '奇点裂解炮': 'Singularity', '虚空死神镰': 'Void Scythe',
            '炎阳火球': 'Solar Orb', '裂变飞刃': 'Split Glaive', '量子护盾': 'Quantum Aegis',
            '雷霆法阵': 'Storm Sigil', '星辰光矢': 'Starlight Bow', '暗影飞镖': 'Shadow Shuriken'
          };
          let enW = 'Weapon';
          for (const zhW in wNames) { if (src.indexOf(zhW) >= 0) { enW = wNames[zhW]; break; } }
          btn.textContent = ((iconM ? iconM[0].trim() + ' ' : '⚔ ') + enW + ' ' + (lvM ? lvM[0] : '')).trim();
        } else {
          btn.textContent = src.replace(/[\u4e00-\u9fff]+/g, 'Opt').trim();
        }
      } else if (btn.dataset.svI18nZh != null) {
        btn.textContent = btn.dataset.svI18nZh;
      }
    });

    // R362 BP-R362-1 (ADV-R361-P1-01): Translate #btnTutSkip, #btnTutNext, #buildOverlay filter pills, and #pauseOverlay <summary> headers
    const tutSkip = _i18nGetEl('btnTutSkip');
    if (tutSkip) {
      if (toEn) {
        if (tutSkip.dataset.svI18nZh == null) tutSkip.dataset.svI18nZh = tutSkip.textContent || '跳过教程';
        tutSkip.textContent = 'Skip';
      } else if (tutSkip.dataset.svI18nZh != null) {
        tutSkip.textContent = tutSkip.dataset.svI18nZh;
      }
    }
    const tutNext = _i18nGetEl('btnTutNext');
    if (tutNext) {
      if (toEn) {
        if (tutNext.dataset.svI18nZh == null) tutNext.dataset.svI18nZh = tutNext.textContent || '下一步';
        const srcN = (tutNext.dataset.svI18nZh || '').trim();
        tutNext.textContent = /完成|开始|知道/.test(srcN) ? 'Got it!' : 'Next';
      } else if (tutNext.dataset.svI18nZh != null) {
        tutNext.textContent = tutNext.dataset.svI18nZh;
      }
    }
    _i18nQsa('#buildOverlay .sv-build-qfilter-btn').forEach(function (fb) {
      const fk = fb.dataset.filterKey || '';
      const cntM = (fb.textContent || '').match(/\(\d+\)/);
      const cntS = cntM ? (' ' + cntM[0]) : '';
      if (toEn) {
        if (fb.dataset.svI18nZh == null && /[\u4e00-\u9fff]/.test(fb.textContent || '')) fb.dataset.svI18nZh = fb.textContent || '';
        if (fk === 'all' || /全部/.test(fb.textContent || '')) fb.textContent = 'All' + cntS;
        else if (fk === 'high' || /传说|神话/.test(fb.textContent || '')) fb.textContent = 'Mythic/Legend' + cntS;
        else if (fk === 'set' || /套装/.test(fb.textContent || '')) fb.textContent = 'Set Gear' + cntS;
      } else {
        if (fk === 'all') fb.textContent = '全部' + cntS;
        else if (fk === 'high') fb.textContent = '传说/神话' + cntS;
        else if (fk === 'set') fb.textContent = '套装件' + cntS;
        else if (fb.dataset.svI18nZh != null) fb.textContent = fb.dataset.svI18nZh;
      }
    });
    _i18nQsa('#pauseOverlay summary').forEach(function (sm) {
      if (toEn) {
        const curS = (sm.textContent || '').trim();
        if (/[\u4e00-\u9fff]/.test(curS)) sm.dataset.svI18nZh = curS;
        const srcS = (sm.dataset.svI18nZh || curS).trim();
        if (!/[\u4e00-\u9fff]/.test(srcS)) return;
        if (srcS.indexOf('展开局内属性明细') >= 0) {
          sm.textContent = '▸ Combat Stats Breakdown';
        } else if (srcS.indexOf('组合技与被动羁绊') >= 0) {
          const m1 = srcS.match(/武器\s*(\d+)/), m2 = srcS.match(/被动\s*(\d+)/), m3 = srcS.match(/征途\s*([\d,.kKmM]+\/[\d,.kKmM]+)/);
          sm.textContent = '✦ Synergies & Passives (Wpn ' + (m1 ? m1[1] : '0') + ' · Pass ' + (m2 ? m2[1] : '0') + ' · Quest ' + (m3 ? m3[1] : '0/50') + ')';
        } else if (srcS.indexOf('秘宝') >= 0 && srcS.indexOf('触发') >= 0) {
          const r1 = srcS.match(/秘宝\s*(\d+)/), r2 = srcS.match(/暗金\s*(\d+)/), r3 = srcS.match(/触发\s*(\d+)/);
          sm.textContent = '⚡ Relics / Uniques / Triggers (Relic ' + (r1 ? r1[1] : '0') + ' · Unique ' + (r2 ? r2[1] : '0') + ' · Trig ' + (r3 ? r3[1] : '0') + ')';
        } else if (srcS.indexOf('自动化与挂机开关') >= 0) {
          sm.textContent = '⚙ Automation & Auto-Idle (Combat / Market / System)';
        }
      } else if (sm.dataset.svI18nZh != null) {
        sm.textContent = sm.dataset.svI18nZh;
      }
    });

    // R363 Red Team Gate 1+4: Translate #levelOverlay controls & 4 secondary modal titles (#levelOverlay, #curseOverlay, #relicOverlay, #challengeOverlay)
    const lvAuto = _i18nGetEl('btnLvAutoPick');
    if (lvAuto) {
      if (toEn) {
        const curA = (lvAuto.textContent || '').trim();
        if (/[\u4e00-\u9fff]/.test(curA)) lvAuto.dataset.svI18nZh = curA;
        const srcA = (lvAuto.dataset.svI18nZh || curA);
        lvAuto.textContent = srcA.indexOf('开') >= 0 ? 'Auto-Pick: ON' : 'Auto-Pick: OFF';
      } else if (lvAuto.dataset.svI18nZh != null) {
        lvAuto.textContent = lvAuto.dataset.svI18nZh;
      }
    }
    const lvReroll = _i18nGetEl('btnLvReroll');
    if (lvReroll) {
      if (toEn) {
        const curR = (lvReroll.textContent || '').trim();
        if (/[\u4e00-\u9fff]/.test(curR)) lvReroll.dataset.svI18nZh = curR;
        const mR = (lvReroll.dataset.svI18nZh || curR).match(/\(\d+\)/);
        lvReroll.textContent = 'Reroll' + (mR ? (' ' + mR[0]) : '');
      } else if (lvReroll.dataset.svI18nZh != null) {
        lvReroll.textContent = lvReroll.dataset.svI18nZh;
      }
    }
    const lvClose = _i18nGetEl('btnLvQuickClose');
    if (lvClose) {
      if (toEn) {
        if (lvClose.dataset.svI18nZh == null) lvClose.dataset.svI18nZh = lvClose.textContent || '关闭返回';
        lvClose.textContent = 'Close';
      } else if (lvClose.dataset.svI18nZh != null) {
        lvClose.textContent = lvClose.dataset.svI18nZh;
      }
    }
    const lvBadge = _i18nGetEl('lvModalBadge');
    if (lvBadge) {
      if (toEn) {
        if (lvBadge.dataset.svI18nZh == null) lvBadge.dataset.svI18nZh = lvBadge.textContent || '3选1';
        lvBadge.textContent = 'Pick 1 of 3';
      } else if (lvBadge.dataset.svI18nZh != null) {
        lvBadge.textContent = lvBadge.dataset.svI18nZh;
      }
    }
    const modalTitles = [
      ['#levelOverlay h2, #levelOverlay h3, #levelOverlay .panel-title', 'Neural Overclock · Level Up'],
      ['#curseOverlay h2, #curseOverlay h3, #curseOverlay .panel-title', 'Next Stage Curses · Stacking (Multi-Select)'],
      ['#relicOverlay h2, #relicOverlay h3, #relicOverlay .panel-title', '★ Singularity Relic Vault · Pick 1 of 3'],
      ['#challengeOverlay h2, #challengeOverlay h3, #challengeOverlay .panel-title', 'Endless Trials · Active Challenges']
    ];
    for (let mi = 0; mi < modalTitles.length; mi++) {
      const mt = _i18nQs(modalTitles[mi][0]);
      if (!mt) continue;
      if (toEn) {
        if (mt.dataset.svI18nZh == null && /[\u4e00-\u9fff]/.test(mt.textContent || '')) mt.dataset.svI18nZh = mt.textContent || '';
        mt.textContent = modalTitles[mi][1];
      } else if (mt.dataset.svI18nZh != null) {
        mt.textContent = mt.dataset.svI18nZh;
      }
    }

    // R364 BP-R364-1 (ADV-R363-P1-01): Close final 7 EN button leaks in #metaOverlay (2) & #archiveOverlay (5)
    const metaMax = _i18nGetEl('btnMetaMaxAll');
    if (metaMax) {
      if (toEn) {
        if (metaMax.dataset.svI18nZh == null && /[\u4e00-\u9fff]/.test(metaMax.textContent || '')) metaMax.dataset.svI18nZh = metaMax.textContent || '';
        metaMax.textContent = '⚡ Max All';
      } else if (metaMax.dataset.svI18nZh != null) {
        metaMax.textContent = metaMax.dataset.svI18nZh;
      }
    }
    ['svMetaOneHandBackBtn', 'svArchiveOneHandBackBtn'].forEach(function (bid) {
      const b = _i18nGetEl(bid);
      if (!b) return;
      if (toEn) {
        if (b.dataset.svI18nZh == null && /[\u4e00-\u9fff]/.test(b.textContent || '')) b.dataset.svI18nZh = b.textContent || '';
        b.textContent = '← Back';
      } else if (b.dataset.svI18nZh != null) {
        b.textContent = b.dataset.svI18nZh;
      }
    });
    _i18nQsa('#archiveOverlay button').forEach(function (ab) {
      if (ab.id === 'svArchiveOneHandBackBtn') return;
      const curT = (ab.textContent || '').trim();
      const cntM = curT.match(/\(\d+\)/);
      const cntS = cntM ? (' ' + cntM[0]) : '';
      if (toEn) {
        if (!/[\u4e00-\u9fff]/.test(curT)) return;
        if (ab.dataset.svI18nZh == null) ab.dataset.svI18nZh = curT;
        if (curT.indexOf('全部') === 0) ab.textContent = 'All' + cntS;
        else if (curT.indexOf('已拥有') === 0) ab.textContent = 'Owned' + cntS;
        else if (curT.indexOf('已装备') === 0) ab.textContent = 'Equipped' + cntS;
        else if (curT.indexOf('可升级') >= 0) ab.textContent = 'Upgradable' + cntS;
      } else if (ab.dataset.svI18nZh != null) {
        ab.textContent = ab.dataset.svI18nZh;
      }
    });

    // R365 BP-R365-1 (ADV-R364-P2-01): Translate non-button status badges in #metaOverlay & #archiveOverlay (zero new DOM)
    const metaShard = _i18nGetEl('metaShardTxt');
    if (metaShard) {
      if (toEn) {
        const curM = (metaShard.textContent || '').trim();
        if (/[\u4e00-\u9fff]/.test(curM)) metaShard.dataset.svI18nZh = curM;
        metaShard.textContent = (metaShard.dataset.svI18nZh || curM).replace(/基因碎片/g, 'Gene Shards');
      } else if (metaShard.dataset.svI18nZh != null) {
        metaShard.textContent = metaShard.dataset.svI18nZh;
      }
    }
    const archShard = _i18nGetEl('archiveShardPill');
    if (archShard) {
      if (toEn) {
        const curA = (archShard.textContent || '').trim();
        if (/[\u4e00-\u9fff]/.test(curA)) archShard.dataset.svI18nZh = curA;
        archShard.textContent = (archShard.dataset.svI18nZh || curA).replace(/基因碎片/g, 'Gene Shards');
      } else if (archShard.dataset.svI18nZh != null) {
        archShard.textContent = archShard.dataset.svI18nZh;
      }
    }
    _i18nQsa('#metaOverlay div, #metaOverlay span, #metaOverlay .tag, #metaOverlay .pill').forEach(function (el) {
      if (el.children && el.children.length > 0) return;
      const t = (el.textContent || '').trim();
      if (toEn) {
        if (/仓库已锁\s*\d+\s*件装备/.test(t)) {
          if (el.dataset.svI18nZh == null) el.dataset.svI18nZh = t;
          const m = t.match(/(\d+)/);
          el.textContent = '🛡 Vault Locked: ' + (m ? m[1] : '0') + ' Gear';
        } else if (/基因碎片\s*\d+.*仓库神装只读守护\s*\d+/.test(t)) {
          if (el.dataset.svI18nZh == null) el.dataset.svI18nZh = t;
          const nums = t.match(/\d+/g) || ['0', '0'];
          el.textContent = '🧬 Gene Shards ' + nums[0] + ' · 🛡 Vault Guard: ' + (nums[1] || '0') + ' Gear';
        } else if (/下一局外目标/.test(t)) {
          if (el.dataset.svI18nZh == null) el.dataset.svI18nZh = t;
          el.textContent = t
            .replace(/下一局外目标[:：]?/, 'Next Meta Goal: ')
            .replace(/，还差\s*/, ', need ')
            .replace(/基因碎片/g, 'Gene Shards')
            .replace(/「火力基因超频」/g, '"Firepower Overclock"');
        }
      } else if (el.dataset.svI18nZh != null) {
        el.textContent = el.dataset.svI18nZh;
      }
    });
    _i18nQsa('#archiveOverlay div, #archiveOverlay span, #archiveOverlay b').forEach(function (el) {
      if (el.children && el.children.length > 0) return;
      const t = (el.textContent || '').trim();
      if (toEn) {
        if (/^槽位\s*\d+[:：]\s*空$/.test(t)) {
          if (el.dataset.svI18nZh == null) el.dataset.svI18nZh = t;
          const m = t.match(/(\d+)/);
          el.textContent = 'Slot ' + (m ? m[1] : '1') + ': Empty';
        } else if (t === '未获取') {
          if (el.dataset.svI18nZh == null) el.dataset.svI18nZh = t;
          el.textContent = 'Unowned';
        } else if (/图鉴已解锁\s*\d+\s*项/.test(t)) {
          if (el.dataset.svI18nZh == null) el.dataset.svI18nZh = t;
          const nums = t.match(/\d+/g) || ['0', '0'];
          el.textContent = 'Codex Unlocked: ' + nums[0] + ' · 🛡 Vault Guard: ' + (nums[1] || '0') + ' Gear';
        } else if (/存档武器碎片背包/.test(t)) {
          if (el.dataset.svI18nZh == null) el.dataset.svI18nZh = t;
          el.textContent = 'Archive Weapon Shard Bag (Click to Upgrade / Equip)';
        } else if (/已装备存档武器槽/.test(t)) {
          if (el.dataset.svI18nZh == null) el.dataset.svI18nZh = t;
          const m = t.match(/[\(（]\s*(\d+\s*\/\s*\d+)\s*[\)）]/);
          el.textContent = 'Equipped Archive Slots (' + (m ? m[1] : '0/6') + ')';
        }
      } else if (el.dataset.svI18nZh != null) {
        el.textContent = el.dataset.svI18nZh;
      }
    });

    // R373 [红队·门禁4]: Dynamic #overOverlay recap buttons & #svFeedbackModal bilingual sync
    try {
      const _syncPair = function (id, enTxt, zhTxt) {
        const el = _i18nGetEl(id);
        if (el) el.textContent = toEn ? enTxt : zhTxt;
      };
      _syncPair('svCopyRecapBtn', '📋 Copy Summary', '📋 复制战报摘要');
      _syncPair('svRecapMetaBtn', '🧬 Gene Lab', '🧬 强化基因');
      _syncPair('svRecapReplayBtn', '⚡ Replay Same Build', '⚡ 一键再来同流派');
      const nxBtn = _i18nGetEl('svRecapNextArchetypeBtn');
      if (nxBtn) {
        if (toEn) {
          nxBtn.textContent = nxBtn.dataset.labelEn || (nxBtn.textContent || '')
            .replace('🚀 下局试玩：电磁狙击流', '🚀 Next Run: Railgun Sniper')
            .replace('🚀 下局试玩：星环护体流', '🚀 Next Run: Plasma Orbit')
            .replace('🚀 下局试玩：雷盾反击流', '🚀 Next Run: Aegis Counter')
            .replace('🚀 下局试玩：脉冲速射流', '🚀 Next Run: Pulse Repeater');
        } else if (nxBtn.dataset.labelZh) {
          nxBtn.textContent = nxBtn.dataset.labelZh;
        }
      }
      _syncPair('svFeedbackBtn', '💬 Feedback', '💬 反馈');
      _syncPair('svFeedbackCancel', 'Cancel', '取消');
      _syncPair('svFeedbackSend', 'Submit', '提交反馈');
      const fbCardH3 = _i18nQs('#svFeedbackCard h3');
      if (fbCardH3) fbCardH3.textContent = toEn ? 'Feedback & Suggestions (Survivor)' : '反馈与建议（弹幕生存）';
      const fbTxt = _i18nGetEl('svFeedbackText');
      if (fbTxt) fbTxt.placeholder = toEn ? 'Share bugs, lag scenes, or weapon ideas (auto-attaches viewport & run context).' : '说说你遇到的问题、卡顿场景或想要的武器/改动（无需登录，自动附带当前视口与局内环境）';
      const fbCatMap = {
        '手感与爽感': ['Combat Feel', '手感与爽感'],
        '画面与弹幕看不清': ['Visual Clarity', '画面看不清'],
        '卡顿与Bug': ['Lag & Bugs', '卡顿与Bug'],
        '文案与新手引导': ['Guide & Copy', '新手与文案']
      };
      _i18nQsa('#svFeedbackCats .sv-fb-cat').forEach(function (c) {
        const k = c.getAttribute('data-cat') || '';
        if (fbCatMap[k]) c.textContent = toEn ? fbCatMap[k][0] : fbCatMap[k][1];
      });
      // R379 ADV-R377-P1-02: #ecoOverlay & #overOverlay recap strips bilingual sync
      const ecoTitle = _i18nQs('#ecoOverlay .panel-title');
      if (ecoTitle) {
        const dot = ecoTitle.querySelector('.eco-live-dot');
        ecoTitle.textContent = '';
        if (dot) ecoTitle.appendChild(dot);
        ecoTitle.appendChild(document.createTextNode(toEn ? 'Power-Saver Idle Console' : '省电挂机中控台'));
      }
      _syncPair('btnEcoExit', 'Exit Eco', '退出省电');
      _syncPair('ecoSub', 'Canvas paused to save power & heat · Core combat & auto-idle running at full speed', '已暂停全屏画布渲染以降耗降热 · 核心战斗与自动化托管全速运行');
      _syncPair('btnEcoBuild', 'Build / Codex', '配装/图鉴');
      _syncPair('btnEcoRules', 'Auto Rules', '自动规则');
      _syncPair('btnEcoSave', 'Export Code', '导出码');
      _syncPair('btnEcoSaveFile', 'Download Save', '下载存档');
      // R380 BP-R380-3: Dynamic #ecoControls buttons, #ecoSub runtime status & #autoRulesOverlay bilingual sync
      const ecoLbl = _i18nQs('#ecoControls .eco-quick-lbl');
      if (ecoLbl) ecoLbl.textContent = toEn ? 'Auto Quick Controls:' : '挂机快捷控制:';
      const ecoBtnMap = [
        ['走位:', 'Move:'], ['姿态:', 'Stance:'], ['冲刺:', 'Dash:'], ['选技:', 'Skill:'],
        ['秘宝:', 'Relic:'], ['诅咒:', 'Curse:'], ['融合:', 'Fuse:'], ['采购:', 'Buy:'],
        ['盲盒:', 'Box:'], ['跳黑市:', 'SkipMkt:'], ['突破:', 'Break:'], ['渡劫:', 'Ascend:'],
        ['强化:', 'Enh:'], ['换装:', 'Equip:'], ['跳关:', 'Warp:'],
        ['风筝', 'Kite'], ['站桩', 'Turret'], ['拾取', 'Loot'],
        ['自适应', 'Auto'], ['全选', 'All'], ['仅预设', 'Preset'], ['全自动', 'Full'],
        ['开', 'ON'], ['关', 'OFF']
      ];
      _i18nQsa('#ecoControls .eco-q-btn').forEach(function (b) {
        if (toEn) {
          if (b.dataset.svI18nZh == null) b.dataset.svI18nZh = b.textContent || '';
          let s = b.dataset.svI18nZh;
          for (let i = 0; i < ecoBtnMap.length; i++) s = s.replace(ecoBtnMap[i][0], ecoBtnMap[i][1]);
          b.textContent = s;
        } else if (b.dataset.svI18nZh != null) {
          b.textContent = b.dataset.svI18nZh;
        }
      });
      const ecoSubEl = _i18nGetEl('ecoSub');
      if (ecoSubEl && toEn && /[\u4e00-\u9fff]/.test(ecoSubEl.textContent || '')) {
        ecoSubEl.textContent = (ecoSubEl.textContent || '')
          .replace('低功耗挂机中', 'Low-Power Idle')
          .replace('已运行', 'Uptime')
          .replace('敌群', 'Enemies')
          .replace('弹幕', 'Bullets')
          .replace('逻辑全速模拟', 'Full-Speed Sim');
      }
      const arSub = _i18nQs('#autoRulesOverlay .panel-sub');
      if (arSub) {
        if (arSub.dataset.svI18nZh == null) arSub.dataset.svI18nZh = arSub.textContent || '';
        arSub.textContent = toEn ? 'Kept items are never salvaged; unkept Legendaries auto-salvage to codex/shards; Relics auto-pick only on whitelist match.' : arSub.dataset.svI18nZh;
      }
      _syncPair('btnCloseAutoRules', 'Close', '关闭返回');
      // R381 BP-R381-2: Dynamic #ecoBody KPI, Boss TTK, 4-category breakdown, alerts & auto log EN sync
      _syncEcoBodyLang(toEn);
      try {
        const _gx = window.SurvivorModules && window.SurvivorModules.gearUx;
        if (_gx) {
          if (_i18nGetEl('svAutoRulesMobileHeader') && _gx.renderAutoRulesMobileSummaryHeader) _gx.renderAutoRulesMobileSummaryHeader();
          if (_i18nGetEl('svChallengeMobileHeader') && _gx.renderChallengeMobileSummaryHeader) _gx.renderChallengeMobileSummaryHeader();
          if (_i18nGetEl('svMetaMobileHeader') && _gx.renderMetaMobileSummaryHeader) _gx.renderMetaMobileSummaryHeader();
          if (_i18nGetEl('svArchiveMobileHeader') && _gx.renderArchiveMobileSummaryHeader) _gx.renderArchiveMobileSummaryHeader();
          if (_i18nGetEl('svMarketMobileSummaryBar') && _gx.renderMarketMobileSummaryHeader) _gx.renderMarketMobileSummaryHeader();
          if (_i18nGetEl('svEcoMobileSummaryBar') && _gx.renderEcoMobileSummaryHeader) _gx.renderEcoMobileSummaryHeader();
          if (_i18nGetEl('svCloudSaveMobileHeader') && _gx.renderCloudSaveMobileHeader) _gx.renderCloudSaveMobileHeader();
        }
        if (_i18nGetEl('svM642MarketVaultSafeTag') && window.__svGearUx && window.__svGearUx.renderMarketVaultSafeTag) {
          window.__svGearUx.renderMarketVaultSafeTag();
        }
      } catch (_) {}

      const _overOv = _i18nGetEl('overOverlay');
      try { if (window.SurvivorModules && window.SurvivorModules.postrunRecap && typeof window.SurvivorModules.postrunRecap.renderNextMetaMilestone === 'function') window.SurvivorModules.postrunRecap.renderNextMetaMilestone(); } catch (_) {}
      if (_overOv && _overOv.classList.contains('show') && window.__svPostRunRecap) {
        try {
          if (typeof window.__svPostRunRecap.render === 'function') window.__svPostRunRecap.render();
          const _stR = window.__SV_STATE__ || window.state;
          if (typeof window.__svPostRunRecap.renderRecapNewVaultGearBadge === 'function') {
            window.__svPostRunRecap.renderRecapNewVaultGearBadge((_stR && Array.isArray(_stR.runVaultGearsAdded)) ? _stR.runVaultGearsAdded : []);
          }
          if (typeof window.__svPostRunRecap.renderOverDpsChampionStrip === 'function') {
            window.__svPostRunRecap.renderOverDpsChampionStrip();
          }
        } catch (_) {}
      }
      _syncAllOverlaysEn(toEn);
    } catch (_) {}
    updateToggleButtons();
    return currentLang;
    } finally {
      _applyingLang = false;
    }
  }


  let _ecoBodySyncing = false;
  function _translateEcoText(s) {
    if (!s || !/[\u4e00-\u9fff]/.test(s)) return s;
    return s
      .replace(/★\s*可合成融合神器\s*\(/g, '★ Craftable Fusion (')
      .replace(/🛒\s*本关已通关\s*·\s*进入黑市/g, '🛒 Stage Cleared · Black Market')
      .replace(/📦\s*保险箱有\s*(\d+)\s*件高阶可换装/g, '📦 Vault: $1 Higher-Tier Gear')
      .replace(/Boss\s*击杀耗时趋势（近\s*(\d+)\s*关\s*·\s*均\s*([^）]+)）/g, 'Boss TTK Trend (Last $1 · Avg $2)')
      .replace(/等待本局首关\s*Boss\s*击杀数据\.\.\./g, 'Waiting for first Boss kill data...')
      .replace(/⚠\s*撞墙预警：Boss 超 90s，建议切「稳健诅咒」或买奇点矩阵/g, '⚠ Wall Alert: Boss >90s — try Safe Curse or Singularity')
      .replace(/⚡\s*节奏提示：Boss 耗时上升，留意穿甲与融合突破/g, '⚡ Pace Tip: Boss TTK rising — boost Sunder & Fusion')
      .replace(/✓\s*推关健康：火力充裕/g, '✓ Healthy Pace: Strong DPS')
      .replace(/4\s*大类伤害构成\s*&\s*Top3\s*主力/g, '4-Category Damage & Top 3')
      .replace(/★\s*融合神器与武器组合/g, '★ Fusion Artifacts & Combos')
      .replace(/☣\s*元素异常与反应/g, '☣ Elemental Status & Reactions')
      .replace(/✦\s*秘宝·被动·暗金触发/g, '✦ Relics, Passives & Uniques')
      .replace(/⚔\s*基础主动武器与事件/g, '⚔ Base Weapons & Events')
      .replace(/主力\s*Top3：/g, 'Top 3: ')
      .replace(/自动化托管日志\s*\(/g, 'Auto-Idle Log (')
      .replace(/构筑\s*(\d+)神器\s*\/\s*(\d+)武器/g, 'Build $1 Art / $2 Wpn')
      .replace(/暂无自动操作记录/g, 'No auto-idle actions yet')
      .replace(/🌊\s*第\s*(\d+)\s*关波次进度/g, '🌊 Stage $1 Wave')
      .replace(/👹\s*BOSS\s*首领/g, '👹 BOSS')
      .replace(/（阶段\s*(\d+)）/g, ' (Phase $1)')
      .replace(/⏱\s*剩余\s*/g, '⏱ Left ')
      .replace(/境(\d+)/g, 'Realm $1')
      .replace(/当前进度/g, 'Progress')
      .replace(/第\s*(\d+)\s*关/g, 'Stage $1')
      .replace(/击杀\s*/g, 'Kills ')
      .replace(/诅咒\s*(\d+)层/g, 'Curse $1x')
      .replace(/金币与保险箱/g, 'Gold & Vault')
      .replace(/暗金献祭\s*/g, 'Uniques ')
      .replace(/保险箱\s*(\d+\/\d+)\s*件/g, 'Vault $1')
      .replace(/实时火力/g, 'Live DPS')
      .replace(/均耗\s*/g, 'Avg ')
      .replace(/总伤害\s*/g, 'Total DMG ')
      .replace(/核心三围/g, 'Core Stats')
      .replace(/暴击\s*/g, 'Crit ')
      .replace(/火([0-9.,kKmMbB]+)\s*·\s*迅([0-9.,kKmMbB]+)\s*·\s*异([0-9.,kKmMbB]+)/g, 'FP $1 · AG $2 · EN $3')
      .replace(/全伤\s*/g, 'DMG ')
      .replace(/组合\s*/g, 'Combos ')
      .replace(/减伤(\d+%)/g, 'DR $1')
      .replace(/无敌(\d+)/g, 'Inv $1')
      .replace(/复(\d+)/g, 'Rev $1')
      .replace(/^血$/g, 'HP')
      .replace(/^盾$/g, 'SHD')
      .replace(/新兵/g, 'Recruit')
      .replace(/普通/g, 'Normal')
      .replace(/困难/g, 'Hard')
      .replace(/噩梦/g, 'Nightmare')
      .replace(/炼狱/g, 'Inferno')
      .replace(/无尽/g, 'Endless')
      .replace(/常规/g, 'Normal')
      .replace(/精英/g, 'Elite')
      .replace(/高压/g, 'High-Risk')
      .replace(/深渊/g, 'Abyss')
      .replace(/神话/g, 'Mythic')
      .replace(/超载/g, 'Overload')
      .replace(/终末/g, 'Apocalypse')
      .replace(/白龙娘/g, 'White Dragon')
      .replace(/克劳德/g, 'Claude')
      .replace(/吸血鬼/g, 'Vampire')
      .replace(/哈基米/g, 'Hakimi')
      .replace(/绯红女皇/g, 'Crimson Queen')
      .replace(/虚空主宰/g, 'Void Overlord')
      .replace(/星穹女武神/g, 'Astral Valkyrie')
      .replace(/暗影织者/g, 'Shadow Weaver')
      .replace(/雷霆暴君/g, 'Thunder Tyrant')
      .replace(/首领/g, 'Boss');
  }
  function _syncEcoBodyLang(toEn) {
    const body = _i18nGetEl('ecoBody');
    if (!body || _ecoBodySyncing) return;
    _ecoBodySyncing = true;
    try {
      const walker = document.createTreeWalker(body, NodeFilter.SHOW_TEXT, null);
      let node;
      if (!toEn) {
        while ((node = walker.nextNode())) {
          if (node.__svOrigZh != null) {
            node.nodeValue = node.__svOrigZh;
            delete node.__svOrigZh;
          }
        }
        return;
      }
      while ((node = walker.nextNode())) {
        const parent = node.parentElement;
        if (parent && parent.closest && parent.closest('.tag-row')) continue;
        const orig = node.nodeValue;
        if (!orig || !/[\u4e00-\u9fff]/.test(orig)) continue;
        const next = _translateEcoText(orig);
        if (next !== orig) {
          if (node.__svOrigZh == null) node.__svOrigZh = orig;
          node.nodeValue = next;
        }
      }
    } finally {
      _ecoBodySyncing = false;
    }
  }

  const _ALL_OVERLAY_IDS = [
    'startOverlay', 'pauseOverlay', 'overOverlay', 'metaOverlay', 'buildOverlay',
    'marketOverlay', 'cloudSaveOverlay', 'levelOverlay', 'archiveOverlay', 'ecoOverlay', 'autoRulesOverlay', 'lootModal'
  ];
  const _EN_DICT_PAIRS = [
    // R412 [红队·减法]: 48 Fusion/Combo weapon EN titles (prevents generic fallback clobber)
    ['齐射火力网', 'Salvo Firegrid'],
    ['剑气弹幕环', 'Blade Barrage Ring'],
    ['雷刃超频斩', 'Volt Blade Overdrive'],
    ['特斯拉炮阵', 'Tesla Turret Array'],
    ['熔火蜂刃风暴', 'Molten Swarm Storm'],
    ['嗜血自爆蜂潮', 'Bloodlust Bomb Swarm'],
    ['虚空蜂巢爆', 'Void Hive Nova'],
    ['猩红引力锯', 'Crimson Gravity Saw'],
    ['绝对零度奇点', 'Absolute Zero Singularity'],
    ['棱镜浮游合击', 'Prism Drone Volley'],
    ['聚变棱镜星爆', 'Fusion Prism Starburst'],
    ['圣盾腐酸反震', 'Aegis Acid Counter'],
    ['极寒瘟疫爆', 'Cryo Plague Nova'],
    ['冰火超新星', 'Frostfire Supernova'],
    ['磁轨雷暴', 'Rail Storm'],
    ['极寒穿星矛', 'Cryo Starlance'],
    ['天基长矛轰炸', 'Orbital Lance Barrage'],
    ['超远程电磁狙击弹，专点射程内高血精英与Boss，必带高额破甲与暴伤', 'Ultra-long-range railgun sniper targeting high-HP Elites & Bosses with high armor-pierce & crit DMG'],
    ['双超高速穿透射线交叉锁定Boss弱点，极致单体爆发', 'Dual hyper-velocity piercing beams cross-lock Boss weakpoints for peak single-target burst'],
    ['中近程重型破甲霰弹叠加远程电磁狙击点杀', 'Close-range armor-breaking shotgun stacked with long-range railgun snipes'],
    ['电磁狙击标记弱点后瞬间降下天基离子光柱灭杀', 'Railgun marks weakpoints then drops an orbital ion pillar for an instant finisher'],
    ['电磁狙击锁定高血弱点并令环绕光刃迸发穿透剑气收割', 'Railgun locks high-HP targets and unleashes piercing sword waves from Orbit Blades'],
    ['⛔ 互斥武器：', '⛔ Exclusive Pair: '], ['（拥有后不再刷出）', ' (Locked once owned)'],
    ['★可激活', '★ Ready'], ['★可立即融合', '★ Fusion Ready'], ['🎯预选', '🎯 Planned'],
    ['组合超频·递减', 'Combo Overclock'], ['双武器羁绊', 'Dual-Weapon Synergy'], ['组合技', 'Combo'],
    ['✨ 适配当前主武', '✨ Fits Main Build'], ['🎯 补齐短板·清杂', '🎯 Fill Gap · AoE'], ['🎯 补齐短板·破甲', '🎯 Fill Gap · Boss'],
    ['⚡ 直通超武', '⚡ Evo Path'], ['✨ 补齐融合', '✨ Completes Fusion'], ['⚡ 满槽冲融合', '⚡ Sprint Fusion'],
    ['🌟 下级满级·可融合', '🌟 Next Lv Fusion Ready'], ['👑首把超武', '👑 1st Fusion'], ['✦契合主武', '✦ Core Match'],
    ['⚡可进化', '⚡ Evo Ready'], ['💰 经济增伤', '💰 Gold DMG'], ['💰经济增伤', '💰 Gold DMG'],
    ['🛡生存续航', '🛡 Sustain'], ['🔥高风险高回报', '🔥 High Risk/Reward'], ['⚖稳健收益', '⚖ Steady Gain'],
    ['🔥临近满级融合', '⚡ 1 Lv to Fusion!'], ['⚡流派共鸣', '⚡ Build Match'],
    ['新武器', 'New Weapon'], ['武器升级', 'Weapon Upgrade'],
    ['爆破', 'Blast'], ['冰霜', 'Frost'], ['引力', 'Gravity'], ['配 ', 'With '],
    ['量子双轨狙杀', 'Quantum Dual-Rail Snipe'],
    ['聚变天基核爆', 'Orbital Fusion Nuke'],
    ['焦土炼狱轰击', 'Scorched Inferno Strike'],
    ['剧毒相位星轮', 'Venom Phase Chakram'],
    ['裂变弹幕星环', 'Fission Barrage Halo'],
    ['虚空月牙星阵', 'Void Crescent Array'],
    ['龙息聚变风暴', 'Dragonbreath Fusion Storm'],
    ['重装破甲齐射', 'Heavy Armor-Break Volley'],
    ['天基离子裁决', 'Orbital Ion Judgment'],
    ['生化焚化毒雾', 'Bio-Incinerator Miasma'],
    ['圣盾永冬壁垒', 'Aegis Permafrost Bastion'],
    ['雷神死神斩', 'Stormreaper Slash'],
    ['磁暴离子天罚', 'Magstorm Ion Smite'],
    ['永冬收割之镰', 'Permafrost Harvest Scythe'],
    ['冰封灰蛊瘟疫', 'Cryo Grey-Goo Plague'],
    ['灰蛊奇点湮灭', 'Nanite Singularity Annihilation'],
    ['血雷链刃', 'Bloodvolt Chainblade'],
    ['永冬死神镰', 'Permafrost Reaper Scythe'],
    ['雷毒高压阵', 'Volt-Venom Surge Grid'],
    ['冰核聚变星', 'Cryocore Fusion Star'],
    ['灰蛊棱镜阵', 'Nanite Prism Array'],
    ['天基焚天炮', 'Orbital Skyburn Cannon'],
    ['超频脉冲矛', 'Overclock Pulse Lance'],
    ['电磁斩星刃', 'EM Starcleaver Blade'],
    ['炮台霰弹风暴', 'Turret Scatterstorm'],
    ['引力回旋星轮', 'Gravity Boomerang Chakram'],
    ['天基蜂群轰炸', 'Orbital Swarm Bombard'],
    ['血盾反震爆', 'Blood Aegis Shockwave'],
    ['雷盾反击阵', 'Volt Aegis Countergrid'],
    ['双奇点裂变', 'Twin Singularity Rift'],
    ['天基虚空炮', 'Orbital Void Cannon'],
    // R410 P1: Loot Modal (#lootModal) & Gear Card EN localization
    ['内置战力评分对比 · 支持一键开启自动分解低战力/低品质装备', 'Power score comparison · Toggle auto-salvage below'],
    ['发现战利品装备', 'Loot Gear Found'], ['当前暂无套装件数', 'No active set pieces yet'],
    ['已激活套装:', 'Active Sets:'], ['装备目标槽位:', 'Target Slot:'],
    ['该槽位当前为空', 'Slot Currently Empty'], ['暗金以下全分', 'Below Mythic'],
    ['全部分解', 'Salvage All'], ['低战力', 'Lower Power'], ['自动分解:', 'Auto-Salvage:'],
    ['分解换金币', 'Salvage for Gold'], ['存入保险箱', 'Store in Vault'],
    ['献祭入图鉴(永久光环)', 'Sacrifice (Perm Aura)'], ['重复献祭(+碎片)', 'Dup Sacrifice (+Shards)'],
    ['献祭入图鉴', 'Sacrifice'], ['装入扩展槽', 'Equip Extra Slot'], ['一键装备', 'Equip Now'],
    ['唯一特效重复(换上将失效)', 'Dup Unique (Will Not Stack)'], ['唯一特效重复(失效)', 'Dup Unique (Inactive)'],
    ['未收录暗金', 'Uncollected Mythic'], ['预设词条', 'Preset Affix'],
    ['新掉落装备', 'New Drop'], ['当前装备', 'Equipped'], ['主属性：', 'Main Stat: '],
    ['武器核心', 'Weapon Core'], ['战术芯片', 'Tactical Chip'], ['驱动引擎', 'Drive Engine'],
    ['护甲模块', 'Armor Module'], ['扩展槽', 'Extra Slot'], ['全能槽', 'Flex Slot'],
    ['白装', 'Common'], ['蓝装', 'Rare'], ['紫装', 'Epic'], ['金装', 'Legendary'], ['暗金', 'Mythic'],
    ['精锐', 'Elite'], ['曲率推进', 'Warp Drive'], ['量子', 'Quantum'], ['纳米', 'Nano'],
    ['超导', 'Supercond'], ['脉冲', 'Pulse'], ['极光', 'Aurora'], ['星核', 'Starcore'],
    ['战力', 'Power'], ['分解', 'Salvage'], ['装入', 'Equip '], ['件待处理', 'Pending'],
    ['队列还剩', 'Queue: '], ['件', 'pcs'], ['（空）', '(Empty)'], ['(空)', '(Empty)'],
    // Card Prefixes & Upgrade Banners (must match before generic nouns)
    ['被动组合超频：', 'Passive Combo+: '], ['组合技超频：', 'Fusion+: '],
    ['新武器：', 'New Weapon: '], ['升级：', 'Upgrade: '], ['被动：', 'Passive: '],
    ['【下级触发三选一形态质变】', '[Next Lv: Choose 1 of 3 Morphs] '],
    ['可叠·递减', 'Stackable'], ['满级被动组合升级', 'Max Passive Combo+'], ['组合超频·递减', 'Fusion+'],
    ['被动槽 ', 'Passive Slot '], ['锁定下级', 'Lock Next'], ['★已锁定', '★ Locked'],
    // All 24 Weapons (exact GAME_DATA.WEAPONS names)
    ['脉冲主炮', 'Pulse Cannon'], ['连锁电弧', 'Chain Arc'], ['环绕光刃', 'Orbit Blades'],
    ['追踪蜂群', 'Homing Swarm'], ['坍缩黑洞', 'Collapse Blackhole'], ['浮游炮台', 'Float Turret'],
    ['献祭血刃', 'Blood Reaver'], ['棱镜折射激光', 'Prism Laser'], ['极寒冰核', 'Cryo Core'],
    ['腐蚀毒炮', 'Venom Spitter'], ['量子光矛', 'Chrono Lance'], ['轨道重炮', 'Gravity Mortar'],
    ['相位星轮', 'Phase Chakram'], ['聚变霰弹炮', 'Nova Shotgun'], ['电磁狙击枪', 'Rail Sniper'],
    ['炼狱喷火器', 'Inferno Flamer'], ['特斯拉雷塔', 'Tesla Turret'], ['极寒冻光束', 'Cryo Beam'],
    ['虚空死神镰', 'Void Scythe'], ['纳米蚀云器', 'Nanite Cloud'], ['离子轨道炮', 'Ion Cannon'],
    ['等离子星环炮', 'Plasma Nova'], ['圣盾脉冲锤', 'Aegis Hammer'], ['奇点裂解炮', 'Singularity Cannon'],
    // 48 Passive Upgrades
    ['超频火力核心', 'Overclock Firepower Core'], ['神经反射加速', 'Neural Reflex Boost'],
    ['异能共振矩阵', 'Arcane Resonance Matrix'], ['幻影超暴引擎', 'Phantom Crit Engine'],
    ['超导雷电核心', 'Superconduct Bolt Core'], ['极寒碎冰超载', 'Cryo Shatter Overdrive'],
    ['量子崩甲协议', 'Quantum Sunder Protocol'], ['纳米修复装甲', 'Nano Repair Armor'],
    ['多元素共振', 'Multi-Element Resonance'], ['炼狱燃爆核心', 'Inferno Detonate Core'],
    ['终焉处决协议', 'Final Execute Protocol'], ['力场超频矩阵', 'Field Overclock Matrix'],
    ['超维贯通核心', 'Hyper-Pierce Core'], ['弑神猎手核心', 'Godslayer Hunter Core'],
    ['三维超导映射', 'Tri-Stat Mapping'], ['火力护盾熔炉', 'Firepower Shield Forge'],
    ['剧毒灾厄涂层', 'Venom Plague Coating'], ['猩红撕裂刃口', 'Crimson Rend Edge'],
    ['超维羁绊核芯', 'Hyper-Bond Core'], ['暗金共鸣核心', 'Unique Resonance Core'],
    ['相变减伤装甲', 'Phase DR Armor'], ['纳米再生矩阵', 'Nano Regen Matrix'],
    ['不朽绝境壁垒', 'Immortal Bulwark'], ['相变反震护板', 'Phase Thorns Plate'],
    ['相位冲刺矩阵', 'Phase Dash Matrix'], ['深渊血盾虹吸', 'Abyssal Blood Siphon'],
    ['熵减抗性矩阵', 'Entropy Resist Matrix'], ['相变巨盾核心', 'Phase Greatshield Core'],
    ['力场聚能炮', 'Field Focus Cannon'], ['等离子脉冲盾阵', 'Plasma Pulse Aegis'],
    ['护盾虹吸矩阵', 'Shield Siphon Matrix'], ['异常过载容器', 'Status Overdrive Vessel'],
    ['潮油催化矩阵', 'Oil Catalyst Matrix'], ['量子绝对屏障', 'Quantum Absolute Barrier'],
    ['超载应急协议', 'Overload Failsafe'], ['超频致命棱镜', 'Overclock Lethal Prism'],
    ['量子护盾再生', 'Quantum Shield Regen'], ['绝对穿甲弹芯', 'Absolute AP Core'],
    ['元素反伤力场', 'Elemental Thorns Field'], ['元素亲和矩阵', 'Elemental Affinity Matrix'],
    ['超载狂战脉动', 'Berserk Overload Pulse'], ['弱点析构矩阵', 'Weakpoint Analysis Matrix'],
    ['超频暴击回响', 'Overclock Crit Echo'], ['召唤同频芯片', 'Summon Sync Chip'],
    ['量子冷却加速', 'Quantum CDR Boost'], ['黄金超载财阀', 'Golden Overload Tycoon'],
    ['绝对零度力场', 'Absolute Zero Field'], ['超导反应奇点', 'Superconduct Singularity'],
    ['伤害与弹幕/频率全面强化', 'DMG, Barrage & Fire Rate Upgraded'], ['【下级触发三选一质变！】', '[Next Lv: 1-of-3 Evolution Choice!]'], ['可叠·递减', 'Stackable · Diminishing'], ['被动槽 ', 'Passive Slots '],
    // Common Combat & Card Tag Terms
    ['穿透', 'Pierce'], ['高频', 'Rapid'], ['爆发', 'Burst'], ['单体', 'Single'],
    ['群攻', 'AoE'], ['持续', 'DoT'], ['减速', 'Slow'], ['控制', 'CC'],
    ['吸血', 'Leech'], ['反伤', 'Thorns'], ['精英', 'Elite'], ['首领', 'Boss'],
    ['护甲', 'Armor'], ['生命', 'HP'], ['回复', 'Regen'], ['感电', 'Shock'],
    ['灼烧', 'Burn'], ['剧毒', 'Poison'], ['中毒', 'Poison'], ['流血', 'Bleed'], ['易伤', 'Vuln'],
    ['冻结', 'Freeze'], ['虚空', 'Void'], ['衰变', 'Decay'], ['环绕', 'Orbit'], ['反制', 'Counter'],
    ['中立', 'Neutral'], ['敌对', 'Hostile'], ['攻击时', 'On Hit'], ['击杀时', 'On Kill'], ['暴击时', 'On Crit'],
    ['冲刺时', 'On Dash'], ['受击时', 'On Hit Taken'], ['元素反应时', 'On Reaction'], ['多重暴击时', 'On Multi-Crit'],
    ['玻璃大炮', 'Glass Cannon'], ['碎冰爆裂', 'Shatter Burst'], ['攻击', 'Attack'],
    ['进化', 'Evolve'], ['核心', 'Core'], ['叠加', 'Stack'], ['触发', 'Triggers'],
    ['造成', 'Deals '], ['提升', 'Boosts '], ['降低', 'Reduces '], ['额外', 'Bonus '],
    ['敌人', 'Enemies'], ['自动', 'Auto '], ['追踪', 'Homing'], ['分裂', 'Split'],
    ['爆炸', 'Blast'], ['弹射', 'Bounce'], ['击退', 'Knockback'], ['全屏', 'Screen-wide'],
    ['无视', 'Ignores '], ['防御', 'DEF'], ['伤害', 'DMG'],
    // Start & Difficulty & Career
    ['1. 选择难度：', '1. Difficulty:'], ['2. 选择初始武器（4 选 1）：', '2. Starter Weapon (Pick 1 of 4):'],
    ['热门融合流派：', 'Featured Fusions:'], ['热门融合流派', 'Featured Fusions'],
    ['新手直抄', 'Starter Pick'], ['新手首选', 'Starter Pick'], ['3s 预览', '3s Preview'], ['3秒预览', '3s Preview'],
    ['生涯进度', 'Career Progress'], ['再战', 'Play'], ['局解锁新里程碑', 'more runs for milestone'],
    ['基准', 'Base '], ['梯度', 'Tier '], ['标准基准曲线', 'Standard Curve'],
    ['N1 常规', 'N1 Normal'], ['N2 噩梦', 'N2 Nightmare'], ['N3 地狱', 'N3 Hell'],
    ['N4 深渊', 'N4 Abyss'], ['N5 炼狱', 'N5 Inferno'], ['N6 终末', 'N6 Apocalypse'],
    ['三围：', 'Stats: '], ['(伤/破甲)', '(DMG/Armor)'], ['(速/暴击)', '(SPD/Crit)'], ['(范围/冷却)', '(AoE/CDR)'],
    // Cloud Save & Meta & Over
    ['游客 ID：', 'Guest ID: '], ['· 云版本：', '· Cloud Ver: '], ['本地进度：', 'Local Save: '],
    ['上次同步：', 'Last Sync: '], ['尚未同步', 'Not synced'],
    ['检测到多端版本冲突（请选择保留哪一份）', 'Multi-device conflict detected (choose which to keep)'],
    ['保留本地并覆盖云端', 'Keep Local & Overwrite Cloud'], ['拉取云端覆盖本地', 'Pull Cloud & Overwrite Local'],
    ['6 位跨设备配对码（免注册 · 10 分钟内一次性有效）', '6-Digit Cross-Device Pairing Code (No signup · 10m one-time)'],
    ['评分 ', 'Score '], ['（', ' ('], ['）', ')'], ['，', ', '], ['：', ': '], ['。', '. '],
    ['基因碎片', 'Gene Shards'], ['碎片', 'Shards'],
    // Build & Pause & AutoRules & Eco
    ['三围与派生战斗面板', 'Core Stats & Combat Modifiers'], ['总三围与核心派生', 'Core Stats & Modifiers'],
    ['三维共鸣', 'Tri-Stat Resonance'], ['上限阶位', 'Cap Tier'],
    ['套装共鸣', 'Set Resonance'], ['暂未激活套装共鸣', 'No Active Set Resonance'], ['暂无激活套装', 'No Active Sets'],
    ['秘宝与累计加成', 'Relics & Total Bonuses'], ['累计怪物总加成', 'Total Enemy Scaling'],
    ['累计诅咒', 'Total Curses'], ['试炼印记', 'Trial Marks'],
    ['当前武器与神器', 'Active Weapons & Artifacts'], ['点击芯片播放', 'Tap chip to play'],
    ['自动分解设置', 'Auto-Salvage Rules'], ['暗金自动保护', 'Uniques Auto-Protected'],
    ['击杀后自动进入黑市等待时间', 'Auto-Market Delay After Boss'], ['预选组合目标', 'Target Fusion'],
    ['智能保留过滤', 'Smart Keep Filter'], ['自动秘宝配置', 'Auto-Relic Rules'],
    ['绝不分解', 'Never Salvage'], ['自动献祭', 'Auto-Sacrifice'], ['自动选择', 'Auto-Pick'],
    ['已叠', 'Stacks '], ['层', 'x'], ['件', ' pcs'], ['套', ' set'], ['局', ' runs'], ['秒', 's'], ['分', 'm'],
    // Core Stats & Tags
    ['火力', 'FP'], ['迅捷', 'AG'], ['异能', 'EN'], ['联动', 'Synergy'],
    ['伤害', 'DMG'], ['暴伤', 'CDMG'], ['破甲', 'Sunder'], ['叠火', 'Burn'],
    ['攻速', 'ASPD'], ['闪避', 'Dodge'], ['暴击', 'Crit'], ['范围', 'AoE'],
    ['冷却', 'CDR'], ['异常', 'Status'], ['反应', 'React'], ['目标', 'Target'],
    ['减伤', 'DR'], ['护盾', 'Shield'], ['掉宝', 'Loot'], ['金币', 'Gold'],
    ['弹道', 'Proj'], ['射线', 'Beam'], ['近战', 'Melee'], ['召唤', 'Summon'],
    ['连锁', 'Chain'], ['冰冻', 'Frost'], ['火焰', 'Fire'], ['雷电', 'Bolt'],
    ['暗金', 'Uniques'], ['武器', 'Weapon'], ['被动', 'Passive'], ['秘宝', 'Relic'],
    ['成就总览', 'Achievements'], ['首战待破', 'First Record Open'], ['诊断', 'Tip'],
    ['下局冲刺', 'Next Goal'], ['初露锋芒', 'Rising Star'], ['单局击杀', 'Run Kills'],
    ['开局期', 'Early'], ['中期', 'Mid'], ['后期', 'Late'], ['终局', 'Endgame'],
    ['武库', 'Armory'], ['连斩峰值', 'Peak Streak'], ['暗金守护', 'Vault'], ['破纪录', 'Record'],
    ['级构筑', '-Tier'], ['最长', 'Best'], ['返回', 'Back'], ['常规', 'Normal'], ['噩梦', 'Nightmare'], ['地狱', 'Hell'],
    ['轻点卡片即选', 'Tap card to pick'], ['移速', 'SPD'], ['高风险秘宝', 'High-Risk Relic'],
    ['锁定下级', 'Lock Next'], ['已锁定', 'Locked'], ['黑名单', 'Banned'], ['封印', 'Banish'],
    ['优先', 'Priority'], ['代价', 'Cost'], ['回报', 'Reward'], ['神器 3s', 'Artifact 3s'],
    ['毒', 'Poison'], ['冻', 'Frost'], ['燃', 'Burn'], ['灼', 'Burn'], ['电', 'Shock'], ['减', 'DR'], ['闪', 'Dodge']
  ];
  let _allOvSyncing = false;
  function _sanitizeEnCopy(str) {
    if (!str) return str;
    return String(str)
      .replace(/\[\s*\]/g, '')
      .replace(/runs:\s*·\s*runs\b/gi, 'Run Goal:')
      .replace(/,\s*runs\./gi, '.')
      .replace(/,\.\./g, '...')
      .replace(/Achievements(\d)/g, 'Achievements $1')
      .replace(/FPShield/g, 'FP Shield')
      .replace(/Shield\+(\d+%)/g, 'Shield +$1')
      .replace(/(\d+(?:px|%|s|m))([A-Z])/g, '$1 $2')
      .replace(/([a-z]{2,})([A-Z][a-z])/g, '$1 $2')
      .replace(/\s{2,}/g, ' ')
      .trim();
  }
  function _translateOverlayText(s) {
    if (!s) return s;
    if (String(s).trim() === '关') return 'Off';
    if (!/[\u4e00-\u9fff]/.test(s)) return _sanitizeEnCopy(s);
    let out = _translateEcoText(s);
    if (!/[\u4e00-\u9fff]/.test(out)) return out;
    for (let i = 0; i < _EN_DICT_PAIRS.length; i++) {
      const pair = _EN_DICT_PAIRS[i];
      if (out.indexOf(pair[0]) !== -1) out = out.split(pair[0]).join(pair[1]);
    }
    if (/[\u4e00-\u9fff]/.test(out)) {
      // Anti-fragment fallback: clean remaining untagged CJK without leaving broken punctuation shards
      out = out
        .replace(/[\u4e00-\u9fff、，。；：！？【】《》「」]+/g, ' ')
        .replace(/\s{2,}/g, ' ')
        .replace(/^[\s:;,/·•\-]+/, '')
        .replace(/[\s:;,/·•\-]+$/, '')
        .replace(/\s*([,.:;)\]])/g, '$1')
        .replace(/[,;]\s*[,;]+/g, ', ')
        .trim();
      const asciiWords = (out.match(/[A-Za-z]{2,}/g) || []).length;
      if (!out || asciiWords === 0 || /^[:;,/]/.test(out) || /DMG\/$/.test(out) || /^Weapon:\s*[^A-Za-z]*$/.test(out) || /^\s*(?:DMG|HP|SPD|Crit)\s*$/i.test(out)) {
        out = 'Combat Upgrade · Enhances weapon power & synergy';
      }
    }
    // R392 + R408 [红队·减法]: strip empty brackets & broken EN copy glue
    if (out.trim() === '关') out = 'Off';
    return _sanitizeEnCopy(out);
  }
  function _syncAllOverlaysEn(toEn) {
    if (_allOvSyncing) return;
    _allOvSyncing = true;
    try {
      for (let i = 0; i < _ALL_OVERLAY_IDS.length; i++) {
        const root = _i18nGetEl(_ALL_OVERLAY_IDS[i]);
        if (!root) continue;
        const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
        let node;
        if (!toEn) {
          while ((node = walker.nextNode())) {
            if (node.__svOvOrigZh != null) {
              node.nodeValue = node.__svOvOrigZh;
              delete node.__svOvOrigZh;
            }
          }
          continue;
        }
        while ((node = walker.nextNode())) {
          const par = node.parentElement;
          if (!par) continue;
          if (par.closest && par.closest('#svLangToggleStart, #svLangTogglePause')) continue;
          const orig = node.nodeValue;
          if (!orig || !/[\u4e00-\u9fff]/.test(orig)) continue;
          const next = _translateOverlayText(orig);
          if (next !== orig) {
            if (node.__svOvOrigZh == null) node.__svOvOrigZh = orig;
            node.nodeValue = next;
          }
        }
      }
    } finally {
      _allOvSyncing = false;
    }
  }

  function _syncArtBadgeLang() {
    try { if (typeof window.__svUpdateArtBadge === 'function') window.__svUpdateArtBadge(); } catch (_) {}
    try { if (typeof window.__svRefreshStarterBuildsI18n === 'function') window.__svRefreshStarterBuildsI18n(); } catch (_) {}
    try { if (typeof window.__svRefreshFeedbackI18n === 'function') window.__svRefreshFeedbackI18n(); } catch (_) {}
    try { if (typeof window.__svRefreshFunnelI18n === 'function') window.__svRefreshFunnelI18n(); } catch (_) {}
  }
  function setLang(lang) {
    const next = lang === 'en' ? 'en' : 'zh';
    try { localStorage.setItem(STORAGE_KEY, next); } catch (_) {}
    window.__svHudForceRefresh = true;
    const r = applyLang(next); _syncArtBadgeLang();
    try { if (typeof window.__svUpdateHud === 'function') window.__svUpdateHud(); if (window.__svGraze && typeof window.__svGraze.refreshUi === 'function') window.__svGraze.refreshUi(); else if (typeof updateHud === 'function') updateHud(); } catch (_) {}
    return r;
  }

  function toggleLang() {
    return setLang(currentLang === 'en' ? 'zh' : 'en');
  }

  function makeToggleBtn(id) {
    const btn = document.createElement('button');
    btn.id = id;
    btn.type = 'button';
    btn.className = 'pill-opt sv-lang-toggle-btn';
    btn.textContent = currentLang === 'en' ? '🌐 中文' : '🌐 EN';
    btn.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      toggleLang();
    });
    return btn;
  }

  function ensureStyleAndButtons() {
    if (!_i18nGetEl('svI18nCss')) {
      const st = document.createElement('style');
      st.id = 'svI18nCss';
      st.textContent = [
        '#pauseOverlay #svLangTogglePause, #startOverlay #svLangToggleStart, .sv-lang-toggle-btn { min-width: 44px !important; min-height: 44px !important; max-height: none !important; height: 44px !important; padding: 0 11px !important; display: inline-flex !important; align-items: center !important; justify-content: center !important; font-size: 11.5px !important; font-weight: 700 !important; border: 1px solid rgba(125,211,252,0.58) !important; background: rgba(15,23,42,0.84) !important; color: #bae6fd !important; border-radius: 999px !important; cursor: pointer !important; white-space: nowrap !important; box-sizing: border-box !important; transition: background-color .16s ease, border-color .16s ease !important; transform: none !important; }',
        '.sv-lang-toggle-btn:hover { background: rgba(30,41,59,0.95) !important; border-color: #7dd3fc !important; transform: none !important; }',
        '#pauseOverlay .panel-sm > div:first-child > div:last-child { flex-wrap: wrap !important; justify-content: flex-end !important; max-width: 100% !important; }',
        '#pauseOverlay .panel, #pauseOverlay .panel-sm { overflow-x: clip !important; width: min(520px, calc(100vw - 20px)) !important; max-width: calc(100vw - 20px) !important; box-sizing: border-box !important; } #pauseOverlay .panel > *, #pauseOverlay .panel-sm > * { min-width: 0 !important; max-width: 100% !important; box-sizing: border-box !important; }',
        '#pauseOverlay #pauseBuildPanel { max-width: 100% !important; overflow-x: hidden !important; box-sizing: border-box !important; }',
        'html body #hud #btnBuild, html body #btnBuild { min-width: 44px !important; min-height: 44px !important; box-sizing: border-box !important; }',
        '#autoRulesOverlay #btnCloseAutoRules, #levelOverlay #btnLvAutoPick, #levelOverlay #btnLvReroll, #levelOverlay .ui-detail-toggle, #levelOverlay #btnLvQuickClose { min-height: 44px !important; min-width: 44px !important; padding: 6px 11px !important; display: inline-flex !important; align-items: center !important; justify-content: center !important; box-sizing: border-box !important; }'
      ].join('\n');
      (document.head || document.documentElement).appendChild(st);
    }

    if (!_i18nGetEl('svLangToggleStart')) {
      const tutBtn = _i18nGetEl('btnStartReplayTut');
      if (tutBtn && tutBtn.parentElement) {
        tutBtn.parentElement.insertBefore(makeToggleBtn('svLangToggleStart'), tutBtn.nextSibling);
      }
    }

    if (!_i18nGetEl('svLangTogglePause')) {
      const pauseTut = _i18nGetEl('btnPauseReplayTut');
      if (pauseTut && pauseTut.parentElement) {
        pauseTut.parentElement.insertBefore(makeToggleBtn('svLangTogglePause'), pauseTut.nextSibling);
      }
    }

    updateToggleButtons();
    if (currentLang === 'en') applyLang('en');
  }

  function bindOverlaySync() {
    if (typeof window.__svObserveDom !== 'function') return;
    ['ecoBody', 'autoRulesBody', 'buildBody', 'pauseBuildPanel', 'cloudSaveStatusBox', 'overStats', 'lvChoices', 'lvPlanBox'].forEach(function (bid) {
      const bEl = _i18nGetEl(bid);
      if (!bEl) return;
      window.__svObserveDom(bEl, { childList: true, subtree: bid === 'lvChoices' || bid === 'lvPlanBox' }, function () {
        if (currentLang === 'en') {
          if (bid === 'ecoBody') _syncEcoBodyLang(true);
          _syncAllOverlaysEn(true);
        }
      });
    });
    const lvPanel = _i18nQs('#levelOverlay .panel');
    if (lvPanel) {
      window.__svObserveDom(lvPanel, { childList: true }, function () {
        if (currentLang === 'en') _syncAllOverlaysEn(true);
      });
    }
    const _ovSyncTimers = Object.create(null);
    ['pauseOverlay', 'overOverlay', 'metaOverlay', 'buildOverlay', 'marketOverlay', 'cloudSaveOverlay', 'tutRoot', 'levelOverlay', 'curseOverlay', 'relicOverlay', 'challengeOverlay', 'archiveOverlay', 'ecoOverlay', 'autoRulesOverlay', 'lootModal'].forEach(function (oid) {
      const el = _i18nGetEl(oid);
      if (!el) return;
      window.__svObserveDom(el, { attributes: true, attributeFilter: ['class'] }, function () {
        if (_applyingLang || currentLang !== 'en' || !el.classList.contains('show')) return;
        if (oid === 'tutRoot' && !/[\u4e00-\u9fff]/.test(el.textContent || '')) return;
        if (_ovSyncTimers[oid]) return;
        _ovSyncTimers[oid] = setTimeout(function () {
          _ovSyncTimers[oid] = 0;
          if (_applyingLang || currentLang !== 'en' || !el.classList.contains('show')) return;
          if (oid === 'tutRoot' && !/[\u4e00-\u9fff]/.test(el.textContent || '')) return;
          applyLang('en', { skipOnboardingRender: oid === 'tutRoot' });
          if (oid === 'levelOverlay' || oid === 'lootModal') {
            setTimeout(function () { if (!_applyingLang && currentLang === 'en' && el.classList.contains('show')) _syncAllOverlaysEn(true); }, 60);
          }
        }, 0);
      });
    });
  }

  function boot() {
    ensureStyleAndButtons();
    bindOverlaySync();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }

  // R408 [红队·减法] BP-R407-1: Canvas elite affix nameplate EN mapper (0 CJK on canvas in EN mode)
  const _ELITE_AFFIX_EN = {
    '能量护盾': 'Aegis', '狂暴加速': 'Frenzy', '吸血': 'Vampiric', '死亡分裂': 'Split',
    '反伤光环': 'Thorns', '突进锁定': 'Dash Lock', '脉冲力场': 'Pulse Field', '重甲狂化': 'Iron Berserk',
    '精英': 'Elite', '首领': 'Boss', '重甲盾卫': 'Shield Guard', '分裂母体': 'Splitter'
  };
  window.__svFormatEliteAffix = function (raw) {
    if (!raw) return raw;
    if (currentLang !== 'en') return raw;
    let s = String(raw);
    if (!/[\u4e00-\u9fff]/.test(s)) return s;
    const keys = Object.keys(_ELITE_AFFIX_EN);
    for (let i = 0; i < keys.length; i++) {
      if (s.indexOf(keys[i]) !== -1) s = s.split(keys[i]).join(_ELITE_AFFIX_EN[keys[i]]);
    }
    if (/[\u4e00-\u9fff]/.test(s)) s = _translateOverlayText(s);
    return s;
  };

  window.__svI18n = {
    translateDynamicText: _translateOverlayText,
    translateText: _translateOverlayText,
    ready: true,
    getLang: function () { return currentLang; },
    setLang: setLang,
    toggleLang: toggleLang,
    applyLang: applyLang,
  };
})();

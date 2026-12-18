/* Overload Survivor Module: Lightweight Runtime CN<->EN Bilingual Switcher (BP-R355-1 / Gate #4)
 * - Defaults to 'zh' (zero impact on default Chinese UI or L1_copy_audit)
 * - Persists user preference in localStorage['sv_lang_v1']
 * - Injects stationary >=44x44px "中/EN" toggles in #startHeroBanner & #pauseOverlay
 * - Zero new MutationObservers (routes overlay sync through shared window.__svObserveDom)
 */
(function () {
  if (window.__svI18n && window.__svI18n.ready) return;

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
      const btn = document.getElementById(id);
      if (!btn) return;
      if (btn.textContent !== label) btn.textContent = label;
      btn.title = title;
      btn.setAttribute('aria-label', title);
      btn.dataset.lang = currentLang;
    });
  }

  function applyLang(lang) {
    const target = lang === 'en' ? 'en' : 'zh';
    const toEn = target === 'en';
    currentLang = target;
    try { document.documentElement.lang = toEn ? 'en' : 'zh-CN'; } catch (_) {}
    try { document.documentElement.dataset.svLang = target; } catch (_) {}

    Object.keys(ID_TEXT_EN).forEach(function (id) {
      swapTextNode(document.getElementById(id), ID_TEXT_EN[id], toEn);
    });

    Object.keys(PREFIX_EN).forEach(function (id) {
      swapPrefixBeforeSpan(document.getElementById(id), PREFIX_EN[id], toEn);
    });

    SEL_TEXT_EN.forEach(function (pair) {
      const el = document.querySelector(pair[0]);
      if (el) swapTextNode(el, pair[1], toEn);
    });

    document.querySelectorAll('.ui-detail-toggle').forEach(function (el) {
      swapTextNode(el, 'Compact ⇄ Full', toEn);
    });

    // Dynamic quick-start & feedback buttons
    const qs = document.getElementById('svQuickStartBtn');
    if (qs) {
      if (toEn) {
        if (qs.dataset.svI18nZh == null) qs.dataset.svI18nZh = qs.textContent || '';
        const diffMatch = (qs.dataset.svI18nZh || '').match(/\(N\d+\)/);
        qs.textContent = '⚡ Quick Start ' + (diffMatch ? diffMatch[0] : '(N1)');
      } else if (qs.dataset.svI18nZh != null) {
        qs.textContent = qs.dataset.svI18nZh;
      }
    }

    const fb = document.getElementById('svFeedbackBtn');
    if (fb) {
      const sp = fb.querySelector('span:last-child') || fb;
      swapTextNode(sp, 'Feedback', toEn);
    }

    // Dynamic HUD toggle buttons (View / Aim / Auto-Pause)
    const hudView = document.getElementById('btnView');
    if (hudView) {
      if (toEn) {
        if (hudView.dataset.svI18nZh == null) hudView.dataset.svI18nZh = hudView.textContent || '';
        const src = hudView.dataset.svI18nZh || '';
        hudView.textContent = src.indexOf('上帝') >= 0 ? 'View:God' : (src.indexOf('标准') >= 0 ? 'View:Std' : 'View:Wide');
      } else if (hudView.dataset.svI18nZh != null) { hudView.textContent = hudView.dataset.svI18nZh; }
    }
    const hudAim = document.getElementById('btnAim');
    if (hudAim) {
      if (toEn) {
        if (hudAim.dataset.svI18nZh == null) hudAim.dataset.svI18nZh = hudAim.textContent || '';
        hudAim.textContent = (hudAim.dataset.svI18nZh || '').indexOf('关') >= 0 ? 'Aim:OFF' : 'Aim:ON';
      } else if (hudAim.dataset.svI18nZh != null) { hudAim.textContent = hudAim.dataset.svI18nZh; }
    }
    const hudAp = document.getElementById('btnAutoPause');
    if (hudAp) {
      if (toEn) {
        if (hudAp.dataset.svI18nZh == null) hudAp.dataset.svI18nZh = hudAp.textContent || '';
        hudAp.textContent = (hudAp.dataset.svI18nZh || '').indexOf('关') >= 0 ? 'Auto-Pause:OFF' : 'Auto-Pause:ON';
      } else if (hudAp.dataset.svI18nZh != null) { hudAp.textContent = hudAp.dataset.svI18nZh; }
    }

    const apBtn = document.getElementById('svPauseAutoPauseBtn');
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
    const autoCurses = document.getElementById('btnAutoAllCurses');
    if (autoCurses) {
      if (toEn) {
        if (autoCurses.dataset.svI18nZh == null) autoCurses.dataset.svI18nZh = autoCurses.textContent || '';
        const isOn = (autoCurses.dataset.svI18nZh || '').indexOf('开') >= 0;
        autoCurses.textContent = isOn ? 'Auto-Curses: ON' : 'Auto-Curses: OFF';
      } else if (autoCurses.dataset.svI18nZh != null) {
        autoCurses.textContent = autoCurses.dataset.svI18nZh;
      }
    }
    const moreDiffs = document.getElementById('btnShowMoreDiffs');
    if (moreDiffs) {
      if (toEn) {
        if (moreDiffs.dataset.svI18nZh == null) moreDiffs.dataset.svI18nZh = moreDiffs.textContent || '';
        const isHide = (moreDiffs.dataset.svI18nZh || '').indexOf('收起') >= 0;
        moreDiffs.textContent = isHide ? 'Hide N4–N6 ▴' : 'More N4–N6 ▾';
      } else if (moreDiffs.dataset.svI18nZh != null) {
        moreDiffs.textContent = moreDiffs.dataset.svI18nZh;
      }
    }
    const turboBtn = document.getElementById('svTurboModeBtn');
    if (turboBtn) {
      if (toEn) {
        if (turboBtn.dataset.svI18nZh == null) turboBtn.dataset.svI18nZh = turboBtn.textContent || '';
        const isOn = (turboBtn.dataset.svI18nZh || '').indexOf('开') >= 0;
        turboBtn.textContent = isOn ? '⏱ 10m Turbo: ON' : '⏱ 10m Turbo: OFF';
      } else if (turboBtn.dataset.svI18nZh != null) {
        turboBtn.textContent = turboBtn.dataset.svI18nZh;
      }
    }
    const bgmBtn = document.getElementById('svPauseBgmToggleBtn');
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
    document.querySelectorAll('#startOverlay .sv-starter-pill').forEach(function (pill) {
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
    const dashBtn = document.getElementById('btnDash');
    if (dashBtn) {
      if (toEn) {
        if (dashBtn.dataset.svI18nZh == null) dashBtn.dataset.svI18nZh = dashBtn.innerHTML || '';
        dashBtn.innerHTML = (dashBtn.dataset.svI18nZh || '').replace(/冲刺/g, 'DASH');
      } else if (dashBtn.dataset.svI18nZh != null) {
        dashBtn.innerHTML = dashBtn.dataset.svI18nZh;
      }
    }
    const buildHudBtn = document.getElementById('svBuildHudBtn');
    if (buildHudBtn) {
      if (toEn) {
        if (buildHudBtn.dataset.svI18nZh == null) buildHudBtn.dataset.svI18nZh = buildHudBtn.textContent || '';
        buildHudBtn.textContent = (buildHudBtn.dataset.svI18nZh || '').replace(/构筑/g, 'Build');
      } else if (buildHudBtn.dataset.svI18nZh != null) {
        buildHudBtn.textContent = buildHudBtn.dataset.svI18nZh;
      }
    }
    const clarityBtn = document.getElementById('svClarityBtn');
    if (clarityBtn) {
      if (toEn) {
        if (clarityBtn.dataset.svI18nZh == null) clarityBtn.dataset.svI18nZh = clarityBtn.textContent || '';
        const srcC = clarityBtn.dataset.svI18nZh || '';
        clarityBtn.textContent = srcC.indexOf('开') >= 0 ? '👁 Clarity: ON' : '👁 Clarity: OFF';
      } else if (clarityBtn.dataset.svI18nZh != null) {
        clarityBtn.textContent = clarityBtn.dataset.svI18nZh;
      }
    }
    const bossSkillBtn = document.getElementById('btnBossSkillDrawer');
    if (bossSkillBtn) {
      if (toEn) {
        if (bossSkillBtn.dataset.svI18nZh == null) bossSkillBtn.dataset.svI18nZh = bossSkillBtn.textContent || '';
        bossSkillBtn.textContent = (bossSkillBtn.dataset.svI18nZh || '')
          .replace(/技能/g, 'Skills').replace(/生命/g, 'HP').replace(/伤害/g, 'DMG').replace(/护甲/g, 'ARM').replace(/速度/g, 'SPD').replace(/主/g, 'A').replace(/反/g, 'C').replace(/被/g, 'P');
      } else if (bossSkillBtn.dataset.svI18nZh != null) {
        bossSkillBtn.textContent = bossSkillBtn.dataset.svI18nZh;
      }
    }
    const fbBtn = document.getElementById('svFeedbackBtn');
    if (fbBtn) {
      if (toEn) {
        if (fbBtn.dataset.svI18nZh == null) fbBtn.dataset.svI18nZh = fbBtn.textContent || '';
        fbBtn.textContent = '💬 Feedback';
      } else if (fbBtn.dataset.svI18nZh != null) {
        fbBtn.textContent = fbBtn.dataset.svI18nZh;
      }
    }
    const quickScroll = document.getElementById('svQuickScrollBtn');
    if (quickScroll) {
      if (toEn) {
        if (quickScroll.dataset.svI18nZh == null) quickScroll.dataset.svI18nZh = quickScroll.textContent || '';
        quickScroll.textContent = 'Weapons';
      } else if (quickScroll.dataset.svI18nZh != null) {
        quickScroll.textContent = quickScroll.dataset.svI18nZh;
      }
    }
    const quickStart = document.getElementById('svQuickStartBtn');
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
    document.querySelectorAll('#startOverlay .sec-title, #startOverlay .starter-builds-label, #startOverlay #svStartCareerChip').forEach(function (el) {
      if (toEn) {
        if (el.dataset.svI18nZh == null) el.dataset.svI18nZh = el.textContent || '';
        const src = el.dataset.svI18nZh || '';
        for (let hi = 0; hi < headerSwaps.length; hi++) {
          if (src.indexOf(headerSwaps[hi][0]) >= 0) {
            if (headerSwaps[hi][0] === '生涯进度') {
              const m = src.match(/(\d+\/\d+)/);
              el.textContent = '🏅 Career ' + (m ? m[1] : '') + ' Runs';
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
    document.querySelectorAll('#pauseOverlay .stat-lbl, #pauseOverlay .sec-title, #pauseOverlay h3, #pauseOverlay .pause-stat-label').forEach(function (el) {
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
    document.querySelectorAll('#pauseOverlay button').forEach(function (btn) {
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
            '追踪蜂群': 'Homing Swarm', '极寒冻光束': 'Cryo Beam', '极寒冰核': 'Frost Core',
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
    const tutSkip = document.getElementById('btnTutSkip');
    if (tutSkip) {
      if (toEn) {
        if (tutSkip.dataset.svI18nZh == null) tutSkip.dataset.svI18nZh = tutSkip.textContent || '跳过教程';
        tutSkip.textContent = 'Skip';
      } else if (tutSkip.dataset.svI18nZh != null) {
        tutSkip.textContent = tutSkip.dataset.svI18nZh;
      }
    }
    const tutNext = document.getElementById('btnTutNext');
    if (tutNext) {
      if (toEn) {
        if (tutNext.dataset.svI18nZh == null) tutNext.dataset.svI18nZh = tutNext.textContent || '下一步';
        const srcN = (tutNext.dataset.svI18nZh || '').trim();
        tutNext.textContent = /完成|开始|知道/.test(srcN) ? 'Got it!' : 'Next';
      } else if (tutNext.dataset.svI18nZh != null) {
        tutNext.textContent = tutNext.dataset.svI18nZh;
      }
    }
    document.querySelectorAll('#buildOverlay .sv-build-qfilter-btn').forEach(function (fb) {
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
    document.querySelectorAll('#pauseOverlay summary').forEach(function (sm) {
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
    const lvAuto = document.getElementById('btnLvAutoPick');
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
    const lvReroll = document.getElementById('btnLvReroll');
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
    const lvClose = document.getElementById('btnLvQuickClose');
    if (lvClose) {
      if (toEn) {
        if (lvClose.dataset.svI18nZh == null) lvClose.dataset.svI18nZh = lvClose.textContent || '关闭返回';
        lvClose.textContent = 'Close';
      } else if (lvClose.dataset.svI18nZh != null) {
        lvClose.textContent = lvClose.dataset.svI18nZh;
      }
    }
    const lvBadge = document.getElementById('lvModalBadge');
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
      const mt = document.querySelector(modalTitles[mi][0]);
      if (!mt) continue;
      if (toEn) {
        if (mt.dataset.svI18nZh == null && /[\u4e00-\u9fff]/.test(mt.textContent || '')) mt.dataset.svI18nZh = mt.textContent || '';
        mt.textContent = modalTitles[mi][1];
      } else if (mt.dataset.svI18nZh != null) {
        mt.textContent = mt.dataset.svI18nZh;
      }
    }

    // R364 BP-R364-1 (ADV-R363-P1-01): Close final 7 EN button leaks in #metaOverlay (2) & #archiveOverlay (5)
    const metaMax = document.getElementById('btnMetaMaxAll');
    if (metaMax) {
      if (toEn) {
        if (metaMax.dataset.svI18nZh == null && /[\u4e00-\u9fff]/.test(metaMax.textContent || '')) metaMax.dataset.svI18nZh = metaMax.textContent || '';
        metaMax.textContent = '⚡ Max All';
      } else if (metaMax.dataset.svI18nZh != null) {
        metaMax.textContent = metaMax.dataset.svI18nZh;
      }
    }
    ['svMetaOneHandBackBtn', 'svArchiveOneHandBackBtn'].forEach(function (bid) {
      const b = document.getElementById(bid);
      if (!b) return;
      if (toEn) {
        if (b.dataset.svI18nZh == null && /[\u4e00-\u9fff]/.test(b.textContent || '')) b.dataset.svI18nZh = b.textContent || '';
        b.textContent = '← Back';
      } else if (b.dataset.svI18nZh != null) {
        b.textContent = b.dataset.svI18nZh;
      }
    });
    document.querySelectorAll('#archiveOverlay button').forEach(function (ab) {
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
    const metaShard = document.getElementById('metaShardTxt');
    if (metaShard) {
      if (toEn) {
        const curM = (metaShard.textContent || '').trim();
        if (/[\u4e00-\u9fff]/.test(curM)) metaShard.dataset.svI18nZh = curM;
        metaShard.textContent = (metaShard.dataset.svI18nZh || curM).replace(/基因碎片/g, 'Gene Shards');
      } else if (metaShard.dataset.svI18nZh != null) {
        metaShard.textContent = metaShard.dataset.svI18nZh;
      }
    }
    const archShard = document.getElementById('archiveShardPill');
    if (archShard) {
      if (toEn) {
        const curA = (archShard.textContent || '').trim();
        if (/[\u4e00-\u9fff]/.test(curA)) archShard.dataset.svI18nZh = curA;
        archShard.textContent = (archShard.dataset.svI18nZh || curA).replace(/基因碎片/g, 'Gene Shards');
      } else if (archShard.dataset.svI18nZh != null) {
        archShard.textContent = archShard.dataset.svI18nZh;
      }
    }
    document.querySelectorAll('#metaOverlay div, #metaOverlay span, #metaOverlay .tag, #metaOverlay .pill').forEach(function (el) {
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
    document.querySelectorAll('#archiveOverlay div, #archiveOverlay span, #archiveOverlay b').forEach(function (el) {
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
        const el = document.getElementById(id);
        if (el) el.textContent = toEn ? enTxt : zhTxt;
      };
      _syncPair('svCopyRecapBtn', '📋 Copy Summary', '📋 复制战报摘要');
      _syncPair('svRecapMetaBtn', '🧬 Gene Lab', '🧬 强化基因');
      _syncPair('svRecapReplayBtn', '⚡ Replay Same Build', '⚡ 一键再来同流派');
      const nxBtn = document.getElementById('svRecapNextArchetypeBtn');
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
      const fbCardH3 = document.querySelector('#svFeedbackCard h3');
      if (fbCardH3) fbCardH3.textContent = toEn ? 'Feedback & Suggestions (Survivor)' : '反馈与建议（弹幕生存）';
      const fbTxt = document.getElementById('svFeedbackText');
      if (fbTxt) fbTxt.placeholder = toEn ? 'Share bugs, lag scenes, or weapon ideas (auto-attaches viewport & run context).' : '说说你遇到的问题、卡顿场景或想要的武器/改动（无需登录，自动附带当前视口与局内环境）';
      const fbCatMap = {
        '手感与爽感': ['Combat Feel', '手感与爽感'],
        '画面与弹幕看不清': ['Visual Clarity', '画面看不清'],
        '卡顿与Bug': ['Lag & Bugs', '卡顿与Bug'],
        '文案与新手引导': ['Guide & Copy', '新手与文案']
      };
      document.querySelectorAll('#svFeedbackCats .sv-fb-cat').forEach(function (c) {
        const k = c.getAttribute('data-cat') || '';
        if (fbCatMap[k]) c.textContent = toEn ? fbCatMap[k][0] : fbCatMap[k][1];
      });
    } catch (_) {}
    updateToggleButtons();
    return currentLang;
  }

  function setLang(lang) {
    const next = lang === 'en' ? 'en' : 'zh';
    try { localStorage.setItem(STORAGE_KEY, next); } catch (_) {}
    return applyLang(next);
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
    if (!document.getElementById('svI18nCss')) {
      const st = document.createElement('style');
      st.id = 'svI18nCss';
      st.textContent = [
        '#pauseOverlay #svLangTogglePause, #startOverlay #svLangToggleStart, .sv-lang-toggle-btn { min-width: 44px !important; min-height: 44px !important; max-height: none !important; height: 44px !important; padding: 0 11px !important; display: inline-flex !important; align-items: center !important; justify-content: center !important; font-size: 11.5px !important; font-weight: 700 !important; border: 1px solid rgba(125,211,252,0.58) !important; background: rgba(15,23,42,0.84) !important; color: #bae6fd !important; border-radius: 999px !important; cursor: pointer !important; white-space: nowrap !important; box-sizing: border-box !important; transition: background-color .16s ease, border-color .16s ease !important; transform: none !important; }',
        '.sv-lang-toggle-btn:hover { background: rgba(30,41,59,0.95) !important; border-color: #7dd3fc !important; transform: none !important; }',
        '#pauseOverlay .panel-sm > div:first-child > div:last-child { flex-wrap: wrap !important; justify-content: flex-end !important; max-width: 100% !important; }',
        '#pauseOverlay .panel, #pauseOverlay .panel-sm { overflow-x: clip !important; width: min(520px, calc(100vw - 20px)) !important; max-width: calc(100vw - 20px) !important; box-sizing: border-box !important; } #pauseOverlay .panel > *, #pauseOverlay .panel-sm > * { min-width: 0 !important; max-width: 100% !important; box-sizing: border-box !important; }',
        '#pauseOverlay #pauseBuildPanel { max-width: 100% !important; overflow-x: hidden !important; box-sizing: border-box !important; }',
        '#levelOverlay #btnLvAutoPick, #levelOverlay #btnLvReroll, #levelOverlay .ui-detail-toggle, #levelOverlay #btnLvQuickClose { min-height: 44px !important; min-width: 44px !important; padding: 6px 11px !important; display: inline-flex !important; align-items: center !important; justify-content: center !important; box-sizing: border-box !important; }'
      ].join('\n');
      (document.head || document.documentElement).appendChild(st);
    }

    if (!document.getElementById('svLangToggleStart')) {
      const tutBtn = document.getElementById('btnStartReplayTut');
      if (tutBtn && tutBtn.parentElement) {
        tutBtn.parentElement.insertBefore(makeToggleBtn('svLangToggleStart'), tutBtn.nextSibling);
      }
    }

    if (!document.getElementById('svLangTogglePause')) {
      const pauseTut = document.getElementById('btnPauseReplayTut');
      if (pauseTut && pauseTut.parentElement) {
        pauseTut.parentElement.insertBefore(makeToggleBtn('svLangTogglePause'), pauseTut.nextSibling);
      }
    }

    updateToggleButtons();
    if (currentLang === 'en') applyLang('en');
  }

  function bindOverlaySync() {
    if (typeof window.__svObserveDom !== 'function') return;
    ['pauseOverlay', 'overOverlay', 'metaOverlay', 'buildOverlay', 'marketOverlay', 'cloudSaveOverlay', 'tutRoot', 'levelOverlay', 'curseOverlay', 'relicOverlay', 'challengeOverlay', 'archiveOverlay'].forEach(function (oid) {
      const el = document.getElementById(oid);
      if (!el) return;
      window.__svObserveDom(el, { attributes: true, attributeFilter: ['class'] }, function () {
        if (currentLang === 'en' && el.classList.contains('show')) {
          applyLang('en');
        }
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

  window.__svI18n = {
    ready: true,
    getLang: function () { return currentLang; },
    setLang: setLang,
    toggleLang: toggleLang,
    applyLang: applyLang,
  };
})();

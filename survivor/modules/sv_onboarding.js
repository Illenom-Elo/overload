/* Overload Survivor Mode — M2 Onboarding & 1-Click Quick-Start Enhancer
 * - Adds a sticky above-the-fold Quick-Start bar on mobile/compact viewports so players enter combat in <=1 click
 * - Converts OnboardingGuide into a compact, non-blocking HUD pill with fast auto-advance (never blocks auto-idle)
 */
(function () {
  if (typeof window === 'undefined' || window.__SV_ONBOARDING_INIT__) return;
  window.__SV_ONBOARDING_INIT__ = true;

  function injectStyles() {
    if (document.getElementById('svOnboardingStyle')) return;
    const style = document.createElement('style');
    style.id = 'svOnboardingStyle';
    style.textContent =
      '#svQuickStartBar{display:none;position:fixed;left:12px;right:78px;bottom:10px;z-index:8850;gap:8px;align-items:center;padding:8px 10px;border-radius:14px;background:rgba(12,16,38,0.94);border:1px solid rgba(110,243,197,0.5);box-shadow:0 8px 28px rgba(0,0,0,0.6);backdrop-filter:blur(8px);}' +
      '#svQuickStartBar.visible{display:flex;}' +
      '#svQuickStartBtn{flex:1;min-width:0;min-height:44px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;border:none;border-radius:10px;background:linear-gradient(90deg,#38bdf8,#6ef3c5);color:#061224;font:800 14px/1.1 system-ui,-apple-system,sans-serif;cursor:pointer;padding:0 14px;box-shadow:0 4px 14px rgba(56,189,248,0.35);}' +
      '#svQuickStartBtn:active{transform:scale(0.97);}' +
      '#svQuickScrollBtn{min-height:44px;padding:0 12px;border-radius:10px;border:1px solid rgba(125,211,252,0.4);background:#172042;color:#bae6fd;font:600 12px/1 system-ui,sans-serif;cursor:pointer;white-space:nowrap;}' +
      '@media (max-width: 899px), (max-height: 759px){#startOverlay{padding-bottom:84px!important;}#startOverlay .lobby-panel{margin-bottom:12px;}}' +
      '@media (max-height: 460px){#svQuickStartBar{padding:4px 8px;bottom:10px;}#startOverlay{padding-bottom:76px!important;}#tutCard{bottom:max(64px,calc(env(safe-area-inset-bottom,0px) + 64px))!important;padding:6px 10px!important;}#tutCard .tut-body{font-size:11px!important;line-height:1.32!important;}}' +
      'body.ui-compact #startDiffGrid .diff-desc-txt{-webkit-line-clamp:3;line-clamp:3;}' +
      '@media (min-width: 900px) and (min-height: 760px){#svQuickStartBar{display:none!important;}}' +
      '#tutRoot{pointer-events:none!important;}' +
      '#tutCard{pointer-events:auto;max-width:min(360px,calc(100vw - 24px))!important;padding:10px 12px!important;border-radius:12px!important;backdrop-filter:blur(8px);opacity:0.94;}' +
      '#tutCard .tut-body{font-size:12px!important;line-height:1.45!important;}' +
      '#svDiffCollapseBtn{margin-left:8px;padding:3px 10px;border-radius:999px;border:1px solid rgba(125,211,252,0.4);background:#172042;color:#bae6fd;font:600 11px/1.3 system-ui,sans-serif;cursor:pointer;touch-action:manipulation;}@media (pointer:coarse),(max-width:900px){#svDiffCollapseBtn{min-height:36px;padding:6px 12px;font-size:12px;}}' +
      '#startDiffGrid.sv-diff-compact .diff-desc-txt,#startDiffGrid.sv-diff-compact .diff-desc,#startDiffGrid.sv-diff-compact p,#startDiffGrid.sv-diff-compact small{display:none!important;}' +
      '#startDiffGrid.sv-diff-compact .card,#startDiffGrid.sv-diff-compact .diff-card{padding-top:6px!important;padding-bottom:6px!important;}' + '@keyframes svRerollCuePulse{0%,100%{box-shadow:0 0 0 0 rgba(250,204,21,0.1);}50%{box-shadow:0 0 0 3px rgba(250,204,21,0.75),0 0 14px rgba(250,204,21,0.5);}}' + '.sv-reroll-cue{animation:svRerollCuePulse 0.85s ease-in-out 1;}' + '.sv-starter-match{position:relative;}' + '@keyframes svDiffActiveGlow{0%,100%{box-shadow:0 0 0 1px rgba(110,243,197,0.45),0 0 10px rgba(110,243,197,0.2);}50%{box-shadow:0 0 0 1.5px rgba(110,243,197,0.85),0 0 16px rgba(110,243,197,0.42);}}' + '#startDiffGrid .diff-card.active,#startDiffGrid .card.active{animation:svDiffActiveGlow 2.4s ease-in-out infinite;}' + '.sv-preset-corner-tag{position:absolute;top:4px;right:6px;padding:1px 6px;border-radius:999px;background:rgba(16,185,129,0.22);border:1px solid rgba(52,211,153,0.65);color:#6ee7b7;font-size:10px;line-height:1.2;pointer-events:none;z-index:2;}.sv-preset-full-crown{display:inline-flex;align-items:center;margin-left:4px;padding:0 5px;border-radius:999px;background:rgba(250,204,21,0.22);border:1px solid rgba(250,204,21,0.72);color:#fef08a;font-size:9.5px;font-weight:800;line-height:1.3;white-space:nowrap;}.sv-reroll-hit-chip{display:inline-flex;align-items:center;margin-left:6px;padding:2px 7px;border-radius:999px;background:rgba(16,185,129,0.22);border:1px solid rgba(52,211,153,0.7);color:#6ee7b7;font:700 10.5px/1.2 system-ui,sans-serif;white-space:nowrap;pointer-events:none;}.sv-preset-applied-toast{display:inline-flex;align-items:center;margin-left:6px;padding:2px 8px;border-radius:999px;background:rgba(16,185,129,0.22);border:1px solid rgba(52,211,153,0.72);color:#6ee7b7;font:700 10.5px/1.2 system-ui,sans-serif;white-space:nowrap;pointer-events:none;}@keyframes svStartReadyPulse{0%,100%{box-shadow:0 4px 14px rgba(56,189,248,0.38);}50%{box-shadow:0 0 0 3px rgba(110,243,197,0.45),0 0 20px rgba(56,189,248,0.65);}}.sv-start-ready-pulse{animation:svStartReadyPulse 2s ease-in-out infinite;}';
    document.head.appendChild(style);
  }

  function injectQuickStartBar() {
    if (document.getElementById('svQuickStartBar')) return;
    const bar = document.createElement('div');
    bar.id = 'svQuickStartBar';
    bar.innerHTML =
      '<button type="button" id="svQuickStartBtn">⚡ 立即开爽 · 启动超载</button>' +
      '<button type="button" id="svQuickScrollBtn">选武器</button>';
    document.body.appendChild(bar);

    const startBtn = bar.querySelector('#svQuickStartBtn');
    const scrollBtn = bar.querySelector('#svQuickScrollBtn');

    startBtn.addEventListener('click', function () {
      const nativeBtn = document.getElementById('btnStartGame');
      if (nativeBtn) {
        nativeBtn.click();
      } else if (typeof startGame === 'function') {
        startGame(false);
      }
      syncBarVisibility();
    });

    scrollBtn.addEventListener('click', function () {
      const target = document.getElementById('svStarterStrip') || document.getElementById('startWeaponGrid');
      if (target && target.scrollIntoView) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });

    let nativeBtnInView = false;
    function syncBarVisibility() {
      const overlay = document.getElementById('startOverlay');
      const isStartVisible = Boolean(overlay && overlay.classList.contains('show'));
      if (isStartVisible) {
        const nativeBtn = document.getElementById('btnStartGame');
        if (nativeBtn) {
          const r = nativeBtn.getBoundingClientRect();
          nativeBtnInView = r.width > 0 && r.height > 0 && r.top >= 0 && r.bottom <= window.innerHeight + 4;
        }
      } else {
        nativeBtnInView = false;
      }
      bar.classList.toggle('visible', isStartVisible && !nativeBtnInView);
    }

    const overlay = document.getElementById('startOverlay');
    if (overlay && typeof MutationObserver !== 'undefined') {
      new MutationObserver(syncBarVisibility).observe(overlay, { attributes: true, attributeFilter: ['class'] });
    }
    const nativeBtn = document.getElementById('btnStartGame');
    if (nativeBtn && typeof IntersectionObserver !== 'undefined') {
      new IntersectionObserver(function (entries) {
        for (let i = 0; i < entries.length; i++) {
          nativeBtnInView = entries[i].isIntersecting && entries[i].intersectionRatio >= 0.85;
        }
        const ov = document.getElementById('startOverlay');
        const vis = Boolean(ov && ov.classList.contains('show'));
        bar.classList.toggle('visible', vis && !nativeBtnInView);
      }, { threshold: [0, 0.85, 1] }).observe(nativeBtn);
    }
    window.addEventListener('resize', syncBarVisibility);
    window.addEventListener('scroll', syncBarVisibility, { passive: true });
    if (overlay) overlay.addEventListener('scroll', syncBarVisibility, { passive: true });
    setTimeout(syncBarVisibility, 120);
    setTimeout(syncBarVisibility, 450);
    syncBarVisibility();
  }

  function enhanceOnboardingGuide() {
    try {
      if (typeof OnboardingGuide === 'undefined' || !OnboardingGuide) return;
      // Shorten verbose tutorial copy to crisp 1-line human-readable hints
      if (Array.isArray(OnboardingGuide.steps) && OnboardingGuide.steps.length >= 5) {
        OnboardingGuide.steps[0].body = '拖动左下摇杆 / WASD 走位，武器<b>自动开火</b>，空格/冲刺躲弹幕。';
        OnboardingGuide.steps[1].body = '升级三选一优先拿带 <b>⚡优先 / ★可融合</b> 标记，双武器满级合神器。';
        OnboardingGuide.steps[2].body = '点顶部 <b>配装</b> 穿戴掉落装备，凑 2/4/6 件触发套装质变。';
        OnboardingGuide.steps[3].body = 'Boss 登场注意地面 <b>红色预警圈</b>，及时冲刺躲避。';
        OnboardingGuide.steps[4].body = '右上可切 <b>1x–4x 倍速</b>，暂停页支持全自动托管挂机。';
      }
      // Patch tick so auto-idle/ecoMode never gets bothered and steps auto-dismiss briskly
      const origTick = OnboardingGuide.tick;
      if (typeof origTick === 'function' && !OnboardingGuide.__svPatched) {
        OnboardingGuide.__svPatched = true;
        if (!window.__svMoveFadeBound) {
          window.__svMoveFadeBound = true;
          const onFirstMove = function (ev) {
            try {
              if (ev && ev.type === 'keydown') {
                const k = String(ev.key || '').toLowerCase();
                if (!['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].includes(k)) return;
              }
              window.__svMoveInputSeen = true;
              if (OnboardingGuide.active && OnboardingGuide.step === 0) {
                setTimeout(function () {
                  try {
                    if (OnboardingGuide.active && OnboardingGuide.step === 0) {
                      if (OnboardingGuide.steps && OnboardingGuide.steps.length > 1) OnboardingGuide.next();
                      else OnboardingGuide.hide();
                    }
                  } catch (_) {}
                }, 450);
              }
            } catch (_) {}
          };
          window.addEventListener('keydown', onFirstMove, { passive: true });
          const joy = document.getElementById('joyZone') || document.getElementById('canvas');
          if (joy) joy.addEventListener('pointerdown', onFirstMove, { passive: true });
        }
        OnboardingGuide.tick = function () {
          try {
            if (typeof state !== 'undefined' && state && state.settings && (state.settings.lightAutoMove || state.ecoMode)) {
              this.hide();
              return;
            }
            if (this.active && typeof state !== 'undefined' && state && (state.time || 0) <= 180 && Array.isArray(state.activeCombos) && state.activeCombos.length > 0) {
              const tc = document.getElementById('tutCard');
              if (tc && !tc.querySelector('.sv-tut-synergy-launch')) {
                const tag = document.createElement('span');
                tag.className = 'sv-tut-synergy-launch';
                tag.style.cssText = 'display:inline-block;margin-left:6px;padding:1px 6px;border-radius:999px;background:rgba(56,189,248,0.2);border:1px solid rgba(56,189,248,0.55);color:#bae6fd;font-size:10px;font-weight:700;';
                tag.textContent = '🚀流派启航';
                const hdr = tc.querySelector('.tut-head, h4, b') || tc;
                hdr.appendChild(tag);
              }
            }
            if (this.active && typeof state !== 'undefined' && state && (state.time || 0) <= 60 && (Number(state.lv) || 1) >= 2 && state.player && Number(state.player.maxHp) > 0 && (Number(state.player.hp) / Number(state.player.maxHp)) >= 0.7) {
              const tc2 = document.getElementById('tutCard');
              if (tc2 && !tc2.querySelector('.sv-tut-early-momentum')) {
                const mTag = document.createElement('span');
                mTag.className = 'sv-tut-early-momentum';
                mTag.style.cssText = 'display:inline-block;margin-left:6px;padding:1px 6px;border-radius:999px;background:rgba(16,185,129,0.2);border:1px solid rgba(52,211,153,0.58);color:#6ee7b7;font-size:10px;font-weight:700;';
                mTag.textContent = '✨开局顺风';
                const hdr2 = tc2.querySelector('.tut-head, h4, b') || tc2;
                hdr2.appendChild(mTag);
              }
            }
            const elapsed = (typeof state !== 'undefined' && state ? (state.time || 0) : 0) - (this.stepSince || 0);
            const fastLimit = [8, 12, 12, 10, 8][this.step] || 10;
            if (this.active && elapsed > fastLimit) {
              if (this.step + 1 >= this.steps.length) this.finish(false);
              else this.next();
              return;
            }
          } catch (_) {}
          return origTick.apply(this, arguments);
        };
      }
    } catch (_) {}
  }


  function injectDiffCollapse() {
    try {
      const grid = document.getElementById('startDiffGrid');
      if (!grid || document.getElementById('svDiffCollapseBtn')) return;
      const header = grid.previousElementSibling;
      if (!header) return;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.id = 'svDiffCollapseBtn';
      let compact = false;
      try { compact = localStorage.getItem('sv_diff_compact_v1') === '1'; } catch (_) {}
      function getSelectedDiffLabel() {
        try {
          const sel = grid.querySelector('.selected, .active, [aria-pressed="true"], [data-selected="1"]');
          if (sel) {
            const raw = (sel.dataset && (sel.dataset.diff || sel.dataset.id)) || (sel.innerText || '').trim();
            const tok = raw.split(/[\s\n·]+/).filter(Boolean)[0] || '';
            const txt = (sel.innerText || '');
            const multM = txt.match(/(基准|梯度)\s*[0-9.]+x/);
            if (tok) return multM ? (tok.slice(0, 6) + '·' + multM[0].replace(/\s+/g, '')) : tok.slice(0, 8);
          }
          const st = (typeof state !== 'undefined' && state) ? state : window.state;
          if (st && st.diffId) return String(st.diffId).toUpperCase().slice(0, 8);
        } catch (_) {}
        return '';
      }
      function applyState() {
        grid.classList.toggle('sv-diff-compact', compact);
        const selLabel = getSelectedDiffLabel();
        const activeLabel = compact ? selLabel : '';
        const tierCount = grid.children && grid.children.length ? grid.children.length : 6;
        const isHighRisk = Boolean(selLabel && !/^N1\b/i.test(selLabel));
        btn.style.borderColor = isHighRisk ? 'rgba(251, 146, 60, 0.72)' : '';
        btn.style.color = isHighRisk ? '#fdba74' : '';
        btn.textContent = compact
          ? (activeLabel ? '展开难度详情 (' + (isHighRisk ? '⚠高难 ' : '已选 ') + activeLabel + ' · ' + tierCount + '档) ▾' : '展开难度详情 (' + tierCount + '档) ▾')
          : (isHighRisk ? '收起难度详情 (⚠' + selLabel + ') ▴' : '收起难度详情 (✓新手推荐) ▴');
        const shortLabel = selLabel ? selLabel.split('·')[0] : '';
        const isHighDiff = /^N[4-6]/i.test(shortLabel);
        let hdTip = document.getElementById('svHighDiffRewardTip');
        if (isHighDiff && !hdTip && btn.parentNode) {
          hdTip = document.createElement('span');
          hdTip.id = 'svHighDiffRewardTip';
          hdTip.style.cssText = 'margin-left:6px;padding:1px 6px;border-radius:999px;background:rgba(251,146,60,0.18);border:1px solid rgba(251,146,60,0.65);color:#fdba74;font:700 10.5px/1.25 system-ui,sans-serif;white-space:nowrap;';
          hdTip.textContent = '⚠高难收益提升';
          btn.insertAdjacentElement('afterend', hdTip);
        } else if (hdTip) {
          hdTip.style.display = isHighDiff ? 'inline-block' : 'none';
        }
        const qsBtn = document.getElementById('svQuickStartBtn');
        if (qsBtn) {
          const hasStartWeapon = Boolean(document.querySelector('#startWeaponGrid .selected, #startWeaponGrid .active'));
          const hasRecMatch = Boolean(document.querySelector('#startWeaponGrid .sv-starter-match.selected, #startWeaponGrid .sv-starter-match.active, #svStarterStrip .sv-starter-pill.matched'));
          let isVeteranSave = false;
          try {
            const rawM = localStorage.getItem('overload_survivor_meta_v1');
            const parsedM = rawM ? JSON.parse(rawM) : (typeof meta !== 'undefined' ? meta : window.meta);
            isVeteranSave = Boolean(parsedM && Array.isArray(parsedM.vaultGears) && parsedM.vaultGears.length >= 1);
          } catch (_) {}
          const isMidDiff = /^N[2-3]/i.test(shortLabel);
          const isN1Short = /^N1\b/i.test(shortLabel);
          let vetLockedCnt = 0;
          try { const rmv = JSON.parse(localStorage.getItem('survivor_meta_v2') || '{}'); if (Array.isArray(rmv.vaultGears)) vetLockedCnt = rmv.vaultGears.filter((g) => g && g.locked).length; } catch (_) {}
          const extraTag = isHighDiff ? ((isVeteranSave && hasRecMatch) ? '·🔥高难流派直冲' : (hasStartWeapon ? '·高难·高收益' : '·高难就绪')) : ((isVeteranSave && isMidDiff) ? '·⚔老兵进阶' : ((isVeteranSave && vetLockedCnt >= 2 && isN1Short) ? '·🛡神装就绪' : ((!isVeteranSave && isMidDiff && hasRecMatch) ? '·⚔进阶流派开荒' : ((!isVeteranSave && isN1Short && hasRecMatch) ? '·★黄金开局' : (hasRecMatch ? '·推荐开局' : '')))));
          qsBtn.textContent = shortLabel ? ('⚡ 立即开爽 (' + shortLabel + extraTag + ') · 启动超载') : '⚡ 立即开爽 · 启动超载';
        }
        try {
          const sbBar = document.querySelector('#svStarterPresetBar, .sv-starter-bar');
          if (sbBar && shortLabel) {
            let sdPill = sbBar.querySelector('#svStarterDiffSyncPill');
            if (!sdPill) {
              sdPill = document.createElement('span');
              sdPill.id = 'svStarterDiffSyncPill';
              sdPill.style.cssText = 'display:inline-block;padding:1px 6px;border-radius:999px;background:rgba(56,189,248,0.15);border:1px solid rgba(56,189,248,0.45);color:#bae6fd;font:700 10.5px/1.25 system-ui,sans-serif;white-space:nowrap;flex-shrink:0;';
              sbBar.insertBefore(sdPill, sbBar.firstChild);
            }
            sdPill.textContent = shortLabel + (isHighDiff ? '·高难' : '·推荐');
          }
        } catch (_) {}
      }
      btn.addEventListener('click', function () {
        compact = !compact;
        try { localStorage.setItem('sv_diff_compact_v1', compact ? '1' : '0'); } catch (_) {}
        applyState();
      });
      grid.addEventListener('click', function () {
        setTimeout(applyState, 20);
        ['btnStartGame', 'svQuickStartBtn'].forEach(function (id) {
          const b = document.getElementById(id);
          if (b) b.classList.add('sv-start-ready-pulse');
        });
      });
      if (typeof MutationObserver !== 'undefined' && !grid.__svDiffLabelObs) {
        grid.__svDiffLabelObs = true;
        new MutationObserver(applyState).observe(grid, { attributes: true, attributeFilter: ['class'], subtree: true, childList: true });
      }
      header.appendChild(btn);
      applyState();
    } catch (_) {}
  }

  function injectN1Badge() {
    try {
      const grid = document.getElementById('startDiffGrid');
      if (!grid) return;
      function apply() {
        const firstCard = grid.firstElementChild;
        if (!firstCard || firstCard.querySelector('.sv-n1-rec')) return;
        const badge = document.createElement('span');
        badge.className = 'sv-n1-rec';
        badge.textContent = '新手首选';
        badge.style.cssText = 'display:inline-block;margin-left:6px;padding:1px 6px;border-radius:999px;background:rgba(110,243,197,0.16);border:1px solid rgba(110,243,197,0.5);color:#6ef3c5;font:700 10.5px/1.3 system-ui,sans-serif;vertical-align:middle;';
        const titleEl = firstCard.querySelector('strong, b, .diff-name, .card-title, span') || firstCard.firstElementChild || firstCard;
        if (titleEl) titleEl.appendChild(badge);
      }
      apply();
      if (typeof MutationObserver !== 'undefined' && !grid.__svN1Obs) {
        grid.__svN1Obs = true;
        new MutationObserver(apply).observe(grid, { childList: true });
      }
    } catch (_) {}
  }

  function init() {
    injectStyles();
    injectQuickStartBar();
    injectDiffCollapse();
    injectN1Badge();
    enhanceOnboardingGuide();
    document.addEventListener('click', function (e) {
      try {
        const pill = e.target && e.target.closest ? e.target.closest('#svStarterStrip button') : null;
        if (!pill) return;
        const stripEl = document.getElementById('svStarterStrip');
        if (stripEl) {
          const oldToast = stripEl.querySelector('.sv-preset-applied-toast');
          if (oldToast) oldToast.remove();
          const pToast = document.createElement('span');
          pToast.className = 'sv-preset-applied-toast';
          const selDiff = document.querySelector('#startDiffGrid .card.selected');
          const isN1Sel = !selDiff || selDiff.getAttribute('data-did') === 'n1';
          const didSel = selDiff ? String(selDiff.getAttribute('data-did') || '').toLowerCase() : 'n1';
          const isHighDiffSel = /^n[4-6]$/.test(didSel);
          pToast.textContent = isN1Sel ? '✓ 已应用流派 · ✓新手稳推' : (isHighDiffSel ? '✓ 已应用流派 · 🔥高难速通核' : '✓ 已应用流派');
          stripEl.appendChild(pToast);
          setTimeout(function () { try { pToast.remove(); } catch (_) {} }, 2000);
        }
        ['btnStartGame', 'svQuickStartBtn'].forEach(function (id) {
          const b = document.getElementById(id);
          if (b) b.classList.add('sv-start-ready-pulse');
        });
        setTimeout(function () {
          const grid = document.getElementById('startWeaponGrid');
          if (!grid) return;
          grid.querySelectorAll('.sv-starter-match').forEach(function (card) {
            if (!card.querySelector('.sv-preset-corner-tag')) {
              const tag = document.createElement('span');
              tag.className = 'sv-preset-corner-tag';
              tag.textContent = '🎯流派起点';
              card.appendChild(tag);
            }
          });
          document.querySelectorAll('#svStarterStrip .sv-preset-full-crown').forEach(function (el) { el.remove(); });
          const matchedLen = grid.querySelectorAll('.sv-starter-match').length;
          const reqLen = Number(pill.getAttribute('data-req-len')) || 2;
          if (matchedLen >= reqLen && !pill.querySelector('.sv-preset-full-crown')) {
            const crown = document.createElement('span');
            crown.className = 'sv-preset-full-crown';
            crown.textContent = '★天胡开局';
            pill.appendChild(crown);
          }
          const hits = grid.querySelectorAll('.sv-starter-match, .sv-starter-pick').length;
          if (hits > 0) {
            const qsb = document.getElementById('svQuickStartBtn');
            if (qsb && !qsb.textContent.includes('✓流派就绪')) {
              const prevTxt = qsb.textContent;
              qsb.textContent = '⚡ ✓流派就绪 · 启动超载';
              setTimeout(function () { try { if (qsb.textContent.includes('✓流派就绪')) qsb.textContent = prevTxt; } catch (_) {} }, 1800);
            }
            return;
          }
          const rerollBtn = document.querySelector('#btnRerollStart, #btnRefreshStartWeapons') ||
            Array.from(document.querySelectorAll('#startOverlay button')).find((b) => (b.textContent || '').includes('换一批武器'));
          if (rerollBtn) {
            rerollBtn.classList.remove('sv-reroll-cue');
            void rerollBtn.offsetWidth;
            rerollBtn.classList.add('sv-reroll-cue');
            setTimeout(function () { rerollBtn.classList.remove('sv-reroll-cue'); }, 900);
          }
        }, 40);
      } catch (_) {}
    }, { passive: true });
    document.addEventListener('click', function (e) {
      try {
        const btn = e.target && e.target.closest ? e.target.closest('#btnRerollStart, #btnRefreshStartWeapons, #startOverlay button') : null;
        if (!btn || !((btn.id === 'btnRerollStart' || btn.id === 'btnRefreshStartWeapons') || (btn.textContent || '').includes('换一批武器'))) return;
        setTimeout(function () {
          const grid = document.getElementById('startWeaponGrid');
          if (!grid) return;
          const hits = grid.querySelectorAll('.sv-starter-match, .sv-starter-pick').length;
          if (hits > 0 && btn.parentNode) {
            const old = btn.parentNode.querySelector('.sv-reroll-hit-chip');
            if (old) old.remove();
            const chip = document.createElement('span');
            chip.className = 'sv-reroll-hit-chip';
            chip.textContent = hits >= 2 ? '⚡双核齐聚 · 命中热门流派' : '✨命中热门流派';
            btn.insertAdjacentElement('afterend', chip);
            setTimeout(function () { try { chip.remove(); } catch (_) {} }, 1600);
          }
        }, 60);
      } catch (_) {}
    }, { passive: true });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  window.SurvivorModules = window.SurvivorModules || {};
  window.SurvivorModules.onboarding = { ready: true, diffCollapseReady: true, diffCollapseTouchReady: true, n1BadgeReady: true, diffCollapseActiveLabelReady: true, quickStartDiffLabelReady: true, diffTierOverviewReady: true, starterZeroHitRerollCueReady: true, moveHintFadeReady: true, diffCompactSummaryReady: true, quickStartSingleLineGuardReady: true, diffHighRiskBadgeReady: true, presetStarterCornerTagReady: true, diffActiveGlowReady: true, quickStartHighDiffCueReady: true, starterFullMatchCrownReady: true, rerollHitPresetToastReady: true, starterPresetAppliedToastReady: true, starterHighDiffRewardTipReady: true, starterReadyPulseReady: true, quickStartPresetReadyCueReady: true, starterDiffSyncPillReady: true, starterN1SafeCueReady: true, rerollDoubleHitTagReady: true, portraitQuickStartClearanceReady: true, quickStartHighDiffRewardTagReady: true, quickStartRecommendedMatchReady: true, diffDescTwoLineUnclampReady: true, landscapeDiffFullReadReady: true, starterN1SteadyPushTipReady: true, landscapeTutWeaponBarClearReady: true, starterHighDiffCoreTagReady: true, veteranMidDiffStartCueReady: true, starterN1GoldenStartCueReady: true, veteranHighDiffPresetStartCueReady: true, starterMidDiffPresetStartCueReady: true, quickStartBtnOverflowGuardReady: true, veteranVaultReadyStartCueReady: true, onboardingSynergyLaunchTagReady: true, onboardingEarlyMomentumReady: true };
})();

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

  // M359-C2: First-90s Dynamic 3-Step Micro-Goal Pill (Lv.2 -> First Relic -> First Graze, auto-fades, zero HUD overlap)
  const microGoalState = { step: 1, done: false, lv2Celebrated: false };
  function triggerMicroGoalLv2Flash(barEl) {
    try {
      if (barEl) {
        barEl.style.borderColor = 'rgba(250,204,21,0.92)';
        barEl.style.boxShadow = '0 0 16px rgba(250,204,21,0.62)';
        barEl.style.color = '#fef08a';
        setTimeout(function () {
          try {
            barEl.style.borderColor = 'rgba(110,243,197,0.55)';
            barEl.style.boxShadow = 'none';
            barEl.style.color = '#a7f3d0';
          } catch (_) {}
        }, 650);
      }
      ['svFirstChestEvoTip', 'svFirstGrazeTip', 'svFirstEvoRouteTip'].forEach(function (id) {
        const el = document.getElementById(id);
        if (el) el.style.display = 'none';
      });
      let tip = document.getElementById('svLv2GoalCongratsTip');
      if (!tip) {
        tip = document.createElement('div');
        tip.id = 'svLv2GoalCongratsTip';
        tip.style.cssText = 'position:fixed;bottom:max(94px,calc(env(safe-area-inset-bottom,0px) + 90px));left:50%;transform:translateX(-50%);z-index:42;padding:4px 12px;border-radius:999px;background:rgba(24,20,6,0.92);border:1px solid rgba(250,204,21,0.82);color:#fef08a;font:700 11px/1.25 system-ui,-apple-system,sans-serif;pointer-events:none;white-space:nowrap;max-width:calc(100vw - 120px);overflow:hidden;text-overflow:ellipsis;box-shadow:0 4px 14px rgba(250,204,21,0.28);display:none;';
        document.body.appendChild(tip);
      }
      tip.textContent = '✨ 首目标达成！收割经验直冲首把超武';
      tip.style.display = 'block';
      setTimeout(function () { try { tip.style.display = 'none'; } catch (_) {} }, 2500);
      return true;
    } catch (_) { return false; }
  }
  function startMicroGoalTracker() {
    if (document.getElementById('svMicroGoalBar')) return;
    const bar = document.createElement('div');
    bar.id = 'svMicroGoalBar';
    bar.style.cssText = 'position:fixed;bottom:max(62px,calc(env(safe-area-inset-bottom,0px) + 58px));left:50%;transform:translateX(-50%);z-index:41;padding:4px 12px;border-radius:999px;background:rgba(12,18,40,0.88);border:1px solid rgba(110,243,197,0.55);color:#a7f3d0;font:700 11px/1.25 system-ui,-apple-system,sans-serif;pointer-events:none;white-space:nowrap;max-width:calc(100vw - 140px);overflow:hidden;text-overflow:ellipsis;display:none;transition:opacity 0.25s ease;';
    document.body.appendChild(bar);
    const stTag = document.createElement('style');
    stTag.textContent = 'body:has(.overlay.show) #svMicroGoalBar{display:none!important;}';
    document.head.appendChild(stTag);

    setInterval(function () {
      try {
        const st = (typeof state !== 'undefined' && state) ? state : window.state;
        const tutVisible = Boolean(document.getElementById('tutCard') && document.getElementById('tutCard').offsetWidth > 0);
        if (!st || st.mode !== 'play' || st.paused || st.ecoMode || (st.settings && st.settings.lightAutoMove) || document.querySelector('.overlay.show') || tutVisible || microGoalState.done) {
          if (st && st.mode === 'menu') { microGoalState.step = 1; microGoalState.done = false; microGoalState.lv2Celebrated = false; }
          bar.style.display = 'none';
          return;
        }
        const sec = Number(st.time) || 0;
        if (sec > 95) {
          microGoalState.done = true;
          bar.style.display = 'none';
          return;
        }
        const lv = Number(st.player && st.player.lv) || Number(st.lv) || 1;
        const relics = (st.player && Array.isArray(st.player.relics) ? st.player.relics.length : (Array.isArray(st.relics) ? st.relics.length : 0));
        const grazes = (window.__svGraze && typeof window.__svGraze.getStats === 'function') ? (Number(window.__svGraze.getStats().totalGrazes) || 0) : 0;
        if (lv < 2) {
          microGoalState.step = 1;
          bar.textContent = '🎯 微目标 1/3：吸收经验升至 Lv.2';
        } else {
          if (!microGoalState.lv2Celebrated && microGoalState.step === 1) {
            microGoalState.lv2Celebrated = true;
            triggerMicroGoalLv2Flash(bar);
          }
          if (relics < 1 && sec < 45) {
          microGoalState.step = 2;
          bar.textContent = '🎯 微目标 2/3：击杀精英拾取首件遗物';
        } else if (grazes < 1) {
          microGoalState.step = 3;
          bar.textContent = '🎯 微目标 3/3：贴边擦弹 1 次充能超载';
        } else {
          microGoalState.step = 4;
          microGoalState.done = true;
          bar.textContent = '✨ 新手三连达成！全速超载！';
          bar.style.display = 'block';
          setTimeout(function () { bar.style.display = 'none'; }, 1800);
          return;
          }
        }
        const mrPill = document.getElementById('svMidrunEventPill');
        if (mrPill && getComputedStyle(mrPill).display !== 'none') {
          bar.style.display = 'none';
          return;
        }
        let nextBottom = 'max(62px,calc(env(safe-area-inset-bottom,0px) + 58px))';
        let toastCleared = '0';
        const tb = document.getElementById('toastBox');
        if (tb && getComputedStyle(tb).display !== 'none') {
          const tr = tb.getBoundingClientRect();
          if (tr.width > 0 && tr.height > 6 && tr.top > window.innerHeight * 0.55) {
            const centerX = window.innerWidth * 0.5;
            if (tr.left < centerX + 110 && tr.right > centerX - 110) {
              nextBottom = Math.max(96, Math.round(window.innerHeight - tr.top + 8)) + 'px';
              toastCleared = '1';
            }
          }
        }
        bar.style.bottom = nextBottom;
        bar.setAttribute('data-toast-cleared', toastCleared);
        bar.style.display = 'block';
      } catch (_) {}
    }, 350);
  }
  setTimeout(startMicroGoalTracker, 250);

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  // M395-C2: First-Run Lv.3 Weapon Evolution Route Light Tip (auto-dismiss 4s, non-blocking, avoids #tutCard)
  let evoRouteTipShown = false;
  let evoRouteTipTimer = null;
  const evoRouteTip = document.createElement('div');
  evoRouteTip.id = 'svFirstEvoRouteTip';
  evoRouteTip.style.cssText = 'position:fixed;bottom:max(98px,calc(env(safe-area-inset-bottom,0px) + 92px));left:50%;transform:translateX(-50%);z-index:116;display:none;pointer-events:none;padding:5px 12px;border-radius:999px;background:rgba(15,23,42,0.9);border:1px solid rgba(250,204,21,0.68);color:#fef08a;font:700 11px/1.35 system-ui,sans-serif;max-width:min(330px,calc(100vw - 24px));white-space:nowrap;overflow:hidden;text-overflow:ellipsis;box-shadow:0 6px 18px rgba(0,0,0,0.45);';
  document.body.appendChild(evoRouteTip);
  function showFirstEvoRouteTip(weaponLabel) {
    const tut = document.getElementById('tutCard');
    if (tut && tut.offsetWidth > 0 && getComputedStyle(tut).display !== 'none') return false;
    if (document.querySelector('.overlay.show')) return false;
    evoRouteTipShown = true;
    if (typeof firstGrazeTip !== 'undefined' && firstGrazeTip) firstGrazeTip.style.display = 'none';
    const mg1 = document.getElementById('svMicroGoalBar');
    let safeBot1 = 98;
    if (mg1 && getComputedStyle(mg1).display !== 'none') {
      const r1 = mg1.getBoundingClientRect();
      if (r1.height > 4) safeBot1 = Math.max(safeBot1, Math.ceil(window.innerHeight - r1.top) + 8);
    }
    evoRouteTip.style.bottom = safeBot1 + 'px';
    evoRouteTip.textContent = '✨ ' + (weaponLabel || '主武') + ' 已达 Lv.3！升满配合对应被动即可觉醒超武';
    evoRouteTip.style.display = 'block';
    if (evoRouteTipTimer) clearTimeout(evoRouteTipTimer);
    evoRouteTipTimer = setTimeout(function () { evoRouteTip.style.display = 'none'; }, 4000);
    return true;
  }
  setInterval(function () {
    if (evoRouteTipShown) return;
    try {
      const st = (typeof state !== 'undefined' && state) || window.state;
      if (!st || st.mode !== 'play' || (Number(st.time) || 0) > 240) return;
      const ws = st.player && st.player.weapons;
      if (!ws) return;
      for (const k of Object.keys(ws)) {
        const w = ws[k];
        const lv = typeof w === 'number' ? w : (w && Number(w.lv)) || 0;
        if (lv >= 3) {
          showFirstEvoRouteTip((w && w.name) || '主武');
          break;
        }
      }
    } catch (_) {}
  }, 800);

  // M401-C2: First-Run 2-Min No-Graze 3.5s Non-Blocking Light Tip (#svFirstGrazeTip, avoids #tutCard & overlays)
  let firstGrazeTipShown = false;
  let firstGrazeTipTimer = null;
  const firstGrazeTip = document.createElement('div');
  firstGrazeTip.id = 'svFirstGrazeTip';
  firstGrazeTip.style.cssText = 'position:fixed;bottom:max(98px,calc(env(safe-area-inset-bottom,0px) + 92px));left:50%;transform:translateX(-50%);z-index:116;display:none;pointer-events:none;padding:5px 12px;border-radius:999px;background:rgba(15,23,42,0.92);border:1px solid rgba(56,189,248,0.72);color:#bae6fd;font:700 11px/1.35 system-ui,sans-serif;max-width:min(330px,calc(100vw - 24px));white-space:nowrap;overflow:hidden;text-overflow:ellipsis;box-shadow:0 6px 18px rgba(0,0,0,0.45);';
  document.body.appendChild(firstGrazeTip);
  function showFirstGrazeTip() {
    const tut = document.getElementById('tutCard');
    if (tut && tut.offsetWidth > 0 && getComputedStyle(tut).display !== 'none') return false;
    if (document.querySelector('.overlay.show')) return false;
    firstGrazeTipShown = true;
    if (typeof evoRouteTip !== 'undefined' && evoRouteTip) evoRouteTip.style.display = 'none';
    if (typeof chestEvoTip !== 'undefined' && chestEvoTip) chestEvoTip.style.display = 'none';
    const mg2 = document.getElementById('svMicroGoalBar');
    let safeBot2 = 98;
    if (mg2 && getComputedStyle(mg2).display !== 'none') {
      const r2 = mg2.getBoundingClientRect();
      if (r2.height > 4) safeBot2 = Math.max(safeBot2, Math.ceil(window.innerHeight - r2.top) + 8);
    }
    firstGrazeTip.style.bottom = safeBot2 + 'px';
    firstGrazeTip.textContent = '⚡ 贴近敌弹擦边可充能超载，满能触发爆发增伤与攻速！';
    firstGrazeTip.style.display = 'block';
    if (firstGrazeTipTimer) clearTimeout(firstGrazeTipTimer);
    firstGrazeTipTimer = setTimeout(function () { firstGrazeTip.style.display = 'none'; }, 3500);
    return true;
  }
  setInterval(function () {
    if (firstGrazeTipShown) return;
    try {
      const st = (typeof state !== 'undefined' && state) || window.state;
      const sec = Number(st && st.time) || 0;
      if (!st || st.mode !== 'play' || sec < 115 || sec > 150) return;
      const gStats = (window.__svGraze && typeof window.__svGraze.getStats === 'function') ? window.__svGraze.getStats() : null;
      if (gStats && Number(gStats.totalGrazes) === 0) showFirstGrazeTip();
    } catch (_) {}
  }, 1000);

  // M407-C2: First-Run First Elite Chest Pickup 3s Light Tip (#svFirstChestEvoTip, mutually exclusive with bottom tips)
  let firstChestEvoTipShown = false;
  let firstChestEvoTipTimer = null;
  const chestEvoTip = document.createElement('div');
  chestEvoTip.id = 'svFirstChestEvoTip';
  chestEvoTip.style.cssText = 'position:fixed;bottom:max(98px,calc(env(safe-area-inset-bottom,0px) + 92px));left:50%;transform:translateX(-50%);z-index:116;display:none;pointer-events:none;padding:5px 12px;border-radius:999px;background:rgba(15,23,42,0.92);border:1px solid rgba(250,204,21,0.75);color:#fef08a;font:700 11px/1.35 system-ui,sans-serif;max-width:min(330px,calc(100vw - 24px));white-space:nowrap;overflow:hidden;text-overflow:ellipsis;box-shadow:0 6px 18px rgba(0,0,0,0.45);';
  document.body.appendChild(chestEvoTip);
  function showFirstChestEvoTip() {
    const tut = document.getElementById('tutCard');
    if (tut && tut.offsetWidth > 0 && getComputedStyle(tut).display !== 'none') return false;
    if (document.querySelector('.overlay.show')) return false;
    firstChestEvoTipShown = true;
    if (typeof evoRouteTip !== 'undefined' && evoRouteTip) evoRouteTip.style.display = 'none';
    if (typeof firstGrazeTip !== 'undefined' && firstGrazeTip) firstGrazeTip.style.display = 'none';
    const mg3 = document.getElementById('svMicroGoalBar');
    let safeBot3 = 98;
    if (mg3 && getComputedStyle(mg3).display !== 'none') {
      const r3 = mg3.getBoundingClientRect();
      if (r3.height > 4) safeBot3 = Math.max(safeBot3, Math.ceil(window.innerHeight - r3.top) + 8);
    }
    chestEvoTip.style.bottom = safeBot3 + 'px';
    chestEvoTip.textContent = '🎁 已拾取精英宝箱！点左上角 [构筑] 查看超武融合进度';
    chestEvoTip.style.display = 'block';
    if (firstChestEvoTipTimer) clearTimeout(firstChestEvoTipTimer);
    firstChestEvoTipTimer = setTimeout(function () { chestEvoTip.style.display = 'none'; }, 3000);
    return true;
  }
  setInterval(function () {
    if (firstChestEvoTipShown) return;
    try {
      const st = (typeof state !== 'undefined' && state) || window.state;
      if (!st || st.mode !== 'play') return;
      const chests = Number(st.chestsOpened || (st.stats && st.stats.chestsOpened) || 0);
      if (chests >= 1) showFirstChestEvoTip();
    } catch (_) {}
  }, 1000);

  // M422-C2: First-run magnet pickup 2.2s momentum hook tip reusing bottom mutex slot
  let firstMagnetHookShown = false;
  let firstMagnetHookTimer = null;
  const magnetHookTip = document.createElement('div');
  magnetHookTip.id = 'svFirstMagnetHookTip';
  magnetHookTip.style.cssText = 'position:fixed;bottom:max(98px,calc(env(safe-area-inset-bottom,0px) + 92px));left:50%;transform:translateX(-50%);z-index:116;display:none;pointer-events:none;padding:5px 12px;border-radius:999px;background:rgba(15,23,42,0.92);border:1px solid rgba(56,189,248,0.78);color:#bae6fd;font:700 11px/1.35 system-ui,sans-serif;max-width:min(330px,calc(100vw - 24px));white-space:nowrap;overflow:hidden;text-overflow:ellipsis;box-shadow:0 6px 18px rgba(0,0,0,0.45);';
  document.body.appendChild(magnetHookTip);
  function showFirstMagnetHookTip() {
    const tut = document.getElementById('tutCard');
    if (tut && tut.offsetWidth > 0 && getComputedStyle(tut).display !== 'none') return false;
    if (document.querySelector('.overlay.show')) return false;
    firstMagnetHookShown = true;
    if (typeof evoRouteTip !== 'undefined' && evoRouteTip) evoRouteTip.style.display = 'none';
    if (typeof firstGrazeTip !== 'undefined' && firstGrazeTip) firstGrazeTip.style.display = 'none';
    if (typeof chestEvoTip !== 'undefined' && chestEvoTip) chestEvoTip.style.display = 'none';
    const mg4 = document.getElementById('svMicroGoalBar');
    let safeBot4 = 98;
    if (mg4 && getComputedStyle(mg4).display !== 'none') {
      const r4 = mg4.getBoundingClientRect();
      if (r4.height > 4) safeBot4 = Math.max(safeBot4, Math.ceil(window.innerHeight - r4.top) + 8);
    }
    magnetHookTip.style.bottom = safeBot4 + 'px';
    magnetHookTip.textContent = '🧲 磁铁触发！全场经验瞬间聚拢，连升冲刺超武融合！';
    magnetHookTip.style.display = 'block';
    if (firstMagnetHookTimer) clearTimeout(firstMagnetHookTimer);
    firstMagnetHookTimer = setTimeout(function () { magnetHookTip.style.display = 'none'; }, 2200);
    return true;
  }
  setInterval(function () {
    if (firstMagnetHookShown) return;
    try {
      const st = (typeof state !== 'undefined' && state) || window.state;
      if (!st || st.mode !== 'play') return;
      const magHit = Number(st.magnetTime || 0) > 0 || Number((st.stats && st.stats.magnetsCollected) || st.magnetsCollected || 0) >= 1;
      if (magHit) showFirstMagnetHookTip();
    } catch (_) {}
  }, 800);

  // M428-C1: First elite kill 2.2s loot & fusion cue reusing bottom mutex slot
  let firstEliteKillTipShown = false;
  let firstEliteKillTipTimer = null;
  const eliteKillTip = document.createElement('div');
  eliteKillTip.id = 'svFirstEliteKillHookTip';
  eliteKillTip.style.cssText = 'position:fixed;bottom:max(98px,calc(env(safe-area-inset-bottom,0px) + 92px));left:50%;transform:translateX(-50%);z-index:116;display:none;pointer-events:none;padding:5px 12px;border-radius:999px;background:rgba(15,23,42,0.92);border:1px solid rgba(251,191,36,0.82);color:#fef08a;font:700 11px/1.35 system-ui,sans-serif;max-width:min(330px,calc(100vw - 24px));white-space:nowrap;overflow:hidden;text-overflow:ellipsis;box-shadow:0 6px 18px rgba(0,0,0,0.45);';
  document.body.appendChild(eliteKillTip);
  function showFirstEliteKillHookTip() {
    const tut = document.getElementById('tutCard');
    if (tut && tut.offsetWidth > 0 && getComputedStyle(tut).display !== 'none') return false;
    if (document.querySelector('.overlay.show')) return false;
    firstEliteKillTipShown = true;
    if (typeof evoRouteTip !== 'undefined' && evoRouteTip) evoRouteTip.style.display = 'none';
    if (typeof firstGrazeTip !== 'undefined' && firstGrazeTip) firstGrazeTip.style.display = 'none';
    if (typeof chestEvoTip !== 'undefined' && chestEvoTip) chestEvoTip.style.display = 'none';
    if (typeof magnetHookTip !== 'undefined' && magnetHookTip) magnetHookTip.style.display = 'none';
    const mg5 = document.getElementById('svMicroGoalBar');
    let safeBot5 = 98;
    if (mg5 && getComputedStyle(mg5).display !== 'none') {
      const r5 = mg5.getBoundingClientRect();
      if (r5.height > 4) safeBot5 = Math.max(safeBot5, Math.ceil(window.innerHeight - r5.top) + 8);
    }
    eliteKillTip.style.bottom = safeBot5 + 'px';
    eliteKillTip.textContent = '⚔️ 首杀精英达成！快拾取掉落宝箱加速超武融合！';
    eliteKillTip.style.display = 'block';
    if (firstEliteKillTipTimer) clearTimeout(firstEliteKillTipTimer);
    firstEliteKillTipTimer = setTimeout(function () { eliteKillTip.style.display = 'none'; }, 2200);
    return true;
  }
  setInterval(function () {
    try {
      const st = (typeof state !== 'undefined' && state) || window.state;
      if (!st || st.mode !== 'play') return;
      if (Number(st.kills || 0) < 5) { firstEliteKillTipShown = false; return; }
      if (firstEliteKillTipShown) return;
      const ek = Number(st.eliteKills || (st.stats && st.stats.eliteKills) || 0);
      if (ek >= 1) showFirstEliteKillHookTip();
    } catch (_) {}
  }, 900);

  // M434-C2: First weapon fusion 2.5s celebration tip reusing bottom mutex slot
  let firstFusionCelebrateShown = false;
  let firstFusionCelebrateTimer = null;
  const fusionCelebrateTip = document.createElement('div');
  fusionCelebrateTip.id = 'svFirstFusionCelebrateTip';
  fusionCelebrateTip.style.cssText = 'position:fixed;bottom:max(98px,calc(env(safe-area-inset-bottom,0px) + 92px));left:50%;transform:translateX(-50%);z-index:116;display:none;pointer-events:none;padding:5px 12px;border-radius:999px;background:rgba(15,23,42,0.92);border:1px solid rgba(192,132,252,0.85);color:#f3e8ff;font:700 11px/1.35 system-ui,sans-serif;max-width:min(330px,calc(100vw - 24px));white-space:nowrap;overflow:hidden;text-overflow:ellipsis;box-shadow:0 6px 18px rgba(0,0,0,0.45);';
  document.body.appendChild(fusionCelebrateTip);
  function showFirstFusionCelebrateTip() {
    const tut = document.getElementById('tutCard');
    if (tut && tut.offsetWidth > 0 && getComputedStyle(tut).display !== 'none') return false;
    if (document.querySelector('.overlay.show')) return false;
    firstFusionCelebrateShown = true;
    if (typeof evoRouteTip !== 'undefined' && evoRouteTip) evoRouteTip.style.display = 'none';
    if (typeof firstGrazeTip !== 'undefined' && firstGrazeTip) firstGrazeTip.style.display = 'none';
    if (typeof chestEvoTip !== 'undefined' && chestEvoTip) chestEvoTip.style.display = 'none';
    if (typeof magnetHookTip !== 'undefined' && magnetHookTip) magnetHookTip.style.display = 'none';
    if (typeof eliteKillTip !== 'undefined' && eliteKillTip) eliteKillTip.style.display = 'none';
    const mg6 = document.getElementById('svMicroGoalBar');
    let safeBot6 = 98;
    if (mg6 && getComputedStyle(mg6).display !== 'none') {
      const r6 = mg6.getBoundingClientRect();
      if (r6.height > 4) safeBot6 = Math.max(safeBot6, Math.ceil(window.innerHeight - r6.top) + 8);
    }
    fusionCelebrateTip.style.bottom = safeBot6 + 'px';
    fusionCelebrateTip.textContent = '⚡ 首把超武融合达成！火力质变，继续冲刺首领战！';
    fusionCelebrateTip.style.display = 'block';
    if (firstFusionCelebrateTimer) clearTimeout(firstFusionCelebrateTimer);
    firstFusionCelebrateTimer = setTimeout(function () { fusionCelebrateTip.style.display = 'none'; }, 2500);
    return true;
  }
  setInterval(function () {
    try {
      const st = (typeof state !== 'undefined' && state) || window.state;
      if (!st || st.mode !== 'play') return;
      if (Number(st.time || 0) < 30) { firstFusionCelebrateShown = false; return; }
      if (firstFusionCelebrateShown) return;
      const combos = Array.isArray(st.activeCombos) ? st.activeCombos.length : 0;
      if (combos >= 1) showFirstFusionCelebrateTip();
    } catch (_) {}
  }, 1000);

  // M440-C1: First Lv.5 milestone 2.2s build pacing tip reusing bottom mutex slot
  let firstLv5GuideShown = false;
  let firstLv5GuideTimer = null;
  const lv5GuideTip = document.createElement('div');
  lv5GuideTip.id = 'svFirstLv5GuideTip';
  lv5GuideTip.style.cssText = 'position:fixed;bottom:max(98px,calc(env(safe-area-inset-bottom,0px) + 92px));left:50%;transform:translateX(-50%);z-index:116;display:none;pointer-events:none;padding:5px 12px;border-radius:999px;background:rgba(15,23,42,0.92);border:1px solid rgba(56,189,248,0.82);color:#e0f2fe;font:700 11px/1.35 system-ui,sans-serif;max-width:min(330px,calc(100vw - 24px));white-space:nowrap;overflow:hidden;text-overflow:ellipsis;box-shadow:0 6px 18px rgba(0,0,0,0.45);';
  document.body.appendChild(lv5GuideTip);
  function showFirstLv5GuideTip() {
    const tut = document.getElementById('tutCard');
    if (tut && tut.offsetWidth > 0 && getComputedStyle(tut).display !== 'none') return false;
    if (document.querySelector('.overlay.show')) return false;
    firstLv5GuideShown = true;
    if (typeof evoRouteTip !== 'undefined' && evoRouteTip) evoRouteTip.style.display = 'none';
    if (typeof firstGrazeTip !== 'undefined' && firstGrazeTip) firstGrazeTip.style.display = 'none';
    if (typeof chestEvoTip !== 'undefined' && chestEvoTip) chestEvoTip.style.display = 'none';
    if (typeof magnetHookTip !== 'undefined' && magnetHookTip) magnetHookTip.style.display = 'none';
    if (typeof eliteKillTip !== 'undefined' && eliteKillTip) eliteKillTip.style.display = 'none';
    if (typeof fusionCelebrateTip !== 'undefined' && fusionCelebrateTip) fusionCelebrateTip.style.display = 'none';
    const mg7 = document.getElementById('svMicroGoalBar');
    let safeBot7 = 98;
    if (mg7 && getComputedStyle(mg7).display !== 'none') {
      const r7 = mg7.getBoundingClientRect();
      if (r7.height > 4) safeBot7 = Math.max(safeBot7, Math.ceil(window.innerHeight - r7.top) + 8);
    }
    lv5GuideTip.style.bottom = safeBot7 + 'px';
    lv5GuideTip.textContent = '🎯 Lv.5 节奏节点：优先集齐融合配对，火力将迎首次质变！';
    lv5GuideTip.style.display = 'block';
    if (firstLv5GuideTimer) clearTimeout(firstLv5GuideTimer);
    firstLv5GuideTimer = setTimeout(function () { lv5GuideTip.style.display = 'none'; }, 2200);
    return true;
  }
  setInterval(function () {
    try {
      const st = (typeof state !== 'undefined' && state) || window.state;
      if (!st || st.mode !== 'play' || !st.player) return;
      const lv = Number(st.player.lv || 1);
      if (lv <= 1) { firstLv5GuideShown = false; return; }
      if (!firstLv5GuideShown && lv >= 5) showFirstLv5GuideTip();
    } catch (_) {}
  }, 1000);

  // M446-C1: First gear drop 2.2s equip & vault protection tip reusing bottom mutex slot
  let firstGearDropShown = false;
  let firstGearDropTimer = null;
  const gearDropTip = document.createElement('div');
  gearDropTip.id = 'svFirstGearDropTip';
  gearDropTip.style.cssText = 'position:fixed;bottom:max(98px,calc(env(safe-area-inset-bottom,0px) + 92px));left:50%;transform:translateX(-50%);z-index:116;display:none;pointer-events:none;padding:5px 12px;border-radius:999px;background:rgba(15,23,42,0.92);border:1px solid rgba(52,211,153,0.82);color:#d1fae5;font:700 11px/1.35 system-ui,sans-serif;max-width:min(330px,calc(100vw - 24px));white-space:nowrap;overflow:hidden;text-overflow:ellipsis;box-shadow:0 6px 18px rgba(0,0,0,0.45);';
  document.body.appendChild(gearDropTip);
  function showFirstGearDropTip() {
    const tut = document.getElementById('tutCard');
    if (tut && tut.offsetWidth > 0 && getComputedStyle(tut).display !== 'none') return false;
    if (document.querySelector('.overlay.show')) return false;
    firstGearDropShown = true;
    if (typeof evoRouteTip !== 'undefined' && evoRouteTip) evoRouteTip.style.display = 'none';
    if (typeof firstGrazeTip !== 'undefined' && firstGrazeTip) firstGrazeTip.style.display = 'none';
    if (typeof chestEvoTip !== 'undefined' && chestEvoTip) chestEvoTip.style.display = 'none';
    if (typeof magnetHookTip !== 'undefined' && magnetHookTip) magnetHookTip.style.display = 'none';
    if (typeof eliteKillTip !== 'undefined' && eliteKillTip) eliteKillTip.style.display = 'none';
    if (typeof fusionCelebrateTip !== 'undefined' && fusionCelebrateTip) fusionCelebrateTip.style.display = 'none';
    if (typeof lv5GuideTip !== 'undefined' && lv5GuideTip) lv5GuideTip.style.display = 'none';
    const mg8 = document.getElementById('svMicroGoalBar');
    let safeBot8 = 98;
    if (mg8 && getComputedStyle(mg8).display !== 'none') {
      const r8 = mg8.getBoundingClientRect();
      if (r8.height > 4) safeBot8 = Math.max(safeBot8, Math.ceil(window.innerHeight - r8.top) + 8);
    }
    gearDropTip.style.bottom = safeBot8 + 'px';
    gearDropTip.textContent = '🛡 首件装备入袋！暗金仓库全程只读保护，放心刷宝！';
    gearDropTip.style.display = 'block';
    if (firstGearDropTimer) clearTimeout(firstGearDropTimer);
    firstGearDropTimer = setTimeout(function () { gearDropTip.style.display = 'none'; }, 2200);
    return true;
  }
  setInterval(function () {
    try {
      const st = (typeof state !== 'undefined' && state) || window.state;
      if (!st || st.mode !== 'play') return;
      if (Number(st.time || 0) < 10) { firstGearDropShown = false; return; }
      if (firstGearDropShown) return;
      const dropped = (Array.isArray(st.lootedGears) ? st.lootedGears.length : 0) || (Array.isArray(st.runGears) ? st.runGears.length : 0) || Number(st.gearDropsPicked || 0);
      if (dropped >= 1) showFirstGearDropTip();
    } catch (_) {}
  }, 1000);

  // M456-C1: Early-run (<= 90s) first fusion-pair assembled 2.6s upgrade route tip (bottom mutex slot)
  let firstFusionPairShown = false;
  let firstFusionPairTimer = null;
  const fusionPairTip = document.createElement('div');
  fusionPairTip.id = 'svFirstFusionPairTip';
  fusionPairTip.style.cssText = 'position:fixed;bottom:max(98px,calc(env(safe-area-inset-bottom,0px) + 92px));left:50%;transform:translateX(-50%);z-index:116;display:none;pointer-events:none;padding:5px 12px;border-radius:999px;background:rgba(15,23,42,0.92);border:1px solid rgba(250,204,21,0.85);color:#fef9c3;font:700 11px/1.35 system-ui,sans-serif;max-width:min(330px,calc(100vw - 24px));white-space:nowrap;overflow:hidden;text-overflow:ellipsis;box-shadow:0 6px 18px rgba(0,0,0,0.45);';
  document.body.appendChild(fusionPairTip);
  function showFirstFusionPairTip(pairName) {
    const tut = document.getElementById('tutCard');
    if (tut && tut.offsetWidth > 0 && getComputedStyle(tut).display !== 'none') return false;
    if (document.querySelector('.overlay.show')) return false;
    firstFusionPairShown = true;
    if (typeof evoRouteTip !== 'undefined' && evoRouteTip) evoRouteTip.style.display = 'none';
    if (typeof firstGrazeTip !== 'undefined' && firstGrazeTip) firstGrazeTip.style.display = 'none';
    if (typeof chestEvoTip !== 'undefined' && chestEvoTip) chestEvoTip.style.display = 'none';
    if (typeof magnetHookTip !== 'undefined' && magnetHookTip) magnetHookTip.style.display = 'none';
    if (typeof eliteKillTip !== 'undefined' && eliteKillTip) eliteKillTip.style.display = 'none';
    if (typeof fusionCelebrateTip !== 'undefined' && fusionCelebrateTip) fusionCelebrateTip.style.display = 'none';
    if (typeof lv5GuideTip !== 'undefined' && lv5GuideTip) lv5GuideTip.style.display = 'none';
    if (typeof gearDropTip !== 'undefined' && gearDropTip) gearDropTip.style.display = 'none';
    const mg9 = document.getElementById('svMicroGoalBar');
    let safeBot9 = 98;
    if (mg9 && getComputedStyle(mg9).display !== 'none') {
      const r9 = mg9.getBoundingClientRect();
      if (r9.height > 4) safeBot9 = Math.max(safeBot9, Math.ceil(window.innerHeight - r9.top) + 8);
    }
    fusionPairTip.style.bottom = safeBot9 + 'px';
    fusionPairTip.textContent = '✨ 已集齐融合配对' + (pairName ? ('【' + pairName + '】') : '') + '！优先升满即可进化超武';
    fusionPairTip.style.display = 'block';
    if (firstFusionPairTimer) clearTimeout(firstFusionPairTimer);
    firstFusionPairTimer = setTimeout(function () { fusionPairTip.style.display = 'none'; }, 2600);
    return true;
  }
  setInterval(function () {
    try {
      const st = (typeof state !== 'undefined' && state) || window.state;
      if (!st || st.mode !== 'play' || !st.player) return;
      const t = Number(st.time || 0);
      if (t < 8) { firstFusionPairShown = false; return; }
      if (firstFusionPairShown || t > 90) return;
      if (Array.isArray(st.activeCombos) && st.activeCombos.length > 0) return;
      const wObj = st.player.weapons || {};
      const owned = new Set(Array.isArray(wObj) ? wObj.map(x => x && x.id).filter(Boolean) : Object.keys(wObj));
      if (owned.size < 2) return;
      const combosList = (typeof GAME_DATA !== 'undefined' && Array.isArray(GAME_DATA.COMBOS)) ? GAME_DATA.COMBOS : [];
      for (let i = 0; i < combosList.length; i++) {
        const cb = combosList[i];
        const reqs = Array.isArray(cb && cb.req) ? cb.req : (Array.isArray(cb && cb.weapons) ? cb.weapons : [cb && cb.w1, cb && cb.w2].filter(Boolean));
        if (reqs.length >= 2 && reqs.every((r) => owned.has(r))) {
          showFirstFusionPairTip(cb.name || '');
          break;
        }
      }
    } catch (_) {}
  }, 1200);

  // M465-C1: Early-run (<= 120s) first elite encounter 2.4s dodge & loot tip reusing bottom mutex slot
  let firstEliteEncShown = false;
  let firstEliteEncTimer = null;
  const eliteEncTip = document.createElement('div');
  eliteEncTip.id = 'svFirstEliteEncounterTip';
  eliteEncTip.style.cssText = 'position:fixed;bottom:max(98px,calc(env(safe-area-inset-bottom,0px) + 92px));left:50%;transform:translateX(-50%);z-index:116;display:none;pointer-events:none;padding:5px 12px;border-radius:999px;background:rgba(15,23,42,0.92);border:1px solid rgba(251,146,60,0.85);color:#ffedd5;font:700 11px/1.35 system-ui,sans-serif;max-width:min(330px,calc(100vw - 24px));white-space:nowrap;overflow:hidden;text-overflow:ellipsis;box-shadow:0 6px 18px rgba(0,0,0,0.45);';
  document.body.appendChild(eliteEncTip);
  function showFirstEliteEncounterTip() {
    const tut = document.getElementById('tutCard');
    if (tut && tut.offsetWidth > 0 && getComputedStyle(tut).display !== 'none') return false;
    if (document.querySelector('.overlay.show')) return false;
    firstEliteEncShown = true;
    if (typeof evoRouteTip !== 'undefined' && evoRouteTip) evoRouteTip.style.display = 'none';
    if (typeof firstGrazeTip !== 'undefined' && firstGrazeTip) firstGrazeTip.style.display = 'none';
    if (typeof chestEvoTip !== 'undefined' && chestEvoTip) chestEvoTip.style.display = 'none';
    if (typeof magnetHookTip !== 'undefined' && magnetHookTip) magnetHookTip.style.display = 'none';
    if (typeof eliteKillTip !== 'undefined' && eliteKillTip) eliteKillTip.style.display = 'none';
    if (typeof fusionCelebrateTip !== 'undefined' && fusionCelebrateTip) fusionCelebrateTip.style.display = 'none';
    if (typeof lv5GuideTip !== 'undefined' && lv5GuideTip) lv5GuideTip.style.display = 'none';
    if (typeof gearDropTip !== 'undefined' && gearDropTip) gearDropTip.style.display = 'none';
    if (typeof fusionPairTip !== 'undefined' && fusionPairTip) fusionPairTip.style.display = 'none';
    const mg10 = document.getElementById('svMicroGoalBar');
    let safeBot10 = 98;
    if (mg10 && getComputedStyle(mg10).display !== 'none') {
      const r10 = mg10.getBoundingClientRect();
      if (r10.height > 4) safeBot10 = Math.max(safeBot10, Math.ceil(window.innerHeight - r10.top) + 8);
    }
    eliteEncTip.style.bottom = safeBot10 + 'px';
    eliteEncTip.textContent = '⚠ 精英怪现身！保持拉扯走位，击破必掉高阶宝箱与暗金装备';
    eliteEncTip.style.display = 'block';
    if (firstEliteEncTimer) clearTimeout(firstEliteEncTimer);
    firstEliteEncTimer = setTimeout(function () { eliteEncTip.style.display = 'none'; }, 2400);
    return true;
  }
  setInterval(function () {
    try {
      const st = (typeof state !== 'undefined' && state) || window.state;
      if (!st || st.mode !== 'play') return;
      const t = Number(st.time || 0);
      if (t < 8) { firstEliteEncShown = false; return; }
      if (firstEliteEncShown || t > 120 || st.activeBoss) return;
      if (Array.isArray(st.enemies) && st.enemies.some((e) => e && e.isElite && !e.isBoss && !e.dead && e.hp > 0)) {
        showFirstEliteEncounterTip();
      }
    } catch (_) {}
  }, 1200);

  // M468-C1: Early-run (<= 150s) first auto-idle activation 2.2s seamless takeover tip (mutex slot)
  let firstAutoIdleTipShown = false;
  let firstAutoIdleTipTimer = null;
  const autoIdleTip = document.createElement('div');
  autoIdleTip.id = 'svFirstAutoIdleTip';
  autoIdleTip.style.cssText = 'position:fixed;bottom:max(98px,calc(env(safe-area-inset-bottom,0px) + 92px));left:50%;transform:translateX(-50%);z-index:116;display:none;pointer-events:none;padding:5px 12px;border-radius:999px;background:rgba(15,23,42,0.92);border:1px solid rgba(56,189,248,0.85);color:#e0f2fe;font:700 11px/1.35 system-ui,sans-serif;max-width:min(340px,calc(100vw - 24px));white-space:nowrap;overflow:hidden;text-overflow:ellipsis;box-shadow:0 6px 18px rgba(0,0,0,0.45);';
  document.body.appendChild(autoIdleTip);
  function showFirstAutoIdleTip() {
    const tut = document.getElementById('tutCard');
    if (tut && tut.offsetWidth > 0 && getComputedStyle(tut).display !== 'none') return false;
    if (document.querySelector('.overlay.show')) return false;
    firstAutoIdleTipShown = true;
    ['evoRouteTip', 'firstGrazeTip', 'chestEvoTip', 'magnetHookTip', 'eliteKillTip', 'fusionCelebrateTip', 'lv5GuideTip', 'gearDropTip', 'fusionPairTip', 'eliteEncTip'].forEach(function (nm) {
      try { const el = document.getElementById('sv' + nm[0].toUpperCase() + nm.slice(1)); if (el) el.style.display = 'none'; } catch (_) {}
    });
    if (typeof eliteEncTip !== 'undefined' && eliteEncTip) eliteEncTip.style.display = 'none';
    if (typeof fusionPairTip !== 'undefined' && fusionPairTip) fusionPairTip.style.display = 'none';
    if (typeof evoRouteTip !== 'undefined' && evoRouteTip) evoRouteTip.style.display = 'none';
    const mg11 = document.getElementById('svMicroGoalBar');
    let safeBot11 = 98;
    if (mg11 && getComputedStyle(mg11).display !== 'none') {
      const r11 = mg11.getBoundingClientRect();
      if (r11.height > 4) safeBot11 = Math.max(safeBot11, Math.ceil(window.innerHeight - r11.top) + 8);
    }
    autoIdleTip.style.bottom = safeBot11 + 'px';
    autoIdleTip.textContent = '🤖 自动挂机已开启：随时滑动屏幕或按方向键即可无缝接管走位';
    autoIdleTip.style.display = 'block';
    if (firstAutoIdleTipTimer) clearTimeout(firstAutoIdleTipTimer);
    firstAutoIdleTipTimer = setTimeout(function () { autoIdleTip.style.display = 'none'; }, 2200);
    return true;
  }
  setInterval(function () {
    try {
      const st = (typeof state !== 'undefined' && state) || window.state;
      if (!st || st.mode !== 'play') return;
      const t = Number(st.time || 0);
      if (t < 4) { firstAutoIdleTipShown = false; return; }
      if (firstAutoIdleTipShown || t > 150) return;
      const idleOn = Boolean((st.settings && st.settings.lightAutoMove) || st.ecoMode || st.autoPlay || st.autoIdle || (st.settings && st.settings.autoPlay));
      if (idleOn) showFirstAutoIdleTip();
    } catch (_) {}
  }, 1200);

  // M471-C1: Early-run (<= 180s) first full-HP shield / life-slot pickup 2.2s retention strategy tip (mutex slot)
  let firstFullHpPickupShown = false;
  let firstFullHpPickupTimer = null;
  let prevLifeSlotsSum = 0;
  let prevFullHpShield = 0;
  const fullHpPickupTip = document.createElement('div');
  fullHpPickupTip.id = 'svFirstFullHpPickupTip';
  fullHpPickupTip.style.cssText = 'position:fixed;bottom:max(98px,calc(env(safe-area-inset-bottom,0px) + 92px));left:50%;transform:translateX(-50%);z-index:116;display:none;pointer-events:none;padding:5px 12px;border-radius:999px;background:rgba(15,23,42,0.92);border:1px solid rgba(52,211,153,0.85);color:#d1fae5;font:700 11px/1.35 system-ui,sans-serif;max-width:min(350px,calc(100vw - 24px));white-space:nowrap;overflow:hidden;text-overflow:ellipsis;box-shadow:0 6px 18px rgba(0,0,0,0.45);';
  document.body.appendChild(fullHpPickupTip);
  function showFirstFullHpPickupTip() {
    const tut = document.getElementById('tutCard');
    if (tut && tut.offsetWidth > 0 && getComputedStyle(tut).display !== 'none') return false;
    if (document.querySelector('.overlay.show')) return false;
    firstFullHpPickupShown = true;
    if (typeof autoIdleTip !== 'undefined' && autoIdleTip) autoIdleTip.style.display = 'none';
    if (typeof eliteEncTip !== 'undefined' && eliteEncTip) eliteEncTip.style.display = 'none';
    if (typeof fusionPairTip !== 'undefined' && fusionPairTip) fusionPairTip.style.display = 'none';
    if (typeof evoRouteTip !== 'undefined' && evoRouteTip) evoRouteTip.style.display = 'none';
    const mg12 = document.getElementById('svMicroGoalBar');
    let safeBot12 = 98;
    if (mg12 && getComputedStyle(mg12).display !== 'none') {
      const r12 = mg12.getBoundingClientRect();
      if (r12.height > 4) safeBot12 = Math.max(safeBot12, Math.ceil(window.innerHeight - r12.top) + 8);
    }
    fullHpPickupTip.style.bottom = safeBot12 + 'px';
    fullHpPickupTip.textContent = '🛡 保命与护盾留存：保命核心可存槽防暴毙，满血叠盾可稳接首领爆发';
    fullHpPickupTip.style.display = 'block';
    if (firstFullHpPickupTimer) clearTimeout(firstFullHpPickupTimer);
    firstFullHpPickupTimer = setTimeout(function () { fullHpPickupTip.style.display = 'none'; }, 2200);
    return true;
  }
  setInterval(function () {
    try {
      const st = (typeof state !== 'undefined' && state) || window.state;
      if (!st || st.mode !== 'play' || !st.player) return;
      const t = Number(st.time || 0);
      const p = st.player;
      const ls = p.lifeSlots || {};
      const curLs = (Number(ls.revive) || 0) + (Number(ls.invuln) || 0);
      const curShd = Number(p.shield || 0);
      const maxHp = Number((p.stats && p.stats.maxHp) || p.maxHp || 100);
      if (t < 4) { firstFullHpPickupShown = false; prevLifeSlotsSum = curLs; prevFullHpShield = curShd; return; }
      if (!firstFullHpPickupShown && t <= 180) {
        if (curLs > prevLifeSlotsSum || (p.hp >= maxHp * 0.98 && curShd > prevFullHpShield + 20)) {
          showFirstFullHpPickupTip();
        }
      }
      prevLifeSlotsSum = curLs;
      prevFullHpShield = curShd;
    } catch (_) {}
  }, 1200);

  // M474-C1: Early-run (<= 180s) first Graze Overdrive activation 2.2s burst tip (mutex slot)
  let firstGrazeOdTipShown = false;
  let firstGrazeOdTipTimer = null;
  const grazeOdTip = document.createElement('div');
  grazeOdTip.id = 'svFirstGrazeOdTip';
  grazeOdTip.style.cssText = 'position:fixed;bottom:max(98px,calc(env(safe-area-inset-bottom,0px) + 92px));left:50%;transform:translateX(-50%);z-index:116;display:none;pointer-events:none;padding:5px 12px;border-radius:999px;background:rgba(15,23,42,0.92);border:1px solid rgba(34,211,238,0.88);color:#cffafe;font:700 11px/1.35 system-ui,sans-serif;max-width:min(345px,calc(100vw - 24px));white-space:nowrap;overflow:hidden;text-overflow:ellipsis;box-shadow:0 6px 18px rgba(0,0,0,0.45);';
  document.body.appendChild(grazeOdTip);
  function showFirstGrazeOdTip() {
    const tut = document.getElementById('tutCard');
    if (tut && tut.offsetWidth > 0 && getComputedStyle(tut).display !== 'none') return false;
    if (document.querySelector('.overlay.show')) return false;
    firstGrazeOdTipShown = true;
    if (typeof fullHpPickupTip !== 'undefined' && fullHpPickupTip) fullHpPickupTip.style.display = 'none';
    if (typeof autoIdleTip !== 'undefined' && autoIdleTip) autoIdleTip.style.display = 'none';
    if (typeof eliteEncTip !== 'undefined' && eliteEncTip) eliteEncTip.style.display = 'none';
    if (typeof evoRouteTip !== 'undefined' && evoRouteTip) evoRouteTip.style.display = 'none';
    const mg13 = document.getElementById('svMicroGoalBar');
    let safeBot13 = 98;
    if (mg13 && getComputedStyle(mg13).display !== 'none') {
      const r13 = mg13.getBoundingClientRect();
      if (r13.height > 4) safeBot13 = Math.max(safeBot13, Math.ceil(window.innerHeight - r13.top) + 8);
    }
    grazeOdTip.style.bottom = safeBot13 + 'px';
    grazeOdTip.textContent = '⚡ 擦弹过载触发！攻速移速全面爆发，贴边擦弹收益翻倍';
    grazeOdTip.style.display = 'block';
    if (firstGrazeOdTipTimer) clearTimeout(firstGrazeOdTipTimer);
    firstGrazeOdTipTimer = setTimeout(function () { grazeOdTip.style.display = 'none'; }, 2200);
    return true;
  }
  setInterval(function () {
    try {
      const st = (typeof state !== 'undefined' && state) || window.state;
      if (!st || st.mode !== 'play') return;
      const t = Number(st.time || 0);
      if (t < 4) { firstGrazeOdTipShown = false; return; }
      if (firstGrazeOdTipShown || t > 180) return;
      const gs = (window.__svGraze && typeof window.__svGraze.getStats === 'function') ? window.__svGraze.getStats() : null;
      if (gs && (Number(gs.totalActivations) >= 1 || Number(gs.overdriveLeft) > 0)) {
        showFirstGrazeOdTip();
      }
    } catch (_) {}
  }, 1200);

  // M477-C1: Early-run (<= 180s) first full-slot (6/6 weapons) 2.2s fusion-focus tip (mutex slot)
  let firstFullSlotTipShown = false;
  let firstFullSlotTipTimer = null;
  const fullSlotTip = document.createElement('div');
  fullSlotTip.id = 'svFirstFullSlotTip';
  fullSlotTip.style.cssText = 'position:fixed;bottom:max(98px,calc(env(safe-area-inset-bottom,0px) + 92px));left:50%;transform:translateX(-50%);z-index:116;display:none;pointer-events:none;padding:5px 12px;border-radius:999px;background:rgba(15,23,42,0.92);border:1px solid rgba(250,204,21,0.88);color:#fef9c3;font:700 11px/1.35 system-ui,sans-serif;max-width:min(345px,calc(100vw - 24px));white-space:nowrap;overflow:hidden;text-overflow:ellipsis;box-shadow:0 6px 18px rgba(0,0,0,0.45);';
  document.body.appendChild(fullSlotTip);
  function showFirstFullSlotTip() {
    const tut = document.getElementById('tutCard');
    if (tut && tut.offsetWidth > 0 && getComputedStyle(tut).display !== 'none') return false;
    if (document.querySelector('.overlay.show')) return false;
    firstFullSlotTipShown = true;
    if (typeof grazeOdTip !== 'undefined' && grazeOdTip) grazeOdTip.style.display = 'none';
    if (typeof fullHpPickupTip !== 'undefined' && fullHpPickupTip) fullHpPickupTip.style.display = 'none';
    if (typeof autoIdleTip !== 'undefined' && autoIdleTip) autoIdleTip.style.display = 'none';
    if (typeof eliteEncTip !== 'undefined' && eliteEncTip) eliteEncTip.style.display = 'none';
    const mg14 = document.getElementById('svMicroGoalBar');
    let safeBot14 = 98;
    if (mg14 && getComputedStyle(mg14).display !== 'none') {
      const r14 = mg14.getBoundingClientRect();
      if (r14.height > 4) safeBot14 = Math.max(safeBot14, Math.ceil(window.innerHeight - r14.top) + 8);
    }
    fullSlotTip.style.bottom = safeBot14 + 'px';
    fullSlotTip.textContent = '🔥 武器槽位已满(6/6)！优先拉满核心武器等级，冲击融合超武';
    fullSlotTip.style.display = 'block';
    if (firstFullSlotTipTimer) clearTimeout(firstFullSlotTipTimer);
    firstFullSlotTipTimer = setTimeout(function () { fullSlotTip.style.display = 'none'; }, 2200);
    return true;
  }
  setInterval(function () {
    try {
      const st = (typeof state !== 'undefined' && state) || window.state;
      if (!st || st.mode !== 'play' || !st.player) return;
      const t = Number(st.time || 0);
      if (t < 4) { firstFullSlotTipShown = false; return; }
      if (firstFullSlotTipShown || t > 180) return;
      const wMap = st.player.weapons || {};
      const actCnt = Array.isArray(wMap)
        ? wMap.filter((w) => w && !w.mergedInto).length
        : Object.values(wMap).filter((w) => w && !w.mergedInto).length;
      if (actCnt >= 6) showFirstFullSlotTip();
    } catch (_) {}
  }, 1200);

  // RT245-C1: Unified mutex clearer covering all 17 early-run bottom tips (fixes ReferenceError in M480/M483/M485)
  const MUTEX_BOTTOM_TIP_IDS = [
    'svFirstAutoIdleTip', 'svFirstChestEvoTip', 'svFirstEliteEncounterTip', 'svFirstEliteKillHookTip',
    'svFirstEssenceTip', 'svFirstEvoRouteTip', 'svFirstFullHpPickupTip', 'svFirstFullSlotTip',
    'svFirstFusionCelebrateTip', 'svFirstFusionPairTip', 'svFirstGearDropTip', 'svFirstGrazeOdTip',
    'svFirstGrazeTip', 'svFirstLv5GuideTip', 'svFirstMagnetHookTip', 'svFirstRelicTip', 'svFirstSetBonusTip', 'svFirstAutoIdle50KillTip', 'svFirstStage2Tip', 'svFirstBossEncounterTip', 'svFirstBossDefeatedTip', 'svFirstMarketTip', 'svFirstSurvive3mTip'
  ];
  function clearMutexBottomTips() {
    for (let i = 0; i < MUTEX_BOTTOM_TIP_IDS.length; i++) {
      const el = document.getElementById(MUTEX_BOTTOM_TIP_IDS[i]);
      if (el) el.style.display = 'none';
    }
    return true;
  }

  // M480-C1: Early-run (<=180s) first Essence pickup 2.2s boost-value tip (shared mutex slot)
  let firstEssenceTipShown = false;
  let firstEssenceTipTimer = null;
  function showFirstEssenceTip() {
    const _tut = document.getElementById('tutCard');
    if (_tut && _tut.offsetWidth > 0 && getComputedStyle(_tut).display !== 'none') return false;
    if (document.querySelector('.overlay.show')) return false;
    if (firstEssenceTipShown) return false;
    firstEssenceTipShown = true;
    clearMutexBottomTips();
    let essTip = document.getElementById('svFirstEssenceTip');
    if (!essTip) {
      essTip = document.createElement('div');
      essTip.id = 'svFirstEssenceTip';
      essTip.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:122px;z-index:18;padding:4px 10px;border-radius:999px;background:rgba(15,23,42,0.88);border:1px solid rgba(199,125,255,0.58);color:#e9d5ff;font-size:11px;font-weight:700;pointer-events:none;white-space:nowrap;max-width:92vw;overflow:hidden;text-overflow:ellipsis;box-shadow:0 6px 18px rgba(0,0,0,0.4);';
      document.body.appendChild(essTip);
    }
    let safeBot15 = 122;
    const mg15 = document.getElementById('svMicroGoalBar');
    if (mg15 && mg15.style.display !== 'none') {
      const r15 = mg15.getBoundingClientRect();
      if (r15.height > 4) safeBot15 = Math.max(safeBot15, Math.ceil(window.innerHeight - r15.top) + 8);
    }
    essTip.style.bottom = safeBot15 + 'px';
    essTip.textContent = '💎 拾取异能晶核！所有增益同步增幅，优先抢夺精英掉落';
    essTip.style.display = 'block';
    if (firstEssenceTipTimer) clearTimeout(firstEssenceTipTimer);
    firstEssenceTipTimer = setTimeout(function () { essTip.style.display = 'none'; }, 2200);
    return true;
  }
  setInterval(function () {
    try {
      const st = (typeof state !== 'undefined' && state) || window.state;
      if (!st || st.mode !== 'play' || !st.player) return;
      const t = Number(st.time || 0);
      if (t < 4) { firstEssenceTipShown = false; return; }
      if (firstEssenceTipShown || t > 180) return;
      if (Number(st.player.essenceCount || 0) >= 1) showFirstEssenceTip();
    } catch (_) {}
  }, 1200);

  // M483-C1: Early-run (<=180s) first 2-piece set bonus activation 2.2s tip (shared mutex slot)
  let firstSetBonusTipShown = false;
  let firstSetBonusTipTimer = null;
  function showFirstSetBonusTip() {
    const _tut = document.getElementById('tutCard');
    if (_tut && _tut.offsetWidth > 0 && getComputedStyle(_tut).display !== 'none') return false;
    if (document.querySelector('.overlay.show')) return false;
    if (firstSetBonusTipShown) return false;
    firstSetBonusTipShown = true;
    clearMutexBottomTips();
    let setTip = document.getElementById('svFirstSetBonusTip');
    if (!setTip) {
      setTip = document.createElement('div');
      setTip.id = 'svFirstSetBonusTip';
      setTip.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:122px;z-index:18;padding:4px 10px;border-radius:999px;background:rgba(15,23,42,0.88);border:1px solid rgba(56,189,248,0.58);color:#bae6fd;font-size:11px;font-weight:700;pointer-events:none;white-space:nowrap;max-width:92vw;overflow:hidden;text-overflow:ellipsis;box-shadow:0 6px 18px rgba(0,0,0,0.4);';
      document.body.appendChild(setTip);
    }
    let safeBot16 = 122;
    const mg16 = document.getElementById('svMicroGoalBar');
    if (mg16 && mg16.style.display !== 'none') {
      const r16 = mg16.getBoundingClientRect();
      if (r16.height > 4) safeBot16 = Math.max(safeBot16, Math.ceil(window.innerHeight - r16.top) + 8);
    }
    setTip.style.bottom = safeBot16 + 'px';
    setTip.textContent = '✨ 激活 2 件套装羁绊！继续收集同套装触发强力质变效果';
    setTip.style.display = 'block';
    if (firstSetBonusTipTimer) clearTimeout(firstSetBonusTipTimer);
    firstSetBonusTipTimer = setTimeout(function () { setTip.style.display = 'none'; }, 2200);
    return true;
  }
  setInterval(function () {
    try {
      const st = (typeof state !== 'undefined' && state) || window.state;
      if (!st || st.mode !== 'play' || !st.player) return;
      const t = Number(st.time || 0);
      if (t < 4) { firstSetBonusTipShown = false; return; }
      if (firstSetBonusTipShown || t > 180) return;
      const sc = st.player.stats && st.player.stats.setCounts;
      if (sc && Object.values(sc).some((v) => Number(v || 0) >= 2)) showFirstSetBonusTip();
    } catch (_) {}
  }, 1200);

  // M485-C1: Early-run (<=180s) first Relic acquired 2.2s build-focus tip (shared mutex slot)
  let firstRelicTipShown = false;
  let firstRelicTipTimer = null;
  function showFirstRelicTip() {
    const _tut = document.getElementById('tutCard');
    if (_tut && _tut.offsetWidth > 0 && getComputedStyle(_tut).display !== 'none') return false;
    if (document.querySelector('.overlay.show')) return false;
    if (firstRelicTipShown) return false;
    firstRelicTipShown = true;
    clearMutexBottomTips();
    let relTip = document.getElementById('svFirstRelicTip');
    if (!relTip) {
      relTip = document.createElement('div');
      relTip.id = 'svFirstRelicTip';
      relTip.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:122px;z-index:18;padding:4px 10px;border-radius:999px;background:rgba(15,23,42,0.88);border:1px solid rgba(251,191,36,0.58);color:#fef08a;font-size:11px;font-weight:700;pointer-events:none;white-space:nowrap;max-width:92vw;overflow:hidden;text-overflow:ellipsis;box-shadow:0 6px 18px rgba(0,0,0,0.4);';
      document.body.appendChild(relTip);
    }
    let safeBot17 = 122;
    const mg17 = document.getElementById('svMicroGoalBar');
    if (mg17 && mg17.style.display !== 'none') {
      const r17 = mg17.getBoundingClientRect();
      if (r17.height > 4) safeBot17 = Math.max(safeBot17, Math.ceil(window.innerHeight - r17.top) + 8);
    }
    relTip.style.bottom = safeBot17 + 'px';
    relTip.textContent = '🏛 激活首个核心圣物！围绕圣物特性挑选武器与套装事半功倍';
    relTip.style.display = 'block';
    if (firstRelicTipTimer) clearTimeout(firstRelicTipTimer);
    firstRelicTipTimer = setTimeout(function () { relTip.style.display = 'none'; }, 2200);
    return true;
  }
  setInterval(function () {
    try {
      const st = (typeof state !== 'undefined' && state) || window.state;
      if (!st || st.mode !== 'play' || !st.player) return;
      const t = Number(st.time || 0);
      if (t < 4) { firstRelicTipShown = false; return; }
      if (firstRelicTipShown || t > 180) return;
      const rMap = st.player.relics;
      if (rMap && typeof rMap === 'object' && Object.keys(rMap).some((k) => Boolean(rMap[k]))) showFirstRelicTip();
    } catch (_) {}
  }, 1200);

  // M488-C1: Early-run (<=180s) auto-idle / ecoMode 50-kill safe harvest tip (uses unified clearMutexBottomTips)
  let firstAutoIdle50KillTipShown = false;
  let firstAutoIdle50KillTipTimer = null;
  function showFirstAutoIdle50KillTip() {
    const _tut = document.getElementById('tutCard');
    if (_tut && _tut.offsetWidth > 0 && getComputedStyle(_tut).display !== 'none') return false;
    if (document.querySelector('.overlay.show')) return false;
    if (firstAutoIdle50KillTipShown) return false;
    firstAutoIdle50KillTipShown = true;
    clearMutexBottomTips();
    let tip50 = document.getElementById('svFirstAutoIdle50KillTip');
    if (!tip50) {
      tip50 = document.createElement('div');
      tip50.id = 'svFirstAutoIdle50KillTip';
      tip50.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:122px;z-index:18;padding:4px 10px;border-radius:999px;background:rgba(15,23,42,0.88);border:1px solid rgba(52,211,153,0.58);color:#a7f3d0;font-size:11px;font-weight:700;pointer-events:none;white-space:nowrap;max-width:92vw;overflow:hidden;text-overflow:ellipsis;box-shadow:0 6px 18px rgba(0,0,0,0.4);';
      document.body.appendChild(tip50);
    }
    let safeBot18 = 122;
    const mg18 = document.getElementById('svMicroGoalBar');
    if (mg18 && mg18.style.display !== 'none') {
      const r18 = mg18.getBoundingClientRect();
      if (r18.height > 4) safeBot18 = Math.max(safeBot18, Math.ceil(window.innerHeight - r18.top) + 8);
    }
    tip50.style.bottom = safeBot18 + 'px';
    tip50.textContent = '🤖 自动挂机已稳健斩获 50 杀！随时可手动接管走位或调整选牌偏好';
    tip50.style.display = 'block';
    if (firstAutoIdle50KillTipTimer) clearTimeout(firstAutoIdle50KillTipTimer);
    firstAutoIdle50KillTipTimer = setTimeout(function () { tip50.style.display = 'none'; }, 2200);
    return true;
  }
  setInterval(function () {
    try {
      const st = (typeof state !== 'undefined' && state) || window.state;
      if (!st || st.mode !== 'play') return;
      const t = Number(st.time || 0);
      if (t < 4) { firstAutoIdle50KillTipShown = false; return; }
      if (firstAutoIdle50KillTipShown || t > 180) return;
      const isAuto = Boolean((st.settings && st.settings.lightAutoMove) || st.ecoMode);
      if (isAuto && Number(st.kills || 0) >= 50) showFirstAutoIdle50KillTip();
    } catch (_) {}
  }, 1200);

  // M491-C1: First Stage 2 advance (stage>=2) 2.2s progression pacing tip (unified mutex slot + modal guard)
  let firstStage2TipShown = false;
  let firstStage2TipTimer = null;
  function showFirstStage2Tip() {
    const _tut = document.getElementById('tutCard');
    if (_tut && _tut.offsetWidth > 0 && getComputedStyle(_tut).display !== 'none') return false;
    if (document.querySelector('.overlay.show')) return false;
    if (firstStage2TipShown) return false;
    firstStage2TipShown = true;
    clearMutexBottomTips();
    let stgTip = document.getElementById('svFirstStage2Tip');
    if (!stgTip) {
      stgTip = document.createElement('div');
      stgTip.id = 'svFirstStage2Tip';
      stgTip.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:122px;z-index:18;padding:4px 10px;border-radius:999px;background:rgba(15,23,42,0.88);border:1px solid rgba(56,189,248,0.62);color:#bae6fd;font-size:11px;font-weight:700;pointer-events:none;white-space:nowrap;max-width:92vw;overflow:hidden;text-overflow:ellipsis;box-shadow:0 6px 18px rgba(0,0,0,0.4);';
      document.body.appendChild(stgTip);
    }
    let safeBot19 = 122;
    const mg19 = document.getElementById('svMicroGoalBar');
    if (mg19 && mg19.style.display !== 'none') {
      const r19 = mg19.getBoundingClientRect();
      if (r19.height > 4) safeBot19 = Math.max(safeBot19, Math.ceil(window.innerHeight - r19.top) + 8);
    }
    stgTip.style.bottom = safeBot19 + 'px';
    stgTip.textContent = '🚀 挺进第 2 关！精英与套装掉落升级，优先冲击超武融合与圣物联动';
    stgTip.style.display = 'block';
    if (firstStage2TipTimer) clearTimeout(firstStage2TipTimer);
    firstStage2TipTimer = setTimeout(function () { stgTip.style.display = 'none'; }, 2200);
    return true;
  }
  setInterval(function () {
    try {
      const st = (typeof state !== 'undefined' && state) || window.state;
      if (!st || st.mode !== 'play') return;
      const t = Number(st.time || 0);
      if (t < 4 || Number(st.stage || 1) < 2) { if (t < 4) firstStage2TipShown = false; return; }
      if (firstStage2TipShown) return;
      if (Number(st.stage || 1) >= 2) showFirstStage2Tip();
    } catch (_) {}
  }, 1200);

  // M494-C1: First Boss encounter (st.activeBoss) 2.2s tactical tip (unified mutex slot 20/20 + modal guard)
  let firstBossEncounterTipShown = false;
  let firstBossEncounterTipTimer = null;
  function showFirstBossEncounterTip() {
    const _tut = document.getElementById('tutCard');
    if (_tut && _tut.offsetWidth > 0 && getComputedStyle(_tut).display !== 'none') return false;
    if (document.querySelector('.overlay.show')) return false;
    if (firstBossEncounterTipShown) return false;
    firstBossEncounterTipShown = true;
    clearMutexBottomTips();
    let bossTip = document.getElementById('svFirstBossEncounterTip');
    if (!bossTip) {
      bossTip = document.createElement('div');
      bossTip.id = 'svFirstBossEncounterTip';
      bossTip.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:122px;z-index:18;padding:4px 10px;border-radius:999px;background:rgba(15,23,42,0.90);border:1px solid rgba(251,113,133,0.68);color:#fecdd3;font-size:11px;font-weight:700;pointer-events:none;white-space:nowrap;max-width:92vw;overflow:hidden;text-overflow:ellipsis;box-shadow:0 6px 18px rgba(0,0,0,0.42);';
      document.body.appendChild(bossTip);
    }
    let safeBot20 = 122;
    const mg20 = document.getElementById('svMicroGoalBar');
    if (mg20 && mg20.style.display !== 'none') {
      const r20 = mg20.getBoundingClientRect();
      if (r20.height > 4) safeBot20 = Math.max(safeBot20, Math.ceil(window.innerHeight - r20.top) + 8);
    }
    bossTip.style.bottom = safeBot20 + 'px';
    bossTip.textContent = '⚠️ 首领降临！留意脚下预警圈与护盾描边，留好冲刺反打爆发';
    bossTip.style.display = 'block';
    if (firstBossEncounterTipTimer) clearTimeout(firstBossEncounterTipTimer);
    firstBossEncounterTipTimer = setTimeout(function () { bossTip.style.display = 'none'; }, 2200);
    return true;
  }
  setInterval(function () {
    try {
      const st = (typeof state !== 'undefined' && state) || window.state;
      if (!st || st.mode !== 'play') return;
      const t = Number(st.time || 0);
      if (t < 4) { firstBossEncounterTipShown = false; return; }
      if (firstBossEncounterTipShown) return;
      if (st.activeBoss && !st.activeBoss.dead) showFirstBossEncounterTip();
    } catch (_) {}
  }, 1200);

  // M497-C1: First Boss defeated (st.bossDefeated) 2.2s celebration & loot pickup tip (unified mutex slot 21/21 + modal guard)
  let firstBossDefeatedTipShown = false;
  let firstBossDefeatedTipTimer = null;
  function showFirstBossDefeatedTip() {
    const _tut = document.getElementById('tutCard');
    if (_tut && _tut.offsetWidth > 0 && getComputedStyle(_tut).display !== 'none') return false;
    if (document.querySelector('.overlay.show')) return false;
    if (firstBossDefeatedTipShown) return false;
    firstBossDefeatedTipShown = true;
    clearMutexBottomTips();
    let bdTip = document.getElementById('svFirstBossDefeatedTip');
    if (!bdTip) {
      bdTip = document.createElement('div');
      bdTip.id = 'svFirstBossDefeatedTip';
      bdTip.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:122px;z-index:18;padding:4px 10px;border-radius:999px;background:rgba(15,23,42,0.90);border:1px solid rgba(250,204,21,0.68);color:#fef08a;font-size:11px;font-weight:700;pointer-events:none;white-space:nowrap;max-width:92vw;overflow:hidden;text-overflow:ellipsis;box-shadow:0 6px 18px rgba(0,0,0,0.42);';
      document.body.appendChild(bdTip);
    }
    let safeBot21 = 122;
    const mg21 = document.getElementById('svMicroGoalBar');
    if (mg21 && mg21.style.display !== 'none') {
      const r21 = mg21.getBoundingClientRect();
      if (r21.height > 4) safeBot21 = Math.max(safeBot21, Math.ceil(window.innerHeight - r21.top) + 8);
    }
    bdTip.style.bottom = safeBot21 + 'px';
    bdTip.textContent = '🏆 首领击破！快扫清暗金与晶核掉落，准备黑市强化冲刺下关';
    bdTip.style.display = 'block';
    if (firstBossDefeatedTipTimer) clearTimeout(firstBossDefeatedTipTimer);
    firstBossDefeatedTipTimer = setTimeout(function () { bdTip.style.display = 'none'; }, 2200);
    return true;
  }
  setInterval(function () {
    try {
      const st = (typeof state !== 'undefined' && state) || window.state;
      if (!st || st.mode !== 'play') return;
      const t = Number(st.time || 0);
      if (t < 4) { firstBossDefeatedTipShown = false; return; }
      if (firstBossDefeatedTipShown) return;
      if (st.bossDefeated === true) showFirstBossDefeatedTip();
    } catch (_) {}
  }, 1200);

  // M500-C1: First Market open (#marketOverlay.show) 2.2s non-blocking top-safe shopping tip (mutex 22/22)
  let firstMarketTipShown = false;
  let firstMarketTipTimer = null;
  function showFirstMarketTip() {
    const _tut = document.getElementById('tutCard');
    if (_tut && _tut.offsetWidth > 0 && getComputedStyle(_tut).display !== 'none') return false;
    if (firstMarketTipShown) return false;
    firstMarketTipShown = true;
    clearMutexBottomTips();
    let mkTip = document.getElementById('svFirstMarketTip');
    if (!mkTip) {
      mkTip = document.createElement('div');
      mkTip.id = 'svFirstMarketTip';
      mkTip.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);top:14px;z-index:260;padding:4px 12px;border-radius:999px;background:rgba(15,23,42,0.92);border:1px solid rgba(250,204,21,0.68);color:#fef08a;font-size:11px;font-weight:700;pointer-events:none;white-space:nowrap;max-width:92vw;overflow:hidden;text-overflow:ellipsis;box-shadow:0 6px 18px rgba(0,0,0,0.45);';
      document.body.appendChild(mkTip);
    }
    mkTip.textContent = '🛒 欢迎来到黑市！优先选购补齐套装词缀与核心属性的暗金装备';
    mkTip.style.display = 'block';
    if (firstMarketTipTimer) clearTimeout(firstMarketTipTimer);
    firstMarketTipTimer = setTimeout(function () { mkTip.style.display = 'none'; }, 2200);
    return true;
  }
  try {
    const _mkOv = document.getElementById('marketOverlay');
    if (_mkOv && typeof MutationObserver !== 'undefined') {
      new MutationObserver(function () {
        if (_mkOv.classList.contains('show') && !firstMarketTipShown) showFirstMarketTip();
      }).observe(_mkOv, { attributes: true, attributeFilter: ['class'] });
    }
  } catch (_) {}

  // M503-C1: First 3-minute survival milestone (time>=180s) 2.2s momentum tip (unified mutex slot 23/23 + modal guard)
  let firstSurvive3mTipShown = false;
  let firstSurvive3mTipTimer = null;
  function showFirstSurvive3mTip() {
    const _tut = document.getElementById('tutCard');
    if (_tut && _tut.offsetWidth > 0 && getComputedStyle(_tut).display !== 'none') return false;
    if (document.querySelector('.overlay.show')) return false;
    if (firstSurvive3mTipShown) return false;
    firstSurvive3mTipShown = true;
    clearMutexBottomTips();
    let s3Tip = document.getElementById('svFirstSurvive3mTip');
    if (!s3Tip) {
      s3Tip = document.createElement('div');
      s3Tip.id = 'svFirstSurvive3mTip';
      s3Tip.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:122px;z-index:18;padding:4px 10px;border-radius:999px;background:rgba(15,23,42,0.90);border:1px solid rgba(52,211,153,0.68);color:#a7f3d0;font-size:11px;font-weight:700;pointer-events:none;white-space:nowrap;max-width:92vw;overflow:hidden;text-overflow:ellipsis;box-shadow:0 6px 18px rgba(0,0,0,0.42);';
      document.body.appendChild(s3Tip);
    }
    let safeBot23 = 122;
    const mg23 = document.getElementById('svMicroGoalBar');
    if (mg23 && mg23.style.display !== 'none') {
      const r23 = mg23.getBoundingClientRect();
      if (r23.height > 4) safeBot23 = Math.max(safeBot23, Math.ceil(window.innerHeight - r23.top) + 8);
    }
    s3Tip.style.bottom = safeBot23 + 'px';
    s3Tip.textContent = '🔥 达成 3 分钟存活！主武器即将成型，准备迎战首领冲击超武融合';
    s3Tip.style.display = 'block';
    if (firstSurvive3mTipTimer) clearTimeout(firstSurvive3mTipTimer);
    firstSurvive3mTipTimer = setTimeout(function () { s3Tip.style.display = 'none'; }, 2200);
    return true;
  }
  setInterval(function () {
    try {
      const st = (typeof state !== 'undefined' && state) || window.state;
      if (!st || st.mode !== 'play') return;
      const t = Number(st.time || 0);
      if (t < 4) { firstSurvive3mTipShown = false; return; }
      if (firstSurvive3mTipShown) return;
      if (t >= 180) showFirstSurvive3mTip();
    } catch (_) {}
  }, 1500);

  // RT209-C2: Ensure #startOverlay mobile touch targets meet >= 40px redline across portrait & landscape
  try {
    const touchSt = document.createElement('style');
    touchSt.textContent = '@media (max-width:640px),(max-height:460px){#startOverlay.show .pill-opt,#startOverlay.show .ui-detail-toggle,#startOverlay.show #btnArtModeBadge,#startOverlay.show #svDiffCollapseBtn,#startOverlay.show .sv-starter-pill,#startOverlay.show .btn,#pauseOverlay.show .pill-opt,#pauseOverlay.show .ui-detail-toggle{min-height:40px!important;}}';
    document.head.appendChild(touchSt);
  } catch (_) {}

  window.SurvivorModules = window.SurvivorModules || {};
  window.SurvivorModules.onboarding = { ready: true, diffCollapseReady: true, diffCollapseTouchReady: true, n1BadgeReady: true, diffCollapseActiveLabelReady: true, quickStartDiffLabelReady: true, diffTierOverviewReady: true, starterZeroHitRerollCueReady: true, moveHintFadeReady: true, diffCompactSummaryReady: true, quickStartSingleLineGuardReady: true, diffHighRiskBadgeReady: true, presetStarterCornerTagReady: true, diffActiveGlowReady: true, quickStartHighDiffCueReady: true, starterFullMatchCrownReady: true, rerollHitPresetToastReady: true, starterPresetAppliedToastReady: true, starterHighDiffRewardTipReady: true, starterReadyPulseReady: true, quickStartPresetReadyCueReady: true, starterDiffSyncPillReady: true, starterN1SafeCueReady: true, rerollDoubleHitTagReady: true, portraitQuickStartClearanceReady: true, quickStartHighDiffRewardTagReady: true, quickStartRecommendedMatchReady: true, diffDescTwoLineUnclampReady: true, landscapeDiffFullReadReady: true, starterN1SteadyPushTipReady: true, landscapeTutWeaponBarClearReady: true, starterHighDiffCoreTagReady: true, veteranMidDiffStartCueReady: true, starterN1GoldenStartCueReady: true, veteranHighDiffPresetStartCueReady: true, starterMidDiffPresetStartCueReady: true, quickStartBtnOverflowGuardReady: true, veteranVaultReadyStartCueReady: true, onboardingSynergyLaunchTagReady: true, onboardingEarlyMomentumReady: true, earlyMicroGoalBarReady: true, firstEvoRouteTipReady: true, firstGrazeTipReady: true, bottomTipMutexClearReady: true, startMobileTouchTargetReady: true, firstChestEvoTipReady: true, microGoalLv2GoldFlashReady: true, firstMagnetHookTipReady: true, firstEliteKillHookTipReady: true, firstFusionCelebrateTipReady: true, firstLv5GuideTipReady: true, firstGearDropTipReady: true, firstFusionPairTipReady: true, firstEliteEncounterTipReady: true, firstAutoIdleTipReady: true, firstAutoIdleLiveFlagBoundReady: true, firstFullHpPickupTipReady: true, firstGrazeOdTipReady: true, firstFullSlotTipReady: true, triggerTestFullSlotTip: showFirstFullSlotTip, firstEssenceTipReady: true, triggerTestEssenceTip: showFirstEssenceTip, firstSetBonusTipReady: true, triggerTestSetBonusTip: showFirstSetBonusTip, firstRelicTipReady: true, triggerTestRelicTip: showFirstRelicTip, mutexBottomTipsDefinedReady: true, clearMutexBottomTips: clearMutexBottomTips, firstAutoIdle50KillTipReady: true, triggerTestAutoIdle50KillTip: showFirstAutoIdle50KillTip, firstStage2TipReady: true, triggerTestStage2Tip: showFirstStage2Tip, firstBossEncounterTipReady: true, triggerTestBossEncounterTip: showFirstBossEncounterTip, firstBossDefeatedTipReady: true, triggerTestBossDefeatedTip: showFirstBossDefeatedTip, firstMarketTipReady: true, triggerTestMarketTip: showFirstMarketTip, firstSurvive3mTipReady: true, triggerTestSurvive3mTip: showFirstSurvive3mTip, triggerTestGrazeOdTip: showFirstGrazeOdTip, triggerTestFullHpPickupTip: showFirstFullHpPickupTip, triggerTestAutoIdleTip: showFirstAutoIdleTip, triggerTestEliteEncounterTip: showFirstEliteEncounterTip, triggerTestFusionPairTip: showFirstFusionPairTip, triggerTestGearDropTip: showFirstGearDropTip, triggerTestLv5GuideTip: showFirstLv5GuideTip, triggerTestFusionCelebrateTip: showFirstFusionCelebrateTip, triggerTestEliteKillHookTip: showFirstEliteKillHookTip, triggerTestMagnetHookTip: showFirstMagnetHookTip, triggerTestLv2GoalFlash: function () { return triggerMicroGoalLv2Flash(document.getElementById('svMicroGoalBar')); }, triggerTestChestEvoTip: showFirstChestEvoTip, triggerTestGrazeTip: showFirstGrazeTip, triggerTestEvoRouteTip: function () { return showFirstEvoRouteTip('特斯拉雷塔'); }, getMicroGoalState: function () { return { ...microGoalState }; } };
})();
